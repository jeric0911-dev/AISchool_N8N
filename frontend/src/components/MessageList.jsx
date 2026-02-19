import React, { useContext } from 'react';
import { ChatContext } from '../contexts/ChatContext';
import Message from './Message';

const MessageList = ({ messages }) => {
  const { isTyping } = useContext(ChatContext);

  return (
    <div className="space-y-6 p-4">
      {messages.map((message, index) => (
        <Message key={message.id || index} message={message} />
      ))}

      {/* Typing Indicator */}
      {isTyping && (
        <div className="flex items-start space-x-4 p-4">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="bg-gray-800 rounded-2xl px-4 py-2 inline-block">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageList;
