// Utility functions for the React frontend

export const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return 'Bugün';
  } else if (diffDays === 2) {
    return 'Dün';
  } else if (diffDays <= 7) {
    return `${diffDays - 1} gün önce`;
  } else {
    return date.toLocaleDateString('tr-TR');
  }
};

export const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const autoResizeTextarea = (textarea) => {
  if (textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }
};

export const validateFile = (file) => {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'text/plain'
  ];

  const maxSize = 10 * 1024 * 1024; // 10MB

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Desteklenmeyen dosya türü. Lütfen PDF, DOCX, XLSX, CSV veya TXT dosyası yükleyin.');
  }

  if (file.size > maxSize) {
    throw new Error('Dosya boyutu çok büyük. Maksimum 10MB dosya yükleyebilirsiniz.');
  }

  return true;
};

export const getFileIcon = (fileName) => {
  const extension = fileName.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'pdf':
      return '📄';
    case 'docx':
    case 'doc':
      return '📝';
    case 'xlsx':
    case 'xls':
      return '📊';
    case 'csv':
      return '📋';
    case 'txt':
      return '📄';
    default:
      return '📎';
  }
};

export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export const showNotification = (message, type = 'info') => {
  // You can implement a toast notification system here
  console.log(`${type.toUpperCase()}: ${message}`);
};

export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return error.response.data?.error || 'Sunucu hatası oluştu';
  } else if (error.request) {
    // Network error
    return 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol edin.';
  } else {
    // Other error
    return error.message || 'Bilinmeyen bir hata oluştu';
  }
};

// Check if JWT token is expired
export const isTokenExpired = (token) => {
  if (!token) return true;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;

    // Check if token is expired (with 5 minute buffer)
    return payload.exp < (currentTime + 300);
  } catch (error) {
    console.error('Error parsing token:', error);
    return true;
  }
};

// Get token expiration time
export const getTokenExpirationTime = (token) => {
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return new Date(payload.exp * 1000);
  } catch (error) {
    console.error('Error parsing token:', error);
    return null;
  }
};
