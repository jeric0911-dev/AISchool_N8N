import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { ChatContext } from '../contexts/ChatContext';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import LoadingScreen from './LoadingScreen';
import TokenExpirationWarning from './TokenExpirationWarning';

const ChatPage = () => {
  const { isAuthenticated, isLoading: authLoading } = useContext(AuthContext);
  const { isLoading: chatLoading } = useContext(ChatContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  if (authLoading || chatLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-900">
      {/* Token Expiration Warning */}
      <TokenExpirationWarning />

      {/* Sidebar */}
      <div className="w-80 bg-gray-900 flex flex-col border-r border-gray-700">
        <Sidebar />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gray-900">
        <ChatInterface />
      </div>
    </div>
  );
};

export default ChatPage;
