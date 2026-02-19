import React, { createContext, useContext, useState } from 'react';
import api from '../utils/axiosConfig';

const FileUploadContext = createContext();

export const useFileUpload = () => {
  const context = useContext(FileUploadContext);
  if (!context) {
    throw new Error('useFileUpload must be used within a FileUploadProvider');
  }
  return context;
};

export const FileUploadProvider = ({ children }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadFile = async (file, onSuccess, onError) => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await api.post('/api/data/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(progress);
        },
      });

      if (response.data.success) {
        onSuccess?.(response.data);
      } else {
        throw new Error(response.data.error || 'Dosya yüklenemedi');
      }
    } catch (error) {
      console.error('File upload error:', error);
      onError?.(error);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const uploadMultipleFiles = async (files, onSuccess, onError) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await api.post('/api/data/upload-multiple', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(progress);
        },
      });

      if (response.data.success) {
        onSuccess?.(response.data);
      } else {
        throw new Error(response.data.error || 'Dosyalar yüklenemedi');
      }
    } catch (error) {
      console.error('Multiple file upload error:', error);
      onError?.(error);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const value = {
    uploading,
    uploadProgress,
    uploadFile,
    uploadMultipleFiles,
  };

  return (
    <FileUploadContext.Provider value={value}>
      {children}
    </FileUploadContext.Provider>
  );
};
