import React from 'react';
import { formatTime } from '../utils/helpers';

const Message = ({ message }) => {
  // Handle different message formats from backend and frontend
  const isUser = message.role === 'user' || message.sender === 'user' || message.message_type === 'user';
  const isAI = message.role === 'assistant' || message.sender === 'ai' || message.message_type === 'ai';
  const isError = message.sender === 'error' || message.message_type === 'error';

  return (
    <div className={`flex items-start space-x-4 ${isUser ? 'justify-end' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-blue-500' :
        isError ? 'bg-red-500' :
          'bg-green-500'
        }`}>
        {isUser ? (
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
          </svg>
        ) : isError ? (
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        ) : (
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
          </svg>
        )}
      </div>

      {/* Message Content */}
      <div className={`flex-1 max-w-3xl ${isUser ? 'order-first' : ''}`}>
        <div className={`inline-block rounded-2xl px-4 py-2 ${isUser ? 'bg-blue-500 text-white' :
          isError ? 'bg-red-500 text-white' :
            'bg-gray-800 text-gray-100'
          }`}>
          <div className="whitespace-pre-wrap">
            {message.content || message.message || message.response || 'No content'}
          </div>

          {/* Processing indicator */}
          {message.processing && (
            <div className="mt-2 flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-xs text-blue-400">Processing your files...</span>
            </div>
          )}

          {/* Trained Data indicator */}
          {message.isTrainedData && message.finalResponse && !message.processing && (
            <div className="mt-2 flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-xs text-green-400">Trained Data from N8N</span>
              </div>
            </div>
          )}
        </div>

        {/* Timestamp */}
        <div className={`text-xs text-gray-500 mt-1 ${isUser ? 'text-right' : 'text-left'
          }`}>
          {formatTime(message.timestamp || new Date())}
        </div>
      </div>
    </div>
  );
};

export default Message;
