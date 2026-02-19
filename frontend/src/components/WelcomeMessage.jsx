import React, { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { ChatContext } from '../contexts/ChatContext';

const WelcomeMessage = () => {
  const { user } = useContext(AuthContext);
  const { createNewChat } = useContext(ChatContext);

  return (
    <div className="flex items-center justify-center h-full p-4">
      <div className="max-w-2xl w-full text-center">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Gemini for Eyüboğlu Eğitim Kurumları
          </h1>
          <p className="text-lg text-gray-400">
            Hello {user?.name || 'there'}! I'm here to help you with your studies and answer any questions you might have.
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomeMessage;
