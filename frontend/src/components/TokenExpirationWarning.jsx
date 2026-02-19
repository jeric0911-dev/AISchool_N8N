import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const TokenExpirationWarning = () => {
  const { getTokenExpirationInfo } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  useEffect(() => {
    const checkExpiration = () => {
      const expirationInfo = getTokenExpirationInfo();

      if (expirationInfo && expirationInfo.isExpiringSoon) {
        setWarningMessage(`Oturumunuz ${expirationInfo.minutesUntilExpiry} dakika içinde sonlanacak. Lütfen işlerinizi kaydedin.`);
        setShowWarning(true);
      } else if (expirationInfo && expirationInfo.isExpired) {
        setWarningMessage('Oturumunuz sonlandı. Lütfen tekrar giriş yapın.');
        setShowWarning(true);
      } else {
        setShowWarning(false);
      }
    };

    // Check immediately
    checkExpiration();

    // Check every minute
    const interval = setInterval(checkExpiration, 60000);

    return () => clearInterval(interval);
  }, [getTokenExpirationInfo]);

  if (!showWarning) return null;

  return (
    <div className="token-expiration-warning">
      <div className="warning-content">
        <span className="warning-icon">⚠️</span>
        <span className="warning-text">{warningMessage}</span>
        <button
          className="warning-close"
          onClick={() => setShowWarning(false)}
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default TokenExpirationWarning;
