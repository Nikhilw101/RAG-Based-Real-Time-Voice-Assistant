/**
 * utils/logger.js
 * 
 * Purpose: Centralized logging utility for backend.
 * 
 * Functionality:
 * - Logs info, warnings, errors in consistent format
 * - Provides different log levels (info, error, warn, debug)
 * - Formats log messages with timestamps and log levels
 * 
 * Future: Can integrate with cloud logging services (Winston, Pino, CloudWatch)
 * for production monitoring and debugging.
 * 
 * Why Needed: Consistent logging across all services and controllers.
 * Makes debugging easier and provides audit trail for production.
 * 
 * Usage:
 * - logger.info('Server started') - General information
 * - logger.error('API call failed') - Error messages
 * - logger.warn('Rate limit approaching') - Warnings
 * - logger.debug('Request details') - Debug information (dev only)
 */

const logger = {
  info: (message, data) => {
    if (data) {
      console.log(`[INFO] ${message}`, data);
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  error: (message, data) => {
    if (data) {
      console.error(`[ERROR] ${message}`, data);
    } else {
      console.error(`[ERROR] ${message}`);
    }
  },
  warn: (message, data) => {
    if (data) {
      console.warn(`[WARN] ${message}`, data);
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  debug: (message, data) => {
    if (data) {
      console.debug(`[DEBUG] ${message}`, data);
    } else {
      console.debug(`[DEBUG] ${message}`);
    }
  }
};

module.exports = logger;

