import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Check if user was redirected due to token expiration
  const wasRedirectedDueToExpiration = location.state?.tokenExpired ||
    new URLSearchParams(location.search).get('expired') === 'true';

  useEffect(() => {
    // Parallax effect
    const handleMouseMove = (e) => {
      const parallaxImage = document.getElementById('parallax-image');
      if (parallaxImage) {
        const x = (e.clientX / window.innerWidth - 0.5) * 20;
        const y = (e.clientY / window.innerHeight - 0.5) * 20;
        parallaxImage.style.transform = `translate(${x}px, ${y}px)`;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      setError('Lütfen kullanıcı adı ve şifre giriniz.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login(username, password);
      navigate('/chat');
    } catch (error) {
      console.error('Login error:', error);
      setError(
        error.response?.data?.error ||
        error.message ||
        'Giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      {/* Background container for parallax effect */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        <img
          src="/images/eybrob1.png"
          alt="AI Robot Background"
          id="parallax-image"
          className="absolute min-w-full min-h-full object-cover"
        />
      </div>

      <div className="relative z-10 max-w-sm w-full space-y-8 bg-black bg-opacity-60 backdrop-filter backdrop-blur-md p-8 sm:p-10 rounded-xl shadow-2xl">
        <div className="text-center text-white font-bold text-2xl mb-4">
          Eyüboğlu AI
        </div>

        {/* Logo */}
        <div className="flex justify-center">
          <img
            className="h-20 w-auto"
            src="/images/eyuboglulogo1.png"
            alt="Logo"
          />
        </div>

        {/* Token Expiration Message */}
        {wasRedirectedDueToExpiration && (
          <div className="bg-yellow-500 bg-opacity-20 border border-yellow-500 text-yellow-200 px-4 py-3 rounded-lg">
            <p className="text-sm">Oturumunuz sonlandı. Lütfen tekrar giriş yapın.</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-200 px-4 py-3 rounded-lg">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="rounded-md space-y-5">
            {/* Username Field */}
            <div>
              <label htmlFor="username" className="sr-only">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="appearance-none rounded-lg relative block w-full px-4 py-3 border border-gray-600 bg-gray-700 bg-opacity-50 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Kullanıcı Adı / TC / Telefon / Email"
              />
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none rounded-lg relative block w-full px-4 py-3 border border-gray-600 bg-gray-700 bg-opacity-50 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Şifre"
              />
            </div>
          </div>

          {/* Login Button */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-gray-900 transition duration-150 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Giriş Yapılıyor...
                </>
              ) : (
                'Giriş Yap'
              )}
            </button>
          </div>

          {/* Forgot Password Link */}
          <div className="text-sm text-center pt-2">
            <a
              href="#"
              className="font-medium text-gray-400 hover:text-indigo-400 transition duration-150 ease-in-out"
            >
              Şifrenizi mi unuttunuz?
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
