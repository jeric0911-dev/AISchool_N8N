import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/axiosConfig';
import { isTokenExpired, getTokenExpirationTime } from '../utils/helpers';

const AuthContext = createContext();

export { AuthContext };

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load stored authentication data on mount
  useEffect(() => {
    const loadStoredAuth = async () => {
      const storedToken = localStorage.getItem('auth_token');
      const storedUser = localStorage.getItem('auth_user');

      if (storedToken && storedUser) {
        // Check if token is expired locally first
        if (isTokenExpired(storedToken)) {
          console.log('Stored token is expired, clearing auth');
          clearAuth();
          setIsLoading(false);
          return;
        }

        // Verify token validity with server
        try {
          const isValid = await verifyTokenInternal(storedToken);
          if (isValid) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
          } else {
            // Token is invalid, clear stored data
            clearAuth();
          }
        } catch (error) {
          console.error('Token verification failed on mount:', error);
          clearAuth();
        }
      }
      setIsLoading(false);
    };

    loadStoredAuth();
  }, []);

  // Periodic token validation
  useEffect(() => {
    if (!token) return;

    const tokenValidationInterval = setInterval(async () => {
      try {
        // Check local expiration first
        if (isTokenExpired(token)) {
          console.log('Token expired locally, logging out automatically');
          clearAuth();
          if (window.location.pathname !== '/login') {
            window.location.href = '/login?expired=true';
          }
          return;
        }

        // Verify with server
        const isValid = await verifyToken();
        if (!isValid) {
          console.log('Token invalid on server, logging out automatically');
          clearAuth();
          if (window.location.pathname !== '/login') {
            window.location.href = '/login?expired=true';
          }
        }
      } catch (error) {
        console.error('Periodic token validation failed:', error);
        clearAuth();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login?expired=true';
        }
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(tokenValidationInterval);
  }, [token]);

  const login = async (username, password) => {
    try {
      const response = await api.post('/api/auth/login', {
        username: username.trim(),
        password: password
      });

      if (response.data.success) {
        const { token: newToken, user: userData } = response.data;

        setToken(newToken);
        setUser(userData);

        // Store in localStorage
        localStorage.setItem('auth_token', newToken);
        localStorage.setItem('auth_user', JSON.stringify(userData));

        return { success: true, user: userData };
      } else {
        throw new Error(response.data.error || 'Giriş başarısız');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Call logout endpoint if authenticated
      if (token) {
        await api.post('/api/auth/logout');
      }
    } catch (error) {
      console.warn('Logout API call failed:', error);
    } finally {
      // Clear local data regardless of API call result
      clearAuth();
    }
  };

  const clearAuth = () => {
    setToken(null);
    setUser(null);

    // Clear localStorage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('current_session');
  };

  const verifyToken = async () => {
    if (!token) {
      return false;
    }

    try {
      const response = await api.get('/api/auth/verify');
      return response.data.success && response.data.valid;
    } catch (error) {
      console.error('Token verification failed:', error);
      clearAuth();
      return false;
    }
  };

  // Internal token verification function
  const verifyTokenInternal = async (tokenToVerify) => {
    if (!tokenToVerify) {
      return false;
    }

    try {
      const response = await api.get('/api/auth/verify');
      return response.data.success && response.data.valid;
    } catch (error) {
      console.error('Internal token verification failed:', error);
      return false;
    }
  };

  const isAuthenticated = () => {
    return !!(token && user);
  };

  const getTokenExpirationInfo = () => {
    if (!token) return null;

    const expirationTime = getTokenExpirationTime(token);
    if (!expirationTime) return null;

    const now = new Date();
    const timeUntilExpiry = expirationTime.getTime() - now.getTime();
    const minutesUntilExpiry = Math.floor(timeUntilExpiry / (1000 * 60));

    return {
      expirationTime,
      minutesUntilExpiry,
      isExpired: timeUntilExpiry <= 0,
      isExpiringSoon: minutesUntilExpiry <= 10 && minutesUntilExpiry > 0
    };
  };

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: isAuthenticated(),
    login,
    logout,
    verifyToken,
    clearAuth,
    getTokenExpirationInfo
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
