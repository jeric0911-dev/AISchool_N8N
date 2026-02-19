const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/database');
const { createUserFolder } = require('../config/google');
const { authenticateToken } = require('../middleware/auth');
const { validateLogin, validateUserRegistration, validatePasswordChange } = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const router = express.Router();

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', validateLogin, asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  // Find user by username, email, or tc_id_no
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .or(`username.eq.${username},email.eq.${username},tc_id_no.eq.${username}`)
    .eq('is_active', true)
    .single();

  if (error || !user) {
    logger.warn(`Failed login attempt for username: ${username}`);
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Check password
  const isPasswordValid = await bcrypt.compare(password, user.user_password);
  if (!isPasswordValid) {
    logger.warn(`Invalid password attempt for user: ${user.email}`);
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Update last login
  await supabaseAdmin
    .from('users')
    .update({ last_login: new Date().toISOString() })
    .eq('id', user.id);

  // Generate JWT token
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.profile
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  // Log successful login
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: user.id,
      action: 'user_login',
      resource_type: 'authentication',
      details: {
        login_method: 'username_password',
        success: true,
        user_agent: req.get('User-Agent')
      },
      ip_address: req.ip
    });

  logger.info(`Successful login for user: ${user.email}`);

  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      first_name: user.name,
      last_name: user.surname,
      role: user.profile,
      profile_image_url: user.profile_image_url,
      google_drive_folder_id: user.g_drive_link
    }
  });
}));

// @desc    Register new user (Admin only)
// @route   POST /api/auth/register
// @access  Private/Admin
router.post('/register', validateUserRegistration, asyncHandler(async (req, res) => {
  const {
    email,
    username,
    password,
    first_name,
    last_name,
    role,
    phone
  } = req.body;

  // Check if user already exists
  const { data: existingUser } = await supabaseAdmin
    .from('users')
    .select('id')
    .or(`email.eq.${email},username.eq.${username}`)
    .single();

  if (existingUser) {
    throw new AppError('User already exists with this email or username', 400, 'USER_EXISTS');
  }

  // Hash password
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const password_hash = await bcrypt.hash(password, saltRounds);

  // Create user
  const { data: newUser, error } = await supabaseAdmin
    .from('users')
    .insert({
      email,
      username,
      password_hash,
      first_name,
      last_name,
      role,
      phone,
      is_active: true,
      is_verified: false
    })
    .select()
    .single();

  if (error) {
    logger.error('User registration error:', error);
    throw new AppError('Failed to create user', 500, 'USER_CREATION_FAILED');
  }

  // Create Google Drive folder for user
  try {
    const folder = await createUserFolder(email, role);

    // Update user with Google Drive folder ID
    await supabaseAdmin
      .from('users')
      .update({ google_drive_folder_id: folder.id })
      .eq('id', newUser.id);

    logger.info(`Created Google Drive folder for user: ${email}`);
  } catch (driveError) {
    logger.error('Failed to create Google Drive folder:', driveError);
    // Don't fail registration if Drive folder creation fails
  }

  // Log user creation
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: newUser.id,
      action: 'user_created',
      resource_type: 'user',
      details: {
        role: role,
        created_by: req.user?.id || 'system',
        registration_method: 'admin_created'
      },
      ip_address: req.ip
    });

  logger.info(`User registered successfully: ${email}`);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    user: {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      role: newUser.role
    }
  });
}));

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
router.get('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select(`
            id, email, username, first_name, last_name, role, phone, bio,
            profile_image_url, google_drive_folder_id, is_verified, created_at,
            last_login
        `)
    .eq('id', req.user.id)
    .single();

  if (error || !user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  res.json({
    success: true,
    user
  });
}));

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const allowedFields = ['first_name', 'last_name', 'phone', 'bio'];
  const updates = {};

  // Only allow updating specific fields
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields to update', 400, 'NO_UPDATES');
  }

  // Update user profile
  const { data: updatedUser, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) {
    logger.error('Profile update error:', error);
    throw new AppError('Failed to update profile', 500, 'UPDATE_FAILED');
  }

  // Log profile update
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'profile_updated',
      resource_type: 'user',
      details: { updated_fields: Object.keys(updates) },
      ip_address: req.ip
    });

  logger.info(`Profile updated for user: ${req.user.email}`);

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: updatedUser
  });
}));

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', authenticateToken, validatePasswordChange, asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  // Get current user with password hash
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('password_hash')
    .eq('id', req.user.id)
    .single();

  if (error || !user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Verify current password
  const isCurrentPasswordValid = await bcrypt.compare(current_password, user.password_hash);
  if (!isCurrentPasswordValid) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
  }

  // Hash new password
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const new_password_hash = await bcrypt.hash(new_password, saltRounds);

  // Update password
  const { error: updateError } = await supabaseAdmin
    .from('users')
    .update({ password_hash: new_password_hash })
    .eq('id', req.user.id);

  if (updateError) {
    logger.error('Password change error:', updateError);
    throw new AppError('Failed to change password', 500, 'PASSWORD_CHANGE_FAILED');
  }

  // Log password change
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'password_changed',
      resource_type: 'authentication',
      details: { change_method: 'user_initiated' },
      ip_address: req.ip
    });

  logger.info(`Password changed for user: ${req.user.email}`);

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
}));

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', authenticateToken, asyncHandler(async (req, res) => {
  // Log logout
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'user_logout',
      resource_type: 'authentication',
      details: { logout_method: 'user_initiated' },
      ip_address: req.ip
    });

  logger.info(`User logged out: ${req.user.email}`);

  res.json({
    success: true,
    message: 'Logged out successfully'
  });
}));

// @desc    Verify token
// @route   GET /api/auth/verify
// @access  Private
router.get('/verify', authenticateToken, (req, res) => {
  res.json({
    success: true,
    valid: true,
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    }
  });
});

module.exports = router;