// ============================================================================
// WEBSOCKET UTILITY (Socket.IO)
// ============================================================================

import { io } from 'socket.io-client';

// Socket.IO connects to the current origin by default (same domain on Netlify,
// proxied to the backend by Vite during local development). Set VITE_WS_BASE_URL
// only when the WebSocket server lives on a different origin.
const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  undefined;

/**
 * Create and connect to WebSocket server
 * @param {Object} options - Connection options
 * @returns {Object} Socket instance
 */
export const createWebSocket = (options = {}) => {
  const {
    transports = ['websocket'],
    reconnection = true,
    reconnectionDelay = 1000,
    reconnectionAttempts = 5,
  } = options;

  const connectionOptions = {
    transports,
    reconnection,
    reconnectionDelay,
    reconnectionAttempts,
  };

  // io() without a URL connects to the current origin.
  const socket = WS_BASE_URL
    ? io(WS_BASE_URL, connectionOptions)
    : io(connectionOptions);

  return socket;
};

/**
 * Send text for processing via WebSocket
 * @param {Object} socket - Socket instance
 * @param {string} text - Text to process
 * @returns {Promise<Object>} Response data
 */
export const sendTextViaWebSocket = (socket, text) => {
  return new Promise((resolve, reject) => {
    if (!socket || !socket.connected) {
      reject(new Error('WebSocket not connected'));
      return;
    }

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      reject(new Error('Text input is required'));
      return;
    }

    // Set up response handler
    const responseHandler = (data) => {
      if (data.success) {
        socket.off('voice:response', responseHandler);
        socket.off('voice:error', errorHandler);
        resolve(data);
      }
    };

    // Set up error handler
    const errorHandler = (error) => {
      socket.off('voice:response', responseHandler);
      socket.off('voice:error', errorHandler);
      reject(new Error(error.message || 'Text processing failed'));
    };

    // Listen for response
    socket.on('voice:response', responseHandler);
    socket.on('voice:error', errorHandler);

    // Send text
    socket.emit('voice:text', { text: text.trim() });
  });
};

/**
 * Send audio for processing via WebSocket
 * @param {Object} socket - Socket instance
 * @param {string|File} audio - Base64 audio string or File object
 * @returns {Promise<Object>} Response data
 */
export const sendAudioViaWebSocket = async (socket, audio) => {
  return new Promise(async (resolve, reject) => {
    if (!socket || !socket.connected) {
      reject(new Error('WebSocket not connected'));
      return;
    }

    try {
      let audioBase64;

      // Convert File to base64 if needed
      if (audio instanceof File) {
        // Validate file before converting
        if (audio.size < 44) {
          reject(new Error('Audio file is too small or invalid. Please record again.'));
          return;
        }
        if (audio.size === 0) {
          reject(new Error('Audio file is empty. Please check your microphone and try again.'));
          return;
        }
        audioBase64 = await fileToBase64(audio);
      } else if (typeof audio === 'string') {
        // Backend accepts base64 with or without data URL prefix
        // If it has a prefix (data:audio/webm;base64,...), extract just the base64 part
        // If it's already plain base64, use it as is
        audioBase64 = audio.includes(',') ? audio.split(',')[1] : audio;

        // Validate base64 string is not empty
        if (!audioBase64 || audioBase64.trim().length === 0) {
          reject(new Error('Base64 audio string is empty. Please record again.'));
          return;
        }
      } else {
        reject(new Error('Invalid audio format. Expected File or base64 string.'));
        return;
      }

      // Final validation: ensure base64 string is not empty
      if (!audioBase64 || audioBase64.trim().length === 0) {
        reject(new Error('Audio encoding failed. Please try recording again.'));
        return;
      }

      // Set up response handler
      const responseHandler = (data) => {
        if (data.success) {
          socket.off('voice:response', responseHandler);
          socket.off('voice:error', errorHandler);
          resolve(data);
        }
      };

      // Set up error handler
      const errorHandler = (error) => {
        socket.off('voice:response', responseHandler);
        socket.off('voice:error', errorHandler);
        reject(new Error(error.message || 'Audio processing failed'));
      };

      // Listen for response
      socket.on('voice:response', responseHandler);
      socket.on('voice:error', errorHandler);

      // Send audio
      socket.emit('voice:audio', { audio: audioBase64 });
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Convert File to base64 string
 * @param {File} file - File to convert
 * @returns {Promise<string>} Base64 string (without data URL prefix)
 */
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    // Validate file
    if (!file || file.size === 0) {
      reject(new Error('File is empty or invalid'));
      return;
    }

    // Validate minimum size (44 bytes = WAV header minimum)
    if (file.size < 44) {
      reject(new Error('File is too small (minimum 44 bytes)'));
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      try {
        // Backend accepts base64 with or without data URL prefix
        // We'll send just the base64 string (backend handles both)
        const result = reader.result;
        if (result.includes(',')) {
          // Has data URL prefix, extract base64
          const base64 = result.split(',')[1];
          if (!base64 || base64.length === 0) {
            reject(new Error('Failed to extract base64 from data URL'));
            return;
          }
          resolve(base64);
        } else {
          // Already base64, use as is
          resolve(result);
        }
      } catch (error) {
        reject(new Error('Failed to process file: ' + error.message));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    reader.readAsDataURL(file);
  });
};

/**
 * Start streaming audio via WebSocket
 * @param {Object} socket - Socket instance
 * @param {Function} onTranscript - Callback for transcript updates
 * @param {Function} onComplete - Callback for complete response
 * @returns {Object} Streaming control object
 */
export const startStreaming = (socket, onTranscript, onComplete) => {
  if (!socket || !socket.connected) {
    throw new Error('WebSocket not connected');
  }

  // Set up event handlers
  socket.on('voice:stream:ready', () => {
    console.log('Ready to stream');
  });

  socket.on('voice:stream:transcript', (data) => {
    if (onTranscript && data.text) {
      onTranscript(data.text);
    }
  });

  socket.on('voice:stream:complete', (data) => {
    if (onComplete) {
      onComplete(data);
    }
  });

  // Start streaming
  socket.emit('voice:stream:start');

  // Return control object
  return {
    sendChunk: (base64Chunk) => {
      socket.emit('voice:stream:chunk', base64Chunk);
    },
    end: () => {
      socket.emit('voice:stream:end');
      // Clean up handlers
      socket.off('voice:stream:ready');
      socket.off('voice:stream:transcript');
      socket.off('voice:stream:complete');
    },
  };
};

export default {
  createWebSocket,
  sendTextViaWebSocket,
  sendAudioViaWebSocket,
  startStreaming,
};

