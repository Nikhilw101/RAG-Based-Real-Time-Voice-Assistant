/**
 * Voice WebSocket Handler
 * Handles real-time voice streaming via WebSocket
 */

const voicePipelineService = require('../services/voicePipelineService');
const groqWhisperService = require('../services/groqWhisperService');
const logger = require('../utils/logger');

/**
 * Setup voice WebSocket handlers
 * @param {Server} io - Socket.IO server instance
 */
function setupVoiceSocket(io) {
  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id}`);

    // Handle audio stream
    socket.on('voice:audio', async (data) => {
      try {
        let audioBuffer;

        if (data.audio) {
          // Handle base64 encoded audio
          let base64Data = data.audio;

          // Remove data URL prefix if present (e.g., "data:audio/webm;base64,...")
          if (base64Data.includes(',')) {
            base64Data = base64Data.split(',')[1];
          }

          try {
            audioBuffer = Buffer.from(base64Data, 'base64');
          } catch (error) {
            socket.emit('voice:error', {
              message: `Failed to decode base64 audio: ${error.message}`
            });
            return;
          }

          // Validate buffer
          if (!audioBuffer || audioBuffer.length < 44) {
            socket.emit('voice:error', {
              message: 'Audio buffer is too small or invalid. Minimum size: 44 bytes.'
            });
            return;
          }
        } else if (data.buffer) {
          // Handle raw buffer (array)
          if (Array.isArray(data.buffer)) {
            audioBuffer = Buffer.from(data.buffer);
          } else if (Buffer.isBuffer(data.buffer)) {
            audioBuffer = data.buffer;
          } else {
            socket.emit('voice:error', { message: 'Invalid buffer format' });
            return;
          }

          // Validate buffer
          if (!audioBuffer || audioBuffer.length < 44) {
            socket.emit('voice:error', {
              message: 'Audio buffer is too small or invalid. Minimum size: 44 bytes.'
            });
            return;
          }
        } else {
          socket.emit('voice:error', { message: 'Invalid audio data format. Provide "audio" (base64) or "buffer" (array).' });
          return;
        }

        // Process through pipeline
        const result = await voicePipelineService.processVoicePipeline(audioBuffer);

        // Send response back
        socket.emit('voice:response', {
          success: true,
          transcribedText: result.transcribedText,
          response: result.geminiResponse,
          audio: result.audio ? result.audio.toString('base64') : null,
          audioFormat: result.audioFormat,
          ttsError: result.ttsError || null
        });
      } catch (error) {
        logger.error(`WebSocket voice processing error: ${error.message}`);
        socket.emit('voice:error', {
          success: false,
          message: error.message || 'Voice processing failed'
        });
      }
    });

    // Handle text input (skip Whisper)
    socket.on('voice:text', async (data) => {
      try {
        const { text } = data;

        if (!text || typeof text !== 'string' || text.trim().length === 0) {
          socket.emit('voice:error', { message: 'Text input is required' });
          return;
        }

        // Process through pipeline
        const result = await voicePipelineService.processTextPipeline(text.trim());

        // Send response back
        socket.emit('voice:response', {
          success: true,
          response: result.geminiResponse,
          audio: result.audio ? result.audio.toString('base64') : null,
          audioFormat: result.audioFormat,
          ttsError: result.ttsError || null
        });
      } catch (error) {
        logger.error(`WebSocket text processing error: ${error.message}`);
        socket.emit('voice:error', {
          success: false,
          message: error.message || 'Text processing failed'
        });
      }
    });

    // Handle real-time streaming (chunked processing)
    let audioChunks = [];
    socket.on('voice:stream:start', () => {
      audioChunks = [];
      socket.emit('voice:stream:ready');
    });

    socket.on('voice:stream:chunk', async (chunk) => {
      try {
        audioChunks.push(Buffer.from(chunk, 'base64'));

        // Process when we have enough chunks (or implement buffering logic)
        if (audioChunks.length >= 5) {
          const audioBuffer = Buffer.concat(audioChunks);
          audioChunks = [];

          // Quick transcription
          const transcription = await groqWhisperService.transcribe(audioBuffer, {
            language: 'auto'
          });

          const transcribedText = transcription.text || '';
          if (transcribedText.trim().length > 0) {
            socket.emit('voice:stream:transcript', { text: transcribedText });
          }
        }
      } catch (error) {
        logger.error(`WebSocket stream chunk error: ${error.message}`);
      }
    });

    socket.on('voice:stream:end', async () => {
      try {
        if (audioChunks.length > 0) {
          const audioBuffer = Buffer.concat(audioChunks);
          const result = await voicePipelineService.processVoicePipeline(audioBuffer);

          socket.emit('voice:stream:complete', {
            success: true,
            transcribedText: result.transcribedText,
            response: result.geminiResponse,
            audio: result.audio ? result.audio.toString('base64') : null,
            audioFormat: result.audioFormat,
            ttsError: result.ttsError || null
          });
        }
        audioChunks = [];
      } catch (error) {
        logger.error(`WebSocket stream end error: ${error.message}`);
        socket.emit('voice:error', {
          success: false,
          message: error.message || 'Stream processing failed'
        });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
      audioChunks = [];
    });
  });

  logger.info('Voice WebSocket handlers configured');
}

module.exports = { setupVoiceSocket };

