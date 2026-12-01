const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication Middleware
 * Extracts and verifies JWT token from request headers
 * Attaches user to req.user for use in route handlers
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Get token from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token || token === 'null' || token === 'undefined') {
      console.warn('[AUTH] No token provided or token is string "null"/"undefined"');
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Allow mock tokens from the demo frontend: mock-<role>-token
      if (token.startsWith('mock-') && token.endsWith('-token')) {
        let role = token.replace('mock-', '').replace('-token', '');
        role = role.replace(/-/g, '_');
        const roleMap = { purchase_officer: 'purchasing_officer' };
        role = roleMap[role] || role;

        // Ensure both _id and id are present for compatibility
        req.user = {
          _id: '000000000000000000000000',
          id: '000000000000000000000000',
          role
        };
        return next();
      }

      // Verify JWT token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');

      // Get user from token (real auth)
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        console.warn(`[AUTH] User not found for ID: ${decoded.id}`);
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      next();
    } catch (err) {
      console.error(`[AUTH] Token verification failed: ${err.message}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
  } catch (error) {
    console.error('[AUTH] Middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * Role-based Authorization Middleware
 * Checks if user has one of the required roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Debug logging
    // console.log(`[Auth] Checking role: '${req.user.role}' against allowed: [${roles.join(', ')}]`);

    // Normalize user role and allowed roles for comparison
    const userRole = req.user.role ? req.user.role.toLowerCase() : '';
    const allowedRoles = roles.map(r => r.toLowerCase());

    if (!allowedRoles.includes(userRole)) {
      console.warn(`[Auth] Access denied. User role: '${req.user.role}' (normalized: '${userRole}'). Allowed: [${allowedRoles.join(', ')}]`);
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`
      });
    }

    next();
  };
};

/**
 * Optional authentication middleware
 * Attempts to authenticate user if Authorization header is present
 * but does not block the request when token is missing or invalid.
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next();
    }

    // Support mock tokens from demo frontend
    if (token.startsWith('mock-') && token.endsWith('-token')) {
      let role = token.replace('mock-', '').replace('-token', '');
      role = role.replace(/-/g, '_');
      const roleMap = { purchase_officer: 'purchasing_officer' };
      role = roleMap[role] || role;
      req.user = { _id: '000000000000000000000000', role };
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
    const user = await User.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
    }
    return next();
  } catch (error) {
    console.warn('[AUTH] optionalAuth failed to decode token:', error.message);
    return next();
  }
};

module.exports = { protect, authorize, optionalAuth };





