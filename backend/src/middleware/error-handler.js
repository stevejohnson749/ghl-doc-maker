/**
 * Global Error Handler Middleware
 */
const logger = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  // Log full error
  logger.error(`${err.message}`, { stack: err.stack, path: req.path });

  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: 'File is too large. Maximum allowed size is 100MB.',
    });
  }

  // Multer unexpected file field
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      error: 'Unexpected file field.',
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Default 500
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  });
}

module.exports = errorHandler;
