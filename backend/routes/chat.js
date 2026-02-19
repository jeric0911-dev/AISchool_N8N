const express = require('express');
const { supabaseAdmin } = require('../config/database');

const { authenticateToken, ensureDataOwnership } = require('../middleware/auth');
const { validateChatMessage } = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');
const axios = require('axios');

const router = express.Router();

// @desc    Send a message and get AI response
// @route   POST /api/chat/message
// @access  Private
router.post('/message', authenticateToken, validateChatMessage, asyncHandler(async (req, res) => {
  const { message, session_id } = req.body;
  const userId = req.user.id;

  let sessionId = session_id;

  // Create new session if not provided
  if (!sessionId) {
    const { data: newSession, error: sessionError } = await supabaseAdmin
      .from('chat_sessions')
      .insert({
        user_id: userId,
        title: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
        is_active: true
      })
      .select()
      .single();

    if (sessionError) {
      logger.error('Session creation error:', sessionError);
      throw new AppError('Failed to create chat session', 500, 'SESSION_CREATION_FAILED');
    }

    sessionId = newSession.id;
  }

  // Verify session belongs to user
  const { data: session, error: sessionCheckError } = await supabaseAdmin
    .from('chat_sessions')
    .select('id, user_id')
    .eq('id', sessionId)
    .eq('user_id', userId)
    .single();

  if (sessionCheckError || !session) {
    throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
  }

  // Save user message first (without AI response)
  const { data: savedMessage, error: messageError } = await supabaseAdmin
    .from('chat_messages')
    .insert({
      session_id: sessionId,
      user_id: userId,
      message: message,
      response: null, // Will be updated after N8N processing
      message_type: 'user',
      metadata: {
        processing_status: 'pending',
        n8n_triggered: true
      }
    })
    .select()
    .single();

  if (messageError) {
    logger.error('Message save error:', messageError);
    throw new AppError('Failed to save message', 500, 'MESSAGE_SAVE_FAILED');
  }

  // Trigger N8N workflow to process user's files
  try {
    logger.info(`Triggering N8N workflow for user: ${req.user.email}, message: "${message.substring(0, 50)}..."`);
    
    // Log N8N configuration
    console.log('🔧 N8N Configuration:', {
      webhookUrl: process.env.N8N_WEBHOOK_URL ? 'Present' : 'Missing',
      apiKey: process.env.N8N_API_KEY ? 'Present' : 'Missing',
      timeout: 30000
    });

    if (!process.env.N8N_WEBHOOK_URL) {
      throw new Error('N8N_WEBHOOK_URL environment variable is not set');
    }

    if (!process.env.N8N_API_KEY) {
      throw new Error('N8N_API_KEY environment variable is not set');
    }

    const n8nPayload = {
      message: message,
      user_id: userId,
      session_id: sessionId,
      message_id: savedMessage.id,
      bearer_token: process.env.N8N_API_KEY
    };

    console.log('📤 Sending N8N payload:', JSON.stringify(n8nPayload, null, 2));

    const n8nResponse = await axios.post(process.env.N8N_WEBHOOK_URL, n8nPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.N8N_API_KEY}`
      },
      timeout: 30000 // 30 second timeout
    });
    
    console.log('✅ N8N Response Status:', n8nResponse.status);
    console.log('✅ N8N Response Data:', n8nResponse.data);
    logger.info('N8N workflow triggered successfully:', n8nResponse.data);

    // Return immediate response to frontend
    res.json({
      success: true,
      data: {
        id: savedMessage.id,
        session_id: sessionId,
        message: message,
        response: "I'm processing your files and will respond shortly...",
        processing: true,
        workflow_id: n8nResponse.data.workflow_id || null,
        created_at: savedMessage.created_at
      }
    });

  } catch (n8nError) {
    console.log('❌ N8N Workflow Trigger Error Details:');
    console.log('  - Error Type:', n8nError.constructor.name);
    console.log('  - Error Message:', n8nError.message);
    console.log('  - Error Code:', n8nError.code);
    console.log('  - Error Response:', n8nError.response?.data);
    console.log('  - Error Status:', n8nError.response?.status);
    console.log('  - Error Headers:', n8nError.response?.headers);
    
    logger.error('N8N workflow trigger failed:', n8nError.message);

    // Update message with error status
    await supabaseAdmin
      .from('chat_messages')
      .update({
        response: 'Sorry, I encountered an error while processing your request. Please try again.',
        metadata: {
          processing_status: 'error',
          error: n8nError.message,
          error_code: n8nError.code,
          error_response: n8nError.response?.data
        }
      })
      .eq('id', savedMessage.id);

    // Return error response to frontend
    res.json({
      success: false,
      error: 'N8N workflow failed',
      data: {
        id: savedMessage.id,
        session_id: sessionId,
        message: message,
        response: 'Sorry, I encountered an error while processing your request. Please try again.',
        processing: false,
        error: n8nError.message,
        error_details: {
          code: n8nError.code,
          response: n8nError.response?.data
        }
      }
    });
    return;

    res.json({
      success: true,
      data: {
        id: savedMessage.id,
        session_id: sessionId,
        message: message,
        response: "I'm here to help! (Note: File processing is temporarily unavailable)",
        processing: false,
        created_at: savedMessage.created_at
      }
    });
  }
}));

// @desc    Test endpoint for N8N debugging
// @route   POST /api/chat/test
// @access  Public
router.post('/test', asyncHandler(async (req, res) => {
  console.log('🧪 Test endpoint called');
  console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
  console.log('🔑 Headers:', JSON.stringify(req.headers, null, 2));
  
  res.json({
    success: true,
    message: 'Test endpoint working',
    received_data: req.body,
    timestamp: new Date().toISOString()
  });
}));

// @desc    Simple test endpoint
// @route   GET /api/chat/test
// @access  Public
router.get('/test', asyncHandler(async (req, res) => {
  console.log('🧪 Test GET endpoint called');
  res.json({
    success: true,
    message: 'Test GET endpoint working',
    timestamp: new Date().toISOString()
  });
}));

// @desc    Test trained_data processing endpoint
// @route   POST /api/chat/test-trained-data
// @access  Public
router.post('/test-trained-data', asyncHandler(async (req, res) => {
  console.log('🧪 Test trained_data endpoint called');
  console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
  
  const { trained_data, user_id, session_id, message } = req.body;
  
  if (trained_data) {
    console.log('✅ Test trained_data received:', trained_data.substring(0, 100) + '...');
    res.json({
      success: true,
      message: 'Test trained_data processing successful',
      data: {
        trained_data: trained_data,
        user_id: user_id,
        session_id: session_id,
        message: message
      },
      timestamp: new Date().toISOString()
    });
  } else {
    res.status(400).json({
      success: false,
      error: 'No trained_data provided in test request'
    });
  }
}));

// @desc    Test N8N connectivity
// @route   POST /api/chat/test-n8n
// @access  Public
router.post('/test-n8n', asyncHandler(async (req, res) => {
  console.log('🧪 Testing N8N connectivity...');
  
  try {
    // Check environment variables
    if (!process.env.N8N_WEBHOOK_URL) {
      return res.status(400).json({
        success: false,
        error: 'N8N_WEBHOOK_URL environment variable is not set'
      });
    }

    if (!process.env.N8N_API_KEY) {
      return res.status(400).json({
        success: false,
        error: 'N8N_API_KEY environment variable is not set'
      });
    }

    console.log('🔧 N8N Configuration Check:', {
      webhookUrl: process.env.N8N_WEBHOOK_URL,
      apiKey: process.env.N8N_API_KEY ? 'Present (length: ' + process.env.N8N_API_KEY.length + ')' : 'Missing',
      timeout: 10000
    });

    // Test simple connection to N8N
    const testPayload = {
      test: true,
      message: 'N8N connectivity test',
      timestamp: new Date().toISOString()
    };

    console.log('📤 Sending test payload to N8N...');
    
    const response = await axios.post(process.env.N8N_WEBHOOK_URL, testPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.N8N_API_KEY}`
      },
      timeout: 10000 // 10 second timeout for test
    });

    console.log('✅ N8N Test Response:', {
      status: response.status,
      data: response.data
    });

    res.json({
      success: true,
      message: 'N8N connectivity test successful',
      n8n_response: response.data,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.log('❌ N8N Test Failed:', {
      error_type: error.constructor.name,
      error_message: error.message,
      error_code: error.code,
      error_response: error.response?.data,
      error_status: error.response?.status
    });

    res.status(500).json({
      success: false,
      error: 'N8N connectivity test failed',
      error_details: {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status
      },
      timestamp: new Date().toISOString()
    });
  }
}));

// @desc    Debug endpoint to check session messages
// @route   GET /api/chat/debug/session/:sessionId
// @access  Public
router.get('/debug/session/:sessionId', asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  
  console.log(`🔍 Debug endpoint called for session: ${sessionId}`);
  
  try {
    // Get all messages for this session
    const { data: messages, error } = await supabaseAdmin
      .from('chat_messages')
      .select('id, message, response, message_type, created_at, metadata, user_id, session_id')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.log(`❌ Error fetching messages:`, error);
      throw error;
    }

    console.log(`✅ Found ${messages?.length || 0} messages for session ${sessionId}`);
    
    if (messages && messages.length > 0) {
      messages.forEach((msg, index) => {
        console.log(`  Message ${index + 1}:`, {
          id: msg.id,
          type: msg.message_type,
          hasResponse: !!msg.response,
          responseLength: msg.response?.length || 0,
          responsePreview: msg.response ? msg.response.substring(0, 100) + '...' : 'No response',
          createdAt: msg.created_at,
          metadata: msg.metadata
        });
      });
    }

    res.json({
      success: true,
      sessionId: sessionId,
      messageCount: messages?.length || 0,
      messages: messages || [],
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.log(`❌ Debug endpoint error:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to debug session',
      details: error.message
    });
  }
}));

// @desc    Process chat message with N8N results
// @route   POST /api/chat/process
// @access  Private (N8N only)
router.post('/process', asyncHandler(async (req, res) => {
  console.log('🚀 ===== PROCESS ROUTE CALLED =====');
  console.log('📅 Timestamp:', new Date().toISOString());
  console.log('🔑 Authorization header:', req.headers.authorization ? 'Present' : 'Missing');
  console.log('📝 Request body keys:', Object.keys(req.body || {}));
  
    const { user_id, session_id, message, processed_files, trained_data } = req.body;
  
    // Basic validation
  if (!user_id || !session_id || !message) {
    console.log('❌ Missing required fields');
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: user_id, session_id, and message are required'
    });
  }
  
  console.log('✅ Basic validation passed');
  
  // Check if trained_data is present (optional field)
  if (!trained_data) {
    console.log('⚠️ No trained_data (AI response) received from n8n');
  } else {
    console.log('✅ trained_data (AI response) received from n8n');
    console.log('📝 Trained data content preview:', trained_data.substring(0, 200) + (trained_data.length > 200 ? '...' : ''));
    console.log('📏 Trained data length:', trained_data.length, 'characters');
  }
  
  // Extract chunks from processed_files if available
  let extractedChunks = [];
  if (processed_files) {
    if (Array.isArray(processed_files)) {
      extractedChunks = processed_files;
    } else {
      // Handle single object case - extract relevant data
      extractedChunks = [{
        text: processed_files.text_length ? `File: ${processed_files.file_name} (${processed_files.text_length} chars)` : 'No text content',
        file_name: processed_files.file_name,
        file_type: processed_files.file_type,
        chunk_count: processed_files.chunk_count,
        processing_success: processed_files.processing_success
      }];
    }
  }
  
  // 🔍 CONSOLE LOGGING: Log all N8N incoming data
  console.log('\n🚀 ===== N8N WEBHOOK DATA RECEIVED =====');
  console.log('📅 Timestamp:', new Date().toISOString());
  console.log('📝 Request Body:', JSON.stringify(req.body, null, 2));
  console.log('🔑 Headers:', JSON.stringify(req.headers, null, 2));
  console.log('');
  console.log('📊 Extracted Data:');
  console.log('  - user_id:', user_id);
  console.log('  - session_id:', session_id);
  console.log('  - message:', message);
  console.log('  - processed_files:', processed_files);
  console.log('  - chunks:', extractedChunks);
  console.log('  - chunks_count:', extractedChunks ? extractedChunks.length : 0);
  console.log('  - processed_files_count:', processed_files ? processed_files.length : 0);
  console.log('  - trained_data:', trained_data ? 'Present' : 'Missing');
  
  if (extractedChunks && extractedChunks.length > 0) {
    console.log('\n📄 CHUNKS DETAILS:');
    extractedChunks.forEach((chunk, index) => {
      console.log(`  Chunk ${index + 1}:`);
      console.log(`    - Text length: ${chunk.text ? chunk.text.length : 'N/A'} chars`);
      console.log(`    - Metadata:`, chunk.metadata || 'N/A');
      console.log(`    - Source file: ${chunk.metadata?.source_file || 'N/A'}`);
      console.log(`    - File type: ${chunk.metadata?.file_type || 'N/A'}`);
    });
  }

  if (processed_files) {
    console.log('\n📁 PROCESSED FILES DETAILS:');
    if (Array.isArray(processed_files)) {
      // Handle array format
      processed_files.forEach((file, index) => {
        console.log(`  File ${index + 1}:`);
        console.log(`    - Name: ${file.file_name || 'N/A'}`);
        console.log(`    - Type: ${file.file_type || 'N/A'}`);
        console.log(`    - Size: ${file.file_size || 'N/A'} bytes`);
        console.log(`    - Chunks: ${file.chunk_count || 'N/A'}`);
        console.log(`    - Processing success: ${file.processing_success || 'N/A'}`);
      });
    } else {
      // Handle object format (single file)
      console.log(`  File: ${processed_files.file_name || 'N/A'}`);
      console.log(`    - Type: ${processed_files.file_type || 'N/A'}`);
      console.log(`    - Size: ${processed_files.file_size || 'N/A'} bytes`);
      console.log(`    - Chunks: ${processed_files.chunk_count || 'N/A'}`);
      console.log(`    - Processing success: ${processed_files.processing_success || 'N/A'}`);
    }
  }
  console.log('===========================================\n');

  // Check environment variables
  console.log('�� Environment check:');
  console.log('  - N8N_API_KEY:', process.env.N8N_API_KEY ? 'Present' : 'Missing');
  console.log('  - SUPABASE_URL:', process.env.SUPABASE_URL ? 'Present' : 'Missing');
  console.log('  - SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Missing');

  // Verify this is a legitimate N8N request
  const authHeader = req.headers.authorization;
  console.log('🔑 Checking authorization...');
  console.log('🔑 Expected API key:', process.env.N8N_API_KEY ? 'Present' : 'Missing');
  console.log('🔑 Received header:', authHeader ? 'Present' : 'Missing');
  
  if (!authHeader || authHeader !== `Bearer ${process.env.N8N_API_KEY}`) {
    console.log('❌ Authorization failed');
    throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
  }
  console.log('✅ Authorization successful');

  // Validate required fields
  if (!user_id || !session_id || !message) {
    console.log('❌ Missing required fields');
    throw new AppError('Missing required fields: user_id, session_id, and message are required', 400, 'MISSING_REQUIRED_FIELDS');
  }

  console.log('✅ Required fields validation passed');
  logger.info(`Processing N8N results for user: ${user_id}, session: ${session_id}`);

  // Main processing logic wrapped in try-catch
  try {
    // Test database connection first
    console.log('🔍 Testing database connection...');
    try {
      const { data: testData, error: testError } = await supabaseAdmin
        .from('chat_messages')
        .select('id')
        .limit(1);
      
      if (testError) {
        console.log('❌ Database connection test failed:', testError);
        throw new AppError('Database connection failed', 500, 'DATABASE_CONNECTION_FAILED');
      }
      console.log('✅ Database connection test successful');
    } catch (dbTestError) {
      console.log('❌ Database connection test error:', dbTestError);
      throw dbTestError;
    }

    // Find the most recent message for this user and session
    console.log('🔍 Looking for recent message...');
    let message_id = null; // Declare at function scope level
    
    try {
      const { data: recentMessage, error: messageError } = await supabaseAdmin
        .from('chat_messages')
        .select('id, message, response, message_type, created_at')
        .eq('user_id', user_id)
        .eq('session_id', session_id)
        .eq('message_type', 'user')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (messageError || !recentMessage) {
        console.log('❌ Message lookup failed:', messageError);
        console.log('⚠️ No recent message found, but continuing with data processing...');
        message_id = null;
      } else {
        message_id = recentMessage.id;
        console.log('✅ Found message ID:', message_id);
        logger.info(`Found message ID: ${message_id} for processing`);
      }
    } catch (messageLookupError) {
      console.log('❌ Message lookup error:', messageLookupError);
      message_id = null;
    }

    // Get user's training data (including newly processed chunks)
    let trainingData = null;
    try {
      const { data: trainingDataResult, error: trainingError } = await supabaseAdmin
        .from('training_data')
        .select('chunk_text, metadata')
        .eq('user_id', user_id)
        .eq('training_status', 'completed')
        .limit(10); // Get more chunks after processing

      if (trainingError) {
        logger.warn('Failed to fetch training data:', trainingError);
        console.log('⚠️ Training data lookup failed, continuing without it');
      } else {
        trainingData = trainingDataResult;
        console.log('✅ Training data retrieved successfully');
      }
    } catch (trainingError) {
      logger.warn('Failed to fetch training data:', trainingError);
      console.log('⚠️ Training data lookup error, continuing without it');
    }

    // Get chat history for context
    let chatHistory = null;
    try {
      const { data: chatHistoryResult, error: historyError } = await supabaseAdmin
        .from('chat_messages')
        .select('message, response, message_type, created_at')
        .eq('session_id', session_id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (historyError) {
        logger.warn('Failed to fetch chat history:', historyError);
        console.log('⚠️ Chat history lookup failed, continuing without it');
      } else {
        chatHistory = chatHistoryResult;
        console.log('✅ Chat history retrieved successfully');
      }
    } catch (historyError) {
      logger.warn('Failed to fetch chat history:', historyError);
      console.log('⚠️ Chat history lookup error, continuing without it');
    }

    // Get user info
    let user = null;
    try {
      const { data: userData, error: userError } = await supabaseAdmin
        .from('users')
        .select('first_name, last_name, username, email, role')
        .eq('id', user_id)
        .single();

      if (userError) {
        logger.error('Failed to fetch user data:', userError);
        console.log('⚠️ User lookup failed, using default user context');
        user = {
          first_name: 'User',
          last_name: '',
          username: 'user',
          email: 'unknown@example.com',
          role: 'user'
        };
      } else {
        user = userData;
        console.log('✅ User data retrieved successfully');
      }
    } catch (userError) {
      logger.error('Failed to fetch user data:', userError);
      console.log('⚠️ User lookup error, using default user context');
      user = {
        first_name: 'User',
        last_name: '',
        username: 'user',
        email: 'unknown@example.com',
        role: 'user'
      };
    }

    // Prepare user context for AI
    const processedFilesArray = Array.isArray(processed_files) ? processed_files : (processed_files ? [processed_files] : []);
    
    const userContext = {
      role: user.role,
      name: `${user.first_name || user.username || 'User'} ${user.last_name || ''}`.trim(),
      email: user.email,
      trainingData: trainingData ? trainingData.map(td => td.chunk_text).join('\n\n') : null,
      processedFiles: processedFilesArray,
      newChunks: extractedChunks
    };

    // 🔍 CONSOLE LOGGING: Show AI context being prepared
    console.log('\n🤖 ===== AI CONTEXT PREPARATION =====');
    console.log('👤 User Context:', {
      role: userContext.role,
      name: userContext.name,
      email: userContext.email,
      trainingDataLength: userContext.trainingData ? userContext.trainingData.length : 0,
      processedFilesCount: userContext.processedFiles.length,
      newChunksCount: userContext.newChunks.length
    });

    if (userContext.trainingData) {
      console.log('📚 Training Data Preview (first 200 chars):', userContext.trainingData.substring(0, 200) + '...');
    }

    if (userContext.newChunks && userContext.newChunks.length > 0) {
      console.log('🆕 New Chunks Preview:');
      userContext.newChunks.slice(0, 2).forEach((chunk, index) => {
        console.log(`  Chunk ${index + 1} (first 100 chars):`, chunk.text ? chunk.text.substring(0, 100) + '...' : 'No text');
      });
    }

    // Prepare chat history for AI context
    const formattedHistory = chatHistory ? chatHistory.reverse().map(msg => ({
      role: msg.message_type === 'user' ? 'user' : 'assistant',
      content: msg.message_type === 'user' ? msg.message : msg.response
    })) : [];

    console.log('💬 Chat History Count:', formattedHistory.length);
    console.log('=====================================\n');

    // Store the processed data from n8n (no AI response generation needed)
    console.log('\n💾 ===== STORING N8N PROCESSED DATA =====');
    console.log('📥 Storing data received from n8n workflow...');

    // Use the trained_data (AI response) from n8n as the actual response
    let aiResponse;
    if (trained_data) {
      aiResponse = trained_data;
      console.log('✅ Using AI response from n8n (trained_data)');
    } else {
      // Fallback response if no trained_data received
      aiResponse = `I've processed your files and found ${extractedChunks ? extractedChunks.length : 0} content chunks. However, I wasn't able to generate a response at this time. Please try again.`;
      console.log('⚠️ No trained_data received, using fallback response');
    }

    console.log('✅ Data storage completed');
    console.log('📝 Acknowledgment response:', acknowledgmentResponse);
    console.log('=====================================\n');

    // 🔍 COMPREHENSIVE LOGGING: Log all received data from n8n
    console.log('\n📊 ===== COMPLETE N8N DATA RECEIVED SUMMARY =====');
    console.log('🕐 Timestamp:', new Date().toISOString());
    console.log('👤 User Information:');
    console.log('  - User ID:', user_id);
    console.log('  - Session ID:', session_id);
    console.log('  - User Name:', user ? `${user.first_name || 'Unknown'} ${user.last_name || ''}`.trim() : 'Unknown');
    console.log('  - User Role:', user ? user.role : 'Unknown');
    console.log('  - User Email:', user ? user.email : 'Unknown');
    
    console.log('\n💬 Message Details:');
    console.log('  - Original Message:', message);
    console.log('  - Message ID:', message_id || 'Not found');
    
    console.log('\n📁 Processed Files Summary:');
    if (processed_files) {
      if (Array.isArray(processed_files)) {
        console.log('  - Total Files:', processed_files.length);
        processed_files.forEach((file, index) => {
          console.log(`    File ${index + 1}:`);
          console.log(`      - Name: ${file.file_name || 'N/A'}`);
          console.log(`      - Type: ${file.file_type || 'N/A'}`);
          console.log(`      - Size: ${file.file_size || 'N/A'} bytes`);
          console.log(`      - Chunks: ${file.chunk_count || 'N/A'}`);
          console.log(`      - Text Length: ${file.text_length || 'N/A'} chars`);
          console.log(`      - Processing Success: ${file.processing_success || 'N/A'}`);
          console.log(`      - Google Drive ID: ${file.google_drive_file_id || 'N/A'}`);
          console.log(`      - Processed At: ${file.processed_at || 'N/A'}`);
        });
      } else {
        console.log('  - Single File:');
        console.log(`    - Name: ${processed_files.file_name || 'N/A'}`);
        console.log(`    - Type: ${processed_files.file_type || 'N/A'}`);
        console.log(`    - Size: ${processed_files.file_size || 'N/A'} bytes`);
        console.log(`    - Chunks: ${processed_files.chunk_count || 'N/A'}`);
        console.log(`    - Text Length: ${processed_files.text_length || 'N/A'} chars`);
        console.log(`    - Processing Success: ${processed_files.processing_success || 'N/A'}`);
        console.log(`    - Google Drive ID: ${processed_files.google_drive_file_id || 'N/A'}`);
        console.log(`    - Processed At: ${processed_files.processed_at || 'N/A'}`);
        console.log(`    - Message Context: ${processed_files.message_context || 'N/A'}`);
        console.log(`    - CSV Rows: ${processed_files.csv_rows || 'N/A'}`);
        console.log(`    - CSV Headers: ${processed_files.csv_headers || 'N/A'}`);
        console.log(`    - Error Message: ${processed_files.error_message || 'None'}`);
      }
    } else {
      console.log('  - No processed files received');
    }
    
    console.log('\n🔍 Extracted Chunks Summary:');
    if (extractedChunks && extractedChunks.length > 0) {
      console.log('  - Total Chunks:', extractedChunks.length);
      extractedChunks.forEach((chunk, index) => {
        console.log(`    Chunk ${index + 1}:`);
        console.log(`      - Text Preview: ${chunk.text ? chunk.text.substring(0, 100) + '...' : 'No text'}`);
        console.log(`      - File Name: ${chunk.file_name || 'N/A'}`);
        console.log(`      - File Type: ${chunk.file_type || 'N/A'}`);
        console.log(`      - Chunk Count: ${chunk.chunk_count || 'N/A'}`);
        console.log(`      - Processing Success: ${chunk.processing_success || 'N/A'}`);
      });
    } else {
      console.log('  - No chunks extracted');
    }
    
    console.log('\n📚 Training Data Summary:');
    if (trainingData && trainingData.length > 0) {
      console.log('  - Total Training Chunks:', trainingData.length);
      console.log('  - Training Data Preview (first 200 chars):', trainingData[0]?.chunk_text ? trainingData[0].chunk_text.substring(0, 200) + '...' : 'No content');
    } else {
      console.log('  - No existing training data found');
    }
    
    console.log('\n💬 Chat History Summary:');
    if (chatHistory && chatHistory.length > 0) {
      console.log('  - Total Chat Messages:', chatHistory.length);
      console.log('  - Recent Messages:');
      chatHistory.slice(0, 3).forEach((msg, index) => {
        console.log(`    Message ${index + 1}:`);
        console.log(`      - Type: ${msg.message_type || 'N/A'}`);
        console.log(`      - Content: ${msg.message || msg.response || 'N/A'}`);
        console.log(`      - Created: ${msg.created_at || 'N/A'}`);
      });
    } else {
      console.log('  - No chat history found');
    }
    
    console.log('\n🤖 AI Response (trained_data) Summary:');
    if (trained_data) {
      console.log('  - AI Response Present: Yes');
      console.log('  - AI Response Type:', typeof trained_data);
      console.log('  - AI Response Length:', trained_data ? trained_data.length || 'N/A' : 'N/A');
      console.log('  - AI Response Preview:', trained_data ? (trained_data.substring ? trained_data.substring(0, 200) + '...' : JSON.stringify(trained_data).substring(0, 200) + '...') : 'No content');
    } else {
      console.log('  - AI Response Present: No');
    }
    
    console.log('\n✅ Storage Status:');
    console.log('  - Message ID:', message_id || 'Not available');
    console.log('  - AI Response Length:', aiResponse.length);
    console.log('  - AI Response Preview:', aiResponse.substring(0, 200) + (aiResponse.length > 200 ? '...' : ''));
    console.log('  - Processing Status: completed');
    console.log('  - N8N Triggered: true');
    console.log('  - Frontend Response: Ready to send AI response to user');
    
    console.log('===========================================\n');

    // Update the message with AI response from n8n
    if (message_id) {
      try {
        const { error: updateError } = await supabaseAdmin
          .from('chat_messages')
          .update({
            response: aiResponse,
            metadata: {
              processing_status: 'completed',
              n8n_triggered: true,
              trained_data_received: !!trained_data,
              processed_files: processed_files || [],
              chunks_count: extractedChunks ? extractedChunks.length : 0,
              training_data_chunks: trainingData ? trainingData.length : 0
            }
          })
          .eq('id', message_id);

        if (updateError) {
          logger.error('Failed to update message with acknowledgment:', updateError);
          console.log('⚠️ Message update failed, but continuing with response');
        } else {
          console.log('✅ Message updated successfully');
        }
      } catch (updateError) {
        logger.error('Failed to update message with acknowledgment:', updateError);
        console.log('⚠️ Message update error, but continuing with response');
      }
    } else {
      logger.warn('No message_id available, skipping message update');
      console.log('⚠️ No message_id available, skipping message update');
      
      // Try to create a new message record if none exists
      try {
        console.log('🆕 Attempting to create new message record...');
        const { data: newMessage, error: createError } = await supabaseAdmin
          .from('chat_messages')
          .insert({
            session_id: session_id,
            user_id: user_id,
            message: message,
            response: aiResponse,
            message_type: 'ai',
            metadata: {
              processing_status: 'completed',
              n8n_triggered: true,
              trained_data_received: !!trained_data,
              processed_files: processed_files || [],
              chunks_count: extractedChunks ? extractedChunks.length : 0,
              training_data_chunks: trainingData ? trainingData.length : 0,
              created_via_n8n_callback: true
            }
          })
          .select()
          .single();

        if (createError) {
          console.log('⚠️ Failed to create new message record:', createError);
        } else {
          console.log('✅ New message record created with ID:', newMessage.id);
          message_id = newMessage.id;
        }
      } catch (createError) {
        console.log('⚠️ Error creating new message record:', createError);
      }
    }

    // Log successful processing
    try {
      await supabaseAdmin
        .from('system_logs')
        .insert({
          user_id: user_id,
          action: 'chat_message_processed',
          resource_type: 'chat',
          resource_id: message_id || 'unknown',
          details: {
            session_id: session_id,
            message_length: message.length,
            response_length: aiResponse.length,
            trained_data_received: !!trained_data,
            processed_files: Array.isArray(processed_files) ? processed_files.length : (processed_files ? 1 : 0),
            chunks_count: extractedChunks ? extractedChunks.length : 0,
            training_data_chunks: trainingData ? trainingData.length : 0
          },
          ip_address: req.ip
        });
      console.log('✅ System log created successfully');
    } catch (logError) {
      logger.warn('Failed to log system event:', logError);
      console.log('⚠️ System logging failed, but continuing with response');
    }

    logger.info(`Chat message processed successfully with N8N data for user: ${user.email}`);

    res.json({
      success: true,
      message: 'AI response received and stored successfully from n8n',
      data: {
        message_id: message_id,
        ai_response: aiResponse,
        processed_files: Array.isArray(processed_files) ? processed_files : (processed_files ? [processed_files] : []),
        chunks_count: extractedChunks ? extractedChunks.length : 0,
        trained_data_received: !!trained_data,
        ai_response_length: aiResponse.length,
        storage_status: 'completed',
        trained_data: trained_data // Include the actual trained_data
      }
    });

  } catch (error) {
    logger.error('Error processing N8N results:', error);

    // 🔍 CONSOLE LOGGING: Error details
    console.log('\n❌ ===== ERROR PROCESSING N8N RESULTS =====');
    console.log('🚨 Error Type:', error.constructor.name);
    console.log('📝 Error Message:', error.message);
    console.log('🔍 Error Stack:', error.stack);
    console.log('🔍 Error Code:', error.code);
    console.log('🔍 Error Details:', error.details);
    console.log('📊 Data that caused error:');
    console.log('  - user_id:', user_id);
    console.log('  - session_id:', session_id);
    console.log('  - chunks_count:', extractedChunks ? extractedChunks.length : 0);
    console.log('  - processed_files_count:', Array.isArray(processed_files) ? processed_files.length : (processed_files ? 1 : 0));
    console.log('  - message:', message);
    console.log('  - processed_files:', JSON.stringify(processed_files, null, 2));
    console.log('  - chunks:', extractedChunks ? JSON.stringify(extractedChunks.slice(0, 2), null, 2) : 'No chunks');
    console.log('===========================================\n');

    // Try to update message with error status if we have a message_id
    if (typeof message_id !== 'undefined') {
      try {
        await supabaseAdmin
          .from('chat_messages')
          .update({
            response: 'Sorry, I encountered an error while processing your files. Please try again.',
            metadata: {
              processing_status: 'error',
              error: error.message
            }
          })
          .eq('id', message_id);
      } catch (updateError) {
        logger.error('Failed to update message with error status:', updateError);
      }
    }

    // Even if there's an error, try to send the trained_data response
    // This ensures the frontend gets the AI response even if database operations fail
    if (trained_data) {
      console.log('🎯 Attempting to send trained_data despite database errors...');
      try {
        res.json({
          success: true, // Still return success since we have the trained_data
          message: 'AI response received from n8n (with storage warnings)',
          data: {
            message_id: null,
            ai_response: trained_data,
            processed_files: Array.isArray(processed_files) ? processed_files : (processed_files ? [processed_files] : []),
            chunks_count: extractedChunks ? extractedChunks.length : 0,
            trained_data_received: true,
            ai_response_length: trained_data.length,
            storage_status: 'partial',
            trained_data: trained_data,
            warnings: ['Database storage encountered issues, but AI response is available']
          }
        });
        return; // Exit early to prevent double response
      } catch (responseError) {
        console.log('❌ Failed to send trained_data response:', responseError);
      }
    }

    res.status(500).json({
      success: false,
      error: 'Failed to process message with N8N data',
      data: {
        trained_data: trained_data
      }
    });
  }
}));




// @desc    Get chat history for a session
// @route   GET /api/chat/sessions/:sessionId/messages
// @access  Private
router.get('/sessions/:sessionId/messages', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  // Verify session belongs to user
  const { data: session, error: sessionError } = await supabaseAdmin
    .from('chat_sessions')
    .select('id, user_id, title')
    .eq('id', sessionId)
    .eq('user_id', req.user.id)
    .single();

  if (sessionError || !session) {
    throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
  }

  // Get messages with pagination
  const offset = (page - 1) * limit;
  const { data: messages, error: messagesError, count } = await supabaseAdmin
    .from('chat_messages')
    .select('id, message, response, message_type, created_at, metadata', { count: 'exact' })
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .range(offset, offset + limit - 1);

  if (messagesError) {
    logger.error('Messages fetch error:', messagesError);
    throw new AppError('Failed to fetch messages', 500, 'MESSAGES_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      session: session,
      messages: messages || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Get user's chat sessions
// @route   GET /api/chat/sessions
// @access  Private
router.get('/sessions', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  const { data: sessions, error: sessionsError, count } = await supabaseAdmin
    .from('chat_sessions')
    .select(`
            id, title, is_active, created_at, updated_at,
            chat_messages(count)
        `, { count: 'exact' })
    .eq('user_id', req.user.id)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (sessionsError) {
    logger.error('Sessions fetch error:', sessionsError);
    throw new AppError('Failed to fetch chat sessions', 500, 'SESSIONS_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      sessions: sessions || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Update chat session title
// @route   PUT /api/chat/sessions/:sessionId
// @access  Private
router.put('/sessions/:sessionId', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { title } = req.body;

  if (!title || title.trim().length === 0) {
    throw new AppError('Title is required', 400, 'TITLE_REQUIRED');
  }

  // Verify session belongs to user and update
  const { data: updatedSession, error } = await supabaseAdmin
    .from('chat_sessions')
    .update({ title: title.trim() })
    .eq('id', sessionId)
    .eq('user_id', req.user.id)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }
    logger.error('Session update error:', error);
    throw new AppError('Failed to update session', 500, 'SESSION_UPDATE_FAILED');
  }

  logger.info(`Session title updated by user: ${req.user.email}`);

  res.json({
    success: true,
    data: updatedSession
  });
}));

// @desc    Delete chat session
// @route   DELETE /api/chat/sessions/:sessionId
// @access  Private
router.delete('/sessions/:sessionId', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  // Soft delete by setting is_active to false
  const { data: deletedSession, error } = await supabaseAdmin
    .from('chat_sessions')
    .update({ is_active: false })
    .eq('id', sessionId)
    .eq('user_id', req.user.id)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }
    logger.error('Session deletion error:', error);
    throw new AppError('Failed to delete session', 500, 'SESSION_DELETE_FAILED');
  }

  // Log session deletion
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'chat_session_deleted',
      resource_type: 'chat_session',
      resource_id: sessionId,
      details: { deletion_method: 'user_initiated' },
      ip_address: req.ip
    });

  logger.info(`Session deleted by user: ${req.user.email}`);

  res.json({
    success: true,
    message: 'Chat session deleted successfully'
  });
}));

// @desc    Get chat statistics for user
// @route   GET /api/chat/stats
// @access  Private
router.get('/stats', authenticateToken, asyncHandler(async (req, res) => {
  // Get session count
  const { count: sessionCount } = await supabaseAdmin
    .from('chat_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.user.id)
    .eq('is_active', true);

  // Get message count
  const { count: messageCount } = await supabaseAdmin
    .from('chat_messages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.user.id);

  // Get most recent session
  const { data: recentSession } = await supabaseAdmin
    .from('chat_sessions')
    .select('created_at')
    .eq('user_id', req.user.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  res.json({
    success: true,
    data: {
      total_sessions: sessionCount || 0,
      total_messages: messageCount || 0,
      last_chat: recentSession?.created_at || null
    }
  });
}));

// @desc    Get a single message by ID (for polling)
// @route   GET /api/chat/messages/:messageId
// @access  Private
router.get('/messages/:messageId', authenticateToken, asyncHandler(async (req, res) => {
  const { messageId } = req.params;

  // Get message and verify ownership
  const { data: message, error } = await supabaseAdmin
    .from('chat_messages')
    .select('id, message, response, message_type, created_at, metadata')
    .eq('id', messageId)
    .eq('user_id', req.user.id)
    .single();

  if (error || !message) {
    throw new AppError('Message not found or access denied', 404, 'MESSAGE_NOT_FOUND');
  }

  res.json({
    success: true,
    data: {
      id: message.id,
      message: message.message,
      response: message.response,
      message_type: message.message_type,
      created_at: message.created_at,
      metadata: message.metadata
    }
  });
}));

// @desc    Get a single message by ID (for N8N polling - no auth required)
// @route   GET /api/chat/messages/:messageId/status
// @access  Public (for N8N)
router.get('/messages/:messageId/status', asyncHandler(async (req, res) => {
  const { messageId } = req.params;

  console.log(`🔍 Status endpoint called for message: ${messageId}`);

  // Get message without user verification (for N8N polling)
  const { data: message, error } = await supabaseAdmin
    .from('chat_messages')
    .select('id, message, response, message_type, created_at, metadata')
    .eq('id', messageId)
    .single();

  if (error || !message) {
    console.log(`❌ Message not found: ${messageId}`, error);
    throw new AppError('Message not found', 404, 'MESSAGE_NOT_FOUND');
  }

  console.log(`✅ Message found:`, {
    id: message.id,
    hasResponse: !!message.response,
    responseLength: message.response?.length || 0,
    responsePreview: message.response ? message.response.substring(0, 100) + '...' : 'No response',
    messageType: message.message_type,
    metadata: message.metadata
  });

  res.json({
    success: true,
    data: {
      id: message.id,
      message: message.message,
      response: message.response,
      message_type: message.message_type,
      created_at: message.created_at,
      metadata: message.metadata
    }
  });
}));

module.exports = router;