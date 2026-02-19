import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../utils/axiosConfig';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export { ChatContext };

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [chatSessions, setChatSessions] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Load chat sessions when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadChatSessions();
    }
  }, [isAuthenticated]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatSessions = async () => {
    try {
      const response = await api.get('/api/chat/sessions');
      if (response.data.success) {
        setChatSessions(response.data.data?.sessions || response.data.sessions || []);
      }
    } catch (error) {
      console.error('Failed to load chat sessions:', error);
    }
  };

  const sendMessage = async (message) => {
    if (!message.trim()) return;

    // Add user message to chat
    const userMessage = {
      id: Date.now(),
      content: message.trim(),
      sender: 'user',
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    // Retry configuration
    let retryCount = 0;
    const maxRetries = 2;
    
    const attemptSendMessage = async () => {
      try {
        const response = await api.post('/api/chat/message', {
          message: message.trim(),
          session_id: currentSession?.id
        }, {
          timeout: 60000 // 60 second timeout for chat messages
        });

        if (response.data.success) {
          // Update current session if it was created
          if (!currentSession && response.data.data?.session_id) {
            setCurrentSession({ id: response.data.data.session_id });
            loadChatSessions(); // Refresh sessions list
          }

          // Log received trained data if available
          if (response.data.data?.response) {
            console.log('🤖 Received AI Response (Trained Data):', {
              messageId: response.data.data.id,
              content: response.data.data.response,
              processing: response.data.data.processing,
              timestamp: new Date().toISOString(),
              sessionId: response.data.data.session_id,
              isTrainedData: response.data.data.response !== "I'm processing your files and will respond shortly..."
            });
          }

          // Add initial AI response (processing message)
          const aiMessage = {
            id: response.data.data?.id || Date.now() + 1,
            content: response.data.data?.response || response.data.response,
            sender: 'ai',
            timestamp: new Date().toISOString(),
            processing: response.data.data?.processing || false,
            messageId: response.data.data?.id, // Store for potential updates
            isTrainedData: response.data.data?.response !== "I'm processing your files and will respond shortly..."
          };

          setMessages(prev => [...prev, aiMessage]);

          // If processing, poll for updates
          if (response.data.data?.processing) {
            pollForMessageUpdate(response.data.data.id);
          }
        } else {
          throw new Error(response.data.error || 'Mesaj gönderilemedi');
        }
      } catch (error) {
        console.error(`Send message attempt ${retryCount + 1} failed:`, error);
        
        // Retry logic for network errors or timeouts
        if (retryCount < maxRetries && 
            (error.code === 'ECONNABORTED' || 
             error.message.includes('timeout') || 
             !error.response)) {
          retryCount++;
          console.log(`Retrying message send (attempt ${retryCount}/${maxRetries})...`);
          
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
          return attemptSendMessage();
        }
        
        // Final failure - show error message
        let errorContent = 'Mesaj gönderilirken bir hata oluştu. Lütfen tekrar deneyin.';
        
        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
          errorContent = 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.';
        } else if (error.response?.status === 500) {
          errorContent = 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.';
        } else if (error.response?.status === 401) {
          errorContent = 'Oturum süresi doldu. Lütfen tekrar giriş yapın.';
        }

        // Add error message
        const errorMessage = {
          id: Date.now() + 1,
          content: errorContent,
          sender: 'error',
          timestamp: new Date().toISOString()
        };

        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    };

    // Start the first attempt
    await attemptSendMessage();
  };

  // Poll for message updates when processing
  const pollForMessageUpdate = async (messageId) => {
    let attempts = 0;
    const maxAttempts = 60; // Increased to 60 seconds for longer processing

    const poll = async () => {
      try {
        console.log(`🔄 Polling attempt ${attempts + 1}/${maxAttempts} for message: ${messageId}`);
        
        // Use the status endpoint that doesn't require authentication
        const response = await api.get(`/api/chat/messages/${messageId}/status`);

        console.log('📡 Polling Response:', {
          success: response.data.success,
          hasData: !!response.data.data,
          hasResponse: !!response.data.data?.response,
          responseLength: response.data.data?.response?.length || 0,
          fullResponse: response.data
        });

        if (response.data.success && response.data.data?.response) {
          // Check if this is the final trained_data response (not the processing message)
          const isFinalTrainedData = response.data.data.response !== "I'm processing your files and will respond shortly...";
          
          console.log('🔍 Polling Response Analysis:', {
            messageId: messageId,
            responseContent: response.data.data.response,
            isFinalTrainedData: isFinalTrainedData,
            responseLength: response.data.data.response?.length || 0,
            processingStatus: response.data.data.processing,
            metadata: response.data.data.metadata
          });
          
          if (isFinalTrainedData) {
            // Log final trained data response
            console.log('🎯 Final Trained Data Received from N8N:', {
              messageId: messageId,
              content: response.data.data.response,
              timestamp: new Date().toISOString(),
              processingComplete: true,
              isTrainedData: true,
              source: 'N8N Workflow Completion'
            });

            // Update the message with final trained data response
            setMessages(prev => prev.map(msg =>
              msg.messageId === messageId
                ? { 
                    ...msg, 
                    content: response.data.data.response, 
                    processing: false,
                    isTrainedData: true,
                    finalResponse: true
                  }
                : msg
            ));
            console.log('✅ Message updated with final trained data from N8N');
            return; // Stop polling
          } else {
            // Still processing, continue polling
            console.log('⏳ Still processing... continuing to poll for trained data');
          }
        } else {
          console.log('⚠️ Polling response missing data:', {
            success: response.data.success,
            hasData: !!response.data.data,
            hasResponse: !!response.data.data?.response
          });
        }

        attempts++;
        if (attempts < maxAttempts) {
          // Log progress every 10 attempts
          if (attempts % 10 === 0) {
            console.log(`⏳ Polling progress: ${attempts}/${maxAttempts} attempts completed`);
          }
          setTimeout(poll, 1000); // Poll every second
        } else {
          // Timeout - update with error message
          console.log('❌ Polling timeout reached, checking for final response...');
          
          // Try one more time to get the final response
          try {
            const finalCheck = await api.get(`/api/chat/messages/${messageId}/status`);
            if (finalCheck.data.success && finalCheck.data.data?.response) {
              const finalResponse = finalCheck.data.data.response;
              const isFinal = finalResponse !== "I'm processing your files and will respond shortly...";
              
              if (isFinal) {
                console.log('🎯 Found final response on timeout check:', finalResponse.substring(0, 100) + '...');
                setMessages(prev => prev.map(msg =>
                  msg.messageId === messageId
                    ? { 
                        ...msg, 
                        content: finalResponse, 
                        processing: false,
                        isTrainedData: true,
                        finalResponse: true
                      }
                    : msg
                ));
                return;
              }
            }
          } catch (finalCheckError) {
            console.log('⚠️ Final check failed:', finalCheckError);
          }
          
          // Update with timeout message
          setMessages(prev => prev.map(msg =>
            msg.messageId === messageId
              ? { ...msg, content: 'Processing timeout. Please try again.', processing: false }
              : msg
          ));
          console.log('❌ Polling timeout after 60 seconds');
        }
      } catch (error) {
        console.error('Poll error:', error);
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 1000);
        } else {
          // Final error - update message
          setMessages(prev => prev.map(msg =>
            msg.messageId === messageId
              ? { ...msg, content: 'Error checking message status. Please refresh.', processing: false }
              : msg
          ));
        }
      }
    };

    setTimeout(poll, 1000); // Start polling after 1 second
  };

  const createNewChat = () => {
    setCurrentSession(null);
    setMessages([]);
  };

  const selectSession = async (session) => {
    setCurrentSession(session);
    setIsLoading(true);

    try {
      const response = await api.get(`/api/chat/sessions/${session.id}/messages`);
      if (response.data.success) {
        const backendMessages = response.data.data?.messages || response.data.messages || [];

        // Log historical trained data if available
        const trainedDataMessages = backendMessages.filter(msg => msg.response);
        if (trainedDataMessages.length > 0) {
          console.log('📚 Historical Trained Data Loaded:', {
            sessionId: session.id,
            messageCount: backendMessages.length,
            trainedDataCount: trainedDataMessages.length,
            trainedData: trainedDataMessages.map(msg => ({
              id: msg.id,
              userMessage: msg.message,
              aiResponse: msg.response,
              timestamp: msg.created_at
            }))
          });
        }

        // Transform backend message format to frontend format
        const transformedMessages = backendMessages.map(msg => {
          // Create user message
          const userMessage = {
            id: msg.id,
            content: msg.message,
            sender: 'user',
            timestamp: msg.created_at
          };

          // Create AI response message (if response exists)
          const messages = [userMessage];

          if (msg.response) {
            const aiMessage = {
              id: `${msg.id}-ai`,
              content: msg.response,
              sender: 'ai',
              timestamp: msg.created_at,
              isTrainedData: msg.response !== "I'm processing your files and will respond shortly...",
              finalResponse: msg.response !== "I'm processing your files and will respond shortly...",
              messageId: msg.id // Add messageId for future updates
            };
            messages.push(aiMessage);
          }

          return messages;
        }).flat(); // Flatten the array of message arrays

        setMessages(transformedMessages);
        
        // Check if any messages are still processing and need trained_data updates
        const processingMessages = transformedMessages.filter(msg => 
          msg.sender === 'ai' && 
          msg.content === "I'm processing your files and will respond shortly..."
        );
        
        if (processingMessages.length > 0) {
          console.log('🔄 Found processing messages, checking for trained_data updates...');
          processingMessages.forEach(async (msg) => {
            if (msg.messageId) {
              await checkSpecificMessageForTrainedData(msg.messageId);
            }
          });
        }
      }
    } catch (error) {
      console.error('Failed to load session messages:', error);
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSession = async (sessionId) => {
    try {
      await api.delete(`/api/chat/sessions/${sessionId}`);
      await loadChatSessions();

      // If deleted session was current, clear it
      if (currentSession?.id === sessionId) {
        setCurrentSession(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  // Utility function to log current trained data state
  const logTrainedDataState = () => {
    const trainedDataMessages = messages.filter(msg => 
      msg.sender === 'ai' && 
      msg.content && 
      msg.isTrainedData && 
      msg.finalResponse
    );
    
    const processingMessages = messages.filter(msg => 
      msg.sender === 'ai' && 
      msg.processing === true
    );
    
    console.log('📊 Current Trained Data State:', {
      totalMessages: messages.length,
      trainedDataCount: trainedDataMessages.length,
      processingCount: processingMessages.length,
      currentSession: currentSession?.id || 'None',
      trainedData: trainedDataMessages.map(msg => ({
        id: msg.id,
        content: msg.content,
        timestamp: msg.timestamp,
        isTrainedData: msg.isTrainedData,
        finalResponse: msg.finalResponse
      })),
      processingMessages: processingMessages.map(msg => ({
        id: msg.id,
        content: msg.content,
        timestamp: msg.timestamp,
        processing: msg.processing
      }))
    });
  };

  // Function to manually check for trained data updates
  const checkForTrainedDataUpdates = async () => {
    if (!currentSession) return;
    
    try {
      console.log('🔄 Manually checking for trained data updates...');
      const response = await api.get(`/api/chat/sessions/${currentSession.id}/messages`);
      
      if (response.data.success) {
        const backendMessages = response.data.data?.messages || response.data.messages || [];
        
        // Check for new trained data responses
        const newTrainedData = backendMessages.filter(msg => 
          msg.response && 
          msg.response !== "I'm processing your files and will respond shortly..."
        );
        
        if (newTrainedData.length > 0) {
          console.log('🎯 Found new trained data:', newTrainedData.length, 'responses');
          
          // Update messages with new trained data
          setMessages(prev => {
            const updatedMessages = [...prev];
            
            newTrainedData.forEach(backendMsg => {
              const existingMsgIndex = updatedMessages.findIndex(msg => 
                msg.messageId === backendMsg.id || 
                msg.id === `${backendMsg.id}-ai`
              );
              
              if (existingMsgIndex !== -1) {
                // Update existing message
                updatedMessages[existingMsgIndex] = {
                  ...updatedMessages[existingMsgIndex],
                  content: backendMsg.response,
                  processing: false,
                  isTrainedData: true,
                  finalResponse: true
                };
                console.log('✅ Updated message with trained data:', backendMsg.response.substring(0, 100) + '...');
              } else {
                console.log('⚠️ No matching frontend message found for backend message:', backendMsg.id);
              }
            });
            
            return updatedMessages;
          });
        } else {
          console.log('ℹ️ No new trained data found');
        }
      }
    } catch (error) {
      console.error('Failed to check for trained data updates:', error);
    }
  };

  // Function to directly check a specific message for trained_data
  const checkSpecificMessageForTrainedData = async (messageId) => {
    try {
      console.log(`🔍 Directly checking message ${messageId} for trained_data...`);
      
      // Try the status endpoint first
      const statusResponse = await api.get(`/api/chat/messages/${messageId}/status`);
      console.log('📡 Status endpoint response:', statusResponse.data);
      
      if (statusResponse.data.success && statusResponse.data.data?.response) {
        const response = statusResponse.data.data.response;
        const isFinal = response !== "I'm processing your files and will respond shortly...";
        
        if (isFinal) {
          console.log('🎯 Found trained_data in status endpoint:', response.substring(0, 100) + '...');
          
          // Update the message
          setMessages(prev => prev.map(msg =>
            msg.messageId === messageId
              ? { 
                  ...msg, 
                  content: response, 
                  processing: false,
                  isTrainedData: true,
                  finalResponse: true
                }
              : msg
          ));
          return true;
        }
      }
      
      // If status endpoint doesn't have final response, try the main message endpoint
      try {
        const messageResponse = await api.get(`/api/chat/messages/${messageId}`);
        console.log('📡 Main message endpoint response:', messageResponse.data);
        
        if (messageResponse.data.success && messageResponse.data.data?.response) {
          const response = messageResponse.data.data.response;
          const isFinal = response !== "I'm processing your files and will respond shortly...";
          
          if (isFinal) {
            console.log('🎯 Found trained_data in main message endpoint:', response.substring(0, 100) + '...');
            
            // Update the message
            setMessages(prev => prev.map(msg =>
              msg.messageId === messageId
                ? { 
                    ...msg, 
                    content: response, 
                    processing: false,
                    isTrainedData: true,
                    finalResponse: true
                  }
                : msg
            ));
            return true;
          }
        }
      } catch (messageError) {
        console.log('⚠️ Main message endpoint failed:', messageError);
      }
      
      console.log('❌ No trained_data found for message:', messageId);
      return false;
      
    } catch (error) {
      console.error('Failed to check specific message for trained_data:', error);
      return false;
    }
  };

  // Function to verify message ID and show detailed polling info
  const verifyMessageIdForPolling = async (messageId) => {
    try {
      console.log(`🔍 Verifying message ID for polling: ${messageId}`);
      
      // Check if message exists in database
      const response = await api.get(`/api/chat/messages/${messageId}/status`);
      console.log('📡 Message verification response:', response.data);
      
      if (response.data.success) {
        const message = response.data.data;
        console.log('✅ Message verified:', {
          id: message.id,
          hasResponse: !!message.response,
          responseLength: message.response?.length || 0,
          responsePreview: message.response ? message.response.substring(0, 100) + '...' : 'No response',
          messageType: message.message_type,
          createdAt: message.created_at
        });
        
        // Check if this message has the trained_data
        if (message.response && message.response !== "I'm processing your files and will respond shortly...") {
          console.log('🎯 This message already has trained_data!');
          return true;
        } else {
          console.log('⏳ Message still processing or no response yet');
          return false;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Failed to verify message ID:', error);
      return false;
    }
  };

  // Function to show detailed message status for debugging
  const debugMessageStatus = () => {
    console.log('🔍 === MESSAGE STATUS DEBUG ===');
    console.log('Current Session:', currentSession?.id || 'None');
    console.log('Total Messages:', messages.length);
    
    messages.forEach((msg, index) => {
      console.log(`Message ${index + 1}:`, {
        id: msg.id,
        messageId: msg.messageId,
        sender: msg.sender,
        content: msg.content?.substring(0, 100) + (msg.content?.length > 100 ? '...' : ''),
        processing: msg.processing,
        isTrainedData: msg.isTrainedData,
        finalResponse: msg.finalResponse,
        timestamp: msg.timestamp
      });
    });
    
    // Check for processing messages
    const processingMessages = messages.filter(msg => msg.processing === true);
    if (processingMessages.length > 0) {
      console.log('⏳ Processing Messages:', processingMessages.length);
      processingMessages.forEach(msg => {
        console.log(`  - Message ID: ${msg.messageId}, Content: ${msg.content}`);
      });
    }
    
    // Check for trained data messages
    const trainedDataMessages = messages.filter(msg => msg.isTrainedData === true);
    if (trainedDataMessages.length > 0) {
      console.log('🎯 Trained Data Messages:', trainedDataMessages.length);
      trainedDataMessages.forEach(msg => {
        console.log(`  - Message ID: ${msg.messageId}, Content: ${msg.content?.substring(0, 100)}...`);
      });
    }
    
    console.log('=== END DEBUG ===');
  };

  const value = {
    messages,
    currentSession,
    chatSessions,
    isTyping,
    isLoading,
    messagesEndRef,
    sendMessage,
    createNewChat,
    selectSession,
    deleteSession,
    loadChatSessions,
    logTrainedDataState,
    checkForTrainedDataUpdates,
    checkSpecificMessageForTrainedData,
    verifyMessageIdForPolling,
    debugMessageStatus
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
