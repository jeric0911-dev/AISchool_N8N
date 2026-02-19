import React, { useState, useContext, useRef } from 'react';
import { ChatContext } from '../contexts/ChatContext';
import { autoResizeTextarea } from '../utils/helpers';

const MessageInput = () => {
  const [message, setMessage] = useState('');
  const { sendMessage, isTyping } = useContext(ChatContext);
  const textareaRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || isTyping) return;

    const trimmedMessage = message.trim();
    setMessage('');

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      await sendMessage(trimmedMessage);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleChange = (e) => {
    setMessage(e.target.value);
    autoResizeTextarea(e.target);
  };

  return (
    <div className="p-6">
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="relative">
          <div className="flex items-center space-x-3 p-4 bg-gray-800 rounded-2xl border border-gray-600 focus-within:border-blue-500 transition-colors">
            {/* Search Icon */}
            <svg className="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

            {/* Input Field */}
            <input
              ref={textareaRef}
              value={message}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder="Enter a prompt for Gemini"
              disabled={isTyping}
              className="flex-1 bg-transparent text-white placeholder-gray-400 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </form>
    </div>
  );
};

export default MessageInput;
