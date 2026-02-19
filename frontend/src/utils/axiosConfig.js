import axios from 'axios';

// Configure axios base URL for API calls
const API_BASE_URL = import.meta.env.PROD ? '' : 'http://localhost:5000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // Increased from 10000 to 60000 (60 seconds)
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      // Handle 401 Unauthorized or 403 Forbidden responses
      if (error.response.status === 401 || error.response.status === 403) {
        // Clear authentication data
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('current_session');

        // Remove token from axios defaults
        delete axios.defaults.headers.common['Authorization'];

        // Redirect to login page with token expiration info
        if (window.location.pathname !== '/login') {
          // Use React Router navigation if available, otherwise fallback to window.location
          if (window.history && window.history.pushState) {
            window.history.pushState({ tokenExpired: true }, '', '/login');
            window.location.href = '/login?expired=true';
          } else {
            window.location.href = '/login?expired=true';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
