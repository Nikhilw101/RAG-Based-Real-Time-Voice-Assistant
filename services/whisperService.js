/**
 * whisperService.js
 *
 * Compatibility wrapper for the old local Whisper service.
 *
 * The application now uses Groq's hosted Whisper API
 * (services/groqWhisperService.js), which is faster and does not require
 * downloading an ONNX model. This wrapper keeps the old `transcribe`
 * interface working for any script that still imports this module.
 */

const groqWhisperService = require('./groqWhisperService');
const logger = require('../utils/logger');

class WhisperService {
  /**
   * Transcribe an audio buffer using Groq Whisper.
   * @param {Buffer} audioBuffer
   * @param {Object} options
   * @returns {Promise<string>} transcribed text
   */
  async transcribe(audioBuffer, options = {}) {
    logger.warn(
      'whisperService is deprecated; forwarding to Groq Whisper API instead of a local model'
    );

    const result = await groqWhisperService.transcribe(audioBuffer, options);
    return result.text;
  }

  /**
   * Information about the active transcription provider.
   */
  getModelInfo() {
    return {
      provider: 'groq',
      model: process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3'
    };
  }
}

module.exports = new WhisperService();
