const OpenAI = require('openai');
const { logger } = require('../utils/logger');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generate personalized AI response using OpenAI
 * @param {Object} userContext - User context and training data
 * @param {string} message - User's message
 * @param {Array} chatHistory - Previous chat messages
 * @returns {Promise<string>} AI generated response
 */
async function generatePersonalizedResponse(userContext, message, chatHistory = []) {
  try {
    logger.info('Generating OpenAI response...');
    
    // Build context-aware prompt
    const systemPrompt = buildSystemPrompt(userContext);
    const messages = buildMessageArray(systemPrompt, message, chatHistory);
    
    // Generate response using OpenAI
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: messages,
      max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 2048,
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7,
      top_p: 0.95,
      frequency_penalty: 0.1,
      presence_penalty: 0.1,
    });
    
    const response = completion.choices[0]?.message?.content;
    
    if (response && response.trim().length > 0) {
      logger.info('Successfully generated OpenAI response');
      return response.trim();
    } else {
      throw new Error('Empty response from OpenAI');
    }
    
  } catch (error) {
    logger.error('OpenAI generation failed:', error);
    return generateFallbackResponse(userContext, message);
  }
}

/**
 * Build system prompt for OpenAI
 * @param {Object} userContext - User context and training data
 * @returns {string} System prompt
 */
function buildSystemPrompt(userContext) {
  let prompt = `You are an AI assistant for Eyüboğlu Educational Institution. `;
  prompt += `You help students, teachers, and administrators with educational content and file analysis.\n\n`;
  
  // Add user context
  if (userContext.role) {
    prompt += `User Role: ${userContext.role}\n`;
  }
  if (userContext.name) {
    prompt += `User Name: ${userContext.name}\n`;
  }
  
  // Add training data context if available
  if (userContext.trainingData && userContext.trainingData.trim().length > 0) {
    prompt += `\nRelevant Educational Content:\n${userContext.trainingData.substring(0, 3000)}...\n\n`;
  }
  
  // Add processed files context
  if (userContext.processedFiles && userContext.processedFiles.length > 0) {
    prompt += `Files being analyzed:\n`;
    userContext.processedFiles.forEach((file, index) => {
      prompt += `- ${file.file_name} (${file.file_type}, ${file.chunk_count || 0} chunks)\n`;
    });
    prompt += `\n`;
  }
  
  // Add new chunks context
  if (userContext.newChunks && userContext.newChunks.length > 0) {
    prompt += `New content chunks to analyze:\n`;
    userContext.newChunks.slice(0, 3).forEach((chunk, index) => {
      prompt += `Chunk ${index + 1}: ${chunk.text ? chunk.text.substring(0, 200) + '...' : 'No text'}\n`;
    });
    prompt += `\n`;
  }
  
  // Add instructions
  prompt += `Instructions:\n`;
  prompt += `1. Provide accurate, helpful responses based on the educational content provided\n`;
  prompt += `2. If analyzing files, reference specific content from the chunks\n`;
  prompt += `3. Be educational, supportive, and professional\n`;
  prompt += `4. If you don't have enough context, ask for clarification\n`;
  prompt += `5. Keep responses concise but informative\n`;
  prompt += `6. Focus on educational value and learning outcomes\n\n`;
  
  return prompt;
}

/**
 * Build messages array for OpenAI API
 * @param {string} systemPrompt - System prompt
 * @param {string} message - Current user message
 * @param {Array} chatHistory - Previous chat messages
 * @returns {Array} Messages array for OpenAI
 */
function buildMessageArray(systemPrompt, message, chatHistory) {
  const messages = [
    { role: 'system', content: systemPrompt }
  ];
  
  // Add chat history (last 10 messages to stay within token limits)
  if (chatHistory && chatHistory.length > 0) {
    const recentHistory = chatHistory.slice(-10);
    recentHistory.forEach(msg => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    });
  }
  
  // Add current message
  messages.push({ role: 'user', content: message });
  
  return messages;
}

/**
 * Generate fallback response when AI fails
 * @param {Object} userContext - User context
 * @param {string} message - User's message
 * @returns {string} Fallback response
 */
function generateFallbackResponse(userContext, message) {
  const fallbackResponses = [
    "I'm here to help you with your educational needs. I can analyze your files and provide insights based on the content you've shared.",
    "I'm currently processing your request. I can see you have educational materials available, and I'll be able to provide more specific help once the analysis is complete.",
    "Thank you for your message. I'm designed to help with educational content analysis and can provide guidance based on your files and questions.",
    "I'm here to assist you with your educational materials. Please let me know if you have specific questions about your content or need help with analysis."
  ];
  
  // Select response based on context
  if (userContext.trainingData) {
    return "I can see you have educational content available. I'm here to help analyze and provide insights based on your materials. What specific questions do you have?";
  } else if (userContext.processedFiles && userContext.processedFiles.length > 0) {
    return `I'm analyzing ${userContext.processedFiles.length} file(s) for you. Once the processing is complete, I'll be able to provide detailed insights and answer your questions about the content.`;
  } else {
    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
  }
}

/**
 * Test OpenAI connection
 * @returns {Promise<Object>} Test results
 */
async function testOpenAIConnection() {
  try {
    logger.info('Testing OpenAI connection...');
    
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello, this is a test message.' }],
      max_tokens: 50,
    });
    
    const response = completion.choices[0]?.message?.content;
    
    return {
      status: 'success',
      response: response,
      working: true,
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
    };
    
  } catch (error) {
    logger.error('OpenAI connection test failed:', error);
    
    return {
      status: 'error',
      error: error.message,
      working: false,
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
    };
  }
}

/**
 * Generate response for specific file analysis
 * @param {Object} fileData - File information and content
 * @param {string} userQuestion - User's question about the file
 * @param {Object} userContext - User context
 * @returns {Promise<string>} AI generated analysis
 */
async function analyzeFileContent(fileData, userQuestion, userContext) {
  try {
    const systemPrompt = `You are an educational content analyzer. Analyze the provided file content and answer the user's question with educational insights.

File: ${fileData.file_name}
Type: ${fileData.file_type}
Question: ${userQuestion}

Instructions:
1. Provide a detailed analysis based on the file content
2. Answer the specific question asked
3. Highlight key insights and important information
4. Be educational and helpful
5. If the content is insufficient, suggest what additional information might be needed

Analyze the following content:`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: fileData.content || 'No content available' }
    ];

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: messages,
      max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 3072,
      temperature: 0.3, // Lower temperature for analysis
    });

    const response = completion.choices[0]?.message?.content;
    return response ? response.trim() : 'Unable to analyze file content at this time.';
    
  } catch (error) {
    logger.error('File analysis failed:', error);
    return `I'm having trouble analyzing this file right now. The file appears to be ${fileData.file_type} format with ${fileData.content ? fileData.content.length : 0} characters of content. Please try again later or contact support if the issue persists.`;
  }
}

module.exports = {
  generatePersonalizedResponse,
  testOpenAIConnection,
  analyzeFileContent,
  generateFallbackResponse
}; 