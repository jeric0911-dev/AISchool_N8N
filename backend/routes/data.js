const express = require('express');
const multer = require('multer');
const { supabaseAdmin } = require('../config/database');
const { uploadFileToUserFolder, listUserFiles, downloadFile } = require('../config/google');
const { authenticateToken, ensureDataOwnership } = require('../middleware/auth');
const { validateFileUpload } = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');
const axios = require('axios');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow specific file types
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv',
      'text/plain'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Invalid file type. Only PDF, DOCX, XLSX, CSV, and TXT files are allowed.', 400, 'INVALID_FILE_TYPE'));
    }
  }
});

// @desc    Upload file to user's Google Drive folder
// @route   POST /api/data/upload
// @access  Private
router.post('/upload', authenticateToken, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded', 400, 'NO_FILE');
  }

  const { description } = req.body;
  const userId = req.user.id;

  // Get user's Google Drive folder ID
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select('google_drive_folder_id')
    .eq('id', userId)
    .single();

  if (userError || !user || !user.google_drive_folder_id) {
    throw new AppError('User Google Drive folder not found', 404, 'DRIVE_FOLDER_NOT_FOUND');
  }

  try {
    // Upload file to Google Drive
    const driveFile = await uploadFileToUserFolder(
      user.google_drive_folder_id,
      req.file.originalname,
      req.file.buffer,
      req.file.mimetype
    );

    // Determine file type based on mime type
    const fileTypeMap = {
      'application/pdf': 'pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
      'text/csv': 'csv',
      'text/plain': 'txt'
    };

    const fileType = fileTypeMap[req.file.mimetype] || 'other';

    // Save file record to database
    const { data: savedFile, error: saveError } = await supabaseAdmin
      .from('user_files')
      .insert({
        user_id: userId,
        google_drive_file_id: driveFile.id,
        file_name: req.file.originalname,
        file_type: fileType,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
        description: description || null,
        is_processed: false
      })
      .select()
      .single();

    if (saveError) {
      logger.error('File record save error:', saveError);
      throw new AppError('Failed to save file record', 500, 'FILE_RECORD_SAVE_FAILED');
    }

    // Trigger N8N workflow for data processing
    try {
      await axios.post(process.env.N8N_WEBHOOK_URL, {
        action: 'process_file',
        user_id: userId,
        file_id: savedFile.id,
        google_drive_file_id: driveFile.id,
        file_name: req.file.originalname,
        file_type: fileType,
        mime_type: req.file.mimetype
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.N8N_API_KEY}`
        },
        timeout: 5000
      });

      logger.info(`N8N workflow triggered for file: ${req.file.originalname}`);
    } catch (n8nError) {
      logger.warn('Failed to trigger N8N workflow:', n8nError.message);
      // Don't fail the upload if N8N is unavailable
    }

    // Log file upload
    await supabaseAdmin
      .from('system_logs')
      .insert({
        user_id: userId,
        action: 'file_uploaded',
        resource_type: 'file',
        resource_id: savedFile.id,
        details: {
          file_name: req.file.originalname,
          file_size: req.file.size,
          file_type: fileType,
          google_drive_file_id: driveFile.id
        },
        ip_address: req.ip
      });

    logger.info(`File uploaded successfully by user: ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        id: savedFile.id,
        file_name: savedFile.file_name,
        file_type: savedFile.file_type,
        file_size: savedFile.file_size,
        google_drive_file_id: driveFile.id,
        uploaded_at: savedFile.created_at,
        is_processed: false
      }
    });

  } catch (driveError) {
    logger.error('Google Drive upload error:', driveError);
    throw new AppError('Failed to upload file to Google Drive', 500, 'DRIVE_UPLOAD_FAILED');
  }
}));

// @desc    Get user's files
// @route   GET /api/data/files
// @access  Private
router.get('/files', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, processed, file_type } = req.query;
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('user_files')
    .select('*', { count: 'exact' })
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  // Apply filters
  if (processed !== undefined) {
    query = query.eq('is_processed', processed === 'true');
  }

  if (file_type) {
    query = query.eq('file_type', file_type);
  }

  const { data: files, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    logger.error('Files fetch error:', error);
    throw new AppError('Failed to fetch files', 500, 'FILES_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      files: files || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Get file details
// @route   GET /api/data/files/:fileId
// @access  Private
router.get('/files/:fileId', authenticateToken, ensureDataOwnership('user_id'), asyncHandler(async (req, res) => {
  const { fileId } = req.params;

  const { data: file, error } = await supabaseAdmin
    .from('user_files')
    .select(`
            *, 
            training_data(count)
        `)
    .eq('id', fileId)
    .eq('user_id', req.user.id)
    .single();

  if (error || !file) {
    throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
  }

  res.json({
    success: true,
    data: file
  });
}));

// @desc    Delete file
// @route   DELETE /api/data/files/:fileId
// @access  Private
router.delete('/files/:fileId', authenticateToken, ensureDataOwnership('user_id'), asyncHandler(async (req, res) => {
  const { fileId } = req.params;

  // Get file details
  const { data: file, error: fileError } = await supabaseAdmin
    .from('user_files')
    .select('*')
    .eq('id', fileId)
    .eq('user_id', req.user.id)
    .single();

  if (fileError || !file) {
    throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
  }

  try {
    // Delete file from Google Drive
    await drive.files.delete({
      fileId: file.google_drive_file_id
    });

    // Delete related training data
    await supabaseAdmin
      .from('training_data')
      .delete()
      .eq('source_file_id', fileId);

    // Delete file record
    await supabaseAdmin
      .from('user_files')
      .delete()
      .eq('id', fileId);

    // Log file deletion
    await supabaseAdmin
      .from('system_logs')
      .insert({
        user_id: req.user.id,
        action: 'file_deleted',
        resource_type: 'file',
        resource_id: fileId,
        details: {
          file_name: file.file_name,
          google_drive_file_id: file.google_drive_file_id
        },
        ip_address: req.ip
      });

    logger.info(`File deleted by user: ${req.user.email}`);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (deleteError) {
    logger.error('File deletion error:', deleteError);
    throw new AppError('Failed to delete file', 500, 'FILE_DELETE_FAILED');
  }
}));

// @desc    Get user's training data
// @route   GET /api/data/training
// @access  Private
router.get('/training', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, source_file_id } = req.query;
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('training_data')
    .select(`
            id, chunk_text, chunk_index, metadata, training_status, 
            processed_at, created_at,
            user_files(file_name, file_type)
        `, { count: 'exact' })
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  // Apply filters
  if (status) {
    query = query.eq('training_status', status);
  }

  if (source_file_id) {
    query = query.eq('source_file_id', source_file_id);
  }

  const { data: trainingData, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    logger.error('Training data fetch error:', error);
    throw new AppError('Failed to fetch training data', 500, 'TRAINING_DATA_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      training_data: trainingData || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Get data processing statistics
// @route   GET /api/data/stats
// @access  Private
router.get('/stats', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get file statistics
  const { data: fileStats } = await supabaseAdmin
    .from('user_files')
    .select('file_type, is_processed, file_size')
    .eq('user_id', userId);

  // Get training data statistics
  const { data: trainingStats } = await supabaseAdmin
    .from('training_data')
    .select('training_status')
    .eq('user_id', userId);

  // Calculate statistics
  const totalFiles = fileStats?.length || 0;
  const processedFiles = fileStats?.filter(f => f.is_processed).length || 0;
  const totalSize = fileStats?.reduce((sum, f) => sum + (f.file_size || 0), 0) || 0;

  const fileTypeBreakdown = fileStats?.reduce((acc, f) => {
    acc[f.file_type] = (acc[f.file_type] || 0) + 1;
    return acc;
  }, {}) || {};

  const trainingDataTotal = trainingStats?.length || 0;
  const trainingCompleted = trainingStats?.filter(t => t.training_status === 'completed').length || 0;
  const trainingPending = trainingStats?.filter(t => t.training_status === 'pending').length || 0;
  const trainingProcessing = trainingStats?.filter(t => t.training_status === 'processing').length || 0;

  res.json({
    success: true,
    data: {
      files: {
        total: totalFiles,
        processed: processedFiles,
        unprocessed: totalFiles - processedFiles,
        total_size_bytes: totalSize,
        types: fileTypeBreakdown
      },
      training_data: {
        total_chunks: trainingDataTotal,
        completed: trainingCompleted,
        pending: trainingPending,
        processing: trainingProcessing
      }
    }
  });
}));

// @desc    Trigger data synchronization
// @route   POST /api/data/sync
// @access  Private
router.post('/sync', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  try {
    // Trigger N8N workflow for data synchronization
    const response = await axios.post(process.env.N8N_WEBHOOK_URL, {
      action: 'sync_user_data',
      user_id: userId,
      sync_type: 'manual',
      requested_by: req.user.email
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.N8N_API_KEY}`
      },
      timeout: 10000
    });

    // Log sync request
    await supabaseAdmin
      .from('system_logs')
      .insert({
        user_id: userId,
        action: 'data_sync_requested',
        resource_type: 'data_sync',
        details: {
          sync_type: 'manual',
          workflow_response: response.data
        },
        ip_address: req.ip
      });

    logger.info(`Data sync triggered by user: ${req.user.email}`);

    res.json({
      success: true,
      message: 'Data synchronization started',
      workflow_id: response.data?.workflow_id || null
    });

  } catch (syncError) {
    logger.error('Data sync error:', syncError);
    throw new AppError('Failed to trigger data synchronization', 500, 'SYNC_FAILED');
  }
}));

// @desc    Webhook endpoint for N8N to update processing status
// @route   POST /api/data/webhook/processing-complete
// @access  Public (with API key validation)
router.post('/webhook/processing-complete', asyncHandler(async (req, res) => {
  const { api_key, user_id, file_id, training_data, status, error_message } = req.body;

  // Validate API key
  if (api_key !== process.env.N8N_API_KEY) {
    throw new AppError('Invalid API key', 401, 'INVALID_API_KEY');
  }

  if (!user_id || !file_id || !status) {
    throw new AppError('Missing required fields', 400, 'MISSING_FIELDS');
  }

  try {
    // Update file processing status
    await supabaseAdmin
      .from('user_files')
      .update({
        is_processed: status === 'completed',
        processed_at: status === 'completed' ? new Date().toISOString() : null
      })
      .eq('id', file_id)
      .eq('user_id', user_id);

    // Insert training data if provided
    if (training_data && Array.isArray(training_data)) {
      const trainingRecords = training_data.map(chunk => ({
        user_id: user_id,
        source_file_id: file_id,
        chunk_text: chunk.text,
        chunk_index: chunk.index,
        metadata: chunk.metadata || {},
        training_status: status === 'completed' ? 'completed' : 'failed'
      }));

      await supabaseAdmin
        .from('training_data')
        .insert(trainingRecords);
    }

    // Log processing completion
    await supabaseAdmin
      .from('workflow_executions')
      .insert({
        user_id: user_id,
        workflow_name: 'file_processing',
        status: status,
        input_data: { file_id: file_id },
        output_data: { chunks_created: training_data?.length || 0 },
        error_message: error_message || null,
        completed_at: new Date().toISOString()
      });

    logger.info(`File processing ${status} for user ${user_id}, file ${file_id}`);

    res.json({
      success: true,
      message: 'Processing status updated'
    });

  } catch (updateError) {
    logger.error('Processing status update error:', updateError);
    throw new AppError('Failed to update processing status', 500, 'STATUS_UPDATE_FAILED');
  }
}));

module.exports = router;