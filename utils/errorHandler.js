/**
 * utils/errorHandler.js
 * 
 * Purpose: Standardized error handling for API responses.
 * 
 * Functionality:
 * - Catches exceptions from all routes and controllers
 * - Sends consistent JSON error format for client
 * - Logs errors for debugging
 * - Returns appropriate HTTP status codes (4xx/5xx)
 * - Keeps controllers clean by centralizing error handling
 * 
 * Why Needed: Provides consistent error responses across all endpoints.
 * Makes it easier to debug issues and handle errors gracefully.
 * 
 * Flow:
 * 1. Catch errors from Express middleware/controllers
 * 2. Log error details for debugging
 * 3. Determine appropriate HTTP status code
 * 4. Return formatted JSON error response
 * 5. Handle different error types (validation, API, database, etc.)
 */

const logger = require('./logger');

const errorHandler = (err, req, res, next) => {
  // Log error with details
  logger.error(`Error: ${err.message}`);
  if (err.stack && process.env.NODE_ENV === 'development') {
    logger.error(`Stack: ${err.stack}`);
  }

  // Handle multer errors (file upload errors)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 10MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Only one file allowed'
      });
    }
    return res.status(400).json({
      success: false,
      error: `File upload error: ${err.message}`
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  // Handle Gemini API errors
  if (err.message && err.message.includes('Gemini')) {
    return res.status(502).json({
      success: false,
      error: 'Gemini API error',
      details: err.message
    });
  }
  
  // Handle Whisper errors
  if (err.message && err.message.includes('Whisper')) {
    return res.status(500).json({
      success: false,
      error: 'Whisper transcription error',
      details: err.message
    });
  }
  
  // Handle ElevenLabs errors
  if (err.message && err.message.includes('ElevenLabs')) {
    return res.status(502).json({
      success: false,
      error: 'ElevenLabs TTS error',
      details: err.message
    });
  }

  // Handle generic errors
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;

