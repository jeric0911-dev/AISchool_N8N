const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/database');
const { logger } = require('../utils/logger');

// JWT Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        error: 'Access token required',
        code: 'TOKEN_REQUIRED'
      });
    }

    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
      if (err) {
        logger.warn('Invalid token attempt:', err.message);
        return res.status(403).json({
          error: 'Invalid or expired token',
          code: 'TOKEN_INVALID'
        });
      }

      // Fetch user from database to ensure they still exist and are active
      const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('id', decoded.userId)
        .eq('is_active', true)
        .single();

      if (error || !user) {
        logger.warn('Token for non-existent or inactive user:', decoded.userId);
        return res.status(403).json({
          error: 'User not found or inactive',
          code: 'USER_INACTIVE'
        });
      }

      req.user = user;
      next();
    });
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(500).json({
      error: 'Authentication failed',
      code: 'AUTH_ERROR'
    });
  }
};

// Role-based authorization middleware
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`Unauthorized access attempt by ${req.user.email} to role-restricted resource`);
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required_roles: allowedRoles,
        user_role: req.user.role
      });
    }

    next();
  };
};

// Data isolation middleware - ensures users can only access their own data
const ensureDataOwnership = (userIdField = 'user_id') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    // Admin can access all data
    if (req.user.role === 'administrator') {
      return next();
    }

    // Teachers can access their students' data
    if (req.user.role === 'teacher' && req.params.studentId) {
      // Additional logic to verify teacher-student relationship would go here
      return next();
    }

    // Parents can access their children's data
    if (req.user.role === 'parent' && req.params.studentId) {
      // Additional logic to verify parent-child relationship would go here
      return next();
    }

    // For all other cases, ensure the resource belongs to the user
    const resourceUserId = req.params[userIdField] || req.body[userIdField] || req.query[userIdField];

    if (resourceUserId && resourceUserId !== req.user.id) {
      logger.warn(`Data access violation attempt by ${req.user.email}`);
      return res.status(403).json({
        error: 'Access denied to requested resource',
        code: 'DATA_ACCESS_DENIED'
      });
    }

    next();
  };
};

// Admin-only middleware
const adminOnly = authorizeRoles('administrator');

// Teacher and admin middleware
const teacherOrAdmin = authorizeRoles('teacher', 'administrator');

// Student, parent, teacher, admin middleware
const authenticatedUser = authorizeRoles(
  'student',
  'parent',
  'teacher',
  'administrator',
  'staff',
  'potential_parent'
);

module.exports = {
  authenticateToken,
  authorizeRoles,
  ensureDataOwnership,
  adminOnly,
  teacherOrAdmin,
  authenticatedUser
};