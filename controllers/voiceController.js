/**
 * Voice Controller
 * Handles HTTP endpoints for voice pipeline
 */

const voicePipelineService = require('../services/voicePipelineService');
const mongodbConnection = require('../utils/mongodbConnection');
const faissService = require('../services/faissService');
const logger = require('../utils/logger');

class VoiceController {
  /**
   * POST /api/voice/process
   * Process audio input through complete pipeline
   */
  async processVoice(req, res) {
    try {
      if (!req.file && !req.body.audio) {
        return res.status(400).json({
          success: false,
          error: 'Audio file or audio data is required'
        });
      }

      let audioBuffer;
      let detectedMimeType = null;

      if (req.file) {
        audioBuffer = req.file.buffer;
        detectedMimeType = req.file.mimetype;

        // Log file details for debugging
        logger.info(`[VoiceController] Received binary file (FormData):`, {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          bufferLength: req.file.buffer?.length,
          isBinary: Buffer.isBuffer(req.file.buffer),
          firstBytes: req.file.buffer ? Array.from(req.file.buffer.slice(0, 12)).map(b => `0x${b.toString(16).padStart(2, '0')}`).join(' ') : 'N/A',
          header: req.file.buffer ? req.file.buffer.slice(0, 12).toString('ascii') : 'N/A'
        });
      } else if (req.body.audio) {
        // ⚠️ FALLBACK: Base64 encoded audio (less reliable, can cause corruption)
        // Frontend should use FormData for best results
        logger.warn(`[VoiceController] Received Base64 audio - recommend using FormData for better reliability`);

        try {
          // Remove data URL prefix if present
          let base64Data = req.body.audio;
          if (base64Data.includes(',')) {
            const parts = base64Data.split(',');
            detectedMimeType = parts[0].match(/data:([^;]+)/)?.[1] || null;
            base64Data = parts[1];
          }

          audioBuffer = Buffer.from(base64Data, 'base64');

          // Validate buffer
          if (!audioBuffer || audioBuffer.length === 0) {
            return res.status(400).json({
              success: false,
              error: 'Invalid base64 audio data'
            });
          }
        } catch (error) {
          return res.status(400).json({
            success: false,
            error: `Failed to decode base64 audio: ${error.message}`
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          error: 'Audio file is required. Send as FormData with "audio" field (binary blob, not Base64)'
        });
      }

      // Validate audio buffer size
      if (audioBuffer.length < 44) {
        return res.status(400).json({
          success: false,
          error: 'Audio file is too small or corrupted'
        });
      }

      // Validate audio buffer has non-zero data
      const hasNonZeroData = audioBuffer.some(byte => byte !== 0);
      if (!hasNonZeroData) {
        logger.error(`[VoiceController] Audio buffer contains only zeros (silence/corrupted)`);
        return res.status(400).json({
          success: false,
          error: 'Audio file appears to be empty or corrupted. Please try recording again.'
        });
      }

      // Calculate basic statistics
      let sum = 0;
      let nonZeroCount = 0;
      const sampleSize = Math.min(1000, audioBuffer.length);
      for (let i = 0; i < sampleSize; i++) {
        const byte = audioBuffer[i];
        sum += byte;
        if (byte !== 0) nonZeroCount++;
      }
      const avgByte = sum / sampleSize;

      // Log before processing
      logger.info(`[VoiceController] Processing audio buffer:`, {
        size: audioBuffer.length,
        sizeKB: (audioBuffer.length / 1024).toFixed(2) + ' KB',
        detectedMimeType: detectedMimeType,
        firstBytes: Array.from(audioBuffer.slice(0, 12)).map(b => `0x${b.toString(16).padStart(2, '0')}`).join(' '),
        header: audioBuffer.slice(0, 12).toString('ascii'),
        hasNonZeroData: hasNonZeroData,
        sampleAvgByte: avgByte.toFixed(2),
        sampleNonZeroPercent: `${((nonZeroCount / sampleSize) * 100).toFixed(2)}%`,
        estimatedDuration: detectedMimeType?.includes('wav') ? `~${((audioBuffer.length - 44) / (16000 * 2)).toFixed(2)}s (WAV estimate)` : 'unknown'
      });

      logger.info('🚀 [VoiceController] Starting complete voice pipeline...');
      const pipelineStart = Date.now();

      const result = await voicePipelineService.processVoicePipeline(audioBuffer, {
        mimetype: detectedMimeType
      });

      const totalTime = Date.now() - pipelineStart;

      logger.info('✅ [VoiceController] Pipeline completed successfully', {
        totalTime: `${totalTime}ms`,
        language: result.language || 'en',
        transcriptLength: result.transcribedText?.length || 0,
        responseLength: result.geminiResponse?.length || 0,
        audioSize: result.audio ? `${(result.audio.length / 1024).toFixed(2)} KB` : 'none (text only)',
        ttsError: result.ttsError || null,
        audioSource: 'ElevenLabs API (Free Tier)',
        pipeline: result.pipeline || {},
        flow: 'Groq Whisper (STT) → Gemini RAG (Search + Response) → ElevenLabs (TTS)'
      });

      res.json({
        success: true,
        data: {
          transcribedText: result.transcribedText,
          response: result.geminiResponse,
          audio: result.audio ? result.audio.toString('base64') : null,
          audioFormat: result.audioFormat || 'audio/mpeg',
          ttsError: result.ttsError || null,
          language: result.language || 'en',
          pipeline: {
            whisper: result.pipeline?.whisper || '✅ Complete',
            gemini: result.pipeline?.gemini || '✅ Complete',
            elevenlabs: result.pipeline?.elevenlabs || '✅ Complete',
            audioSource: 'ElevenLabs API (Free Tier)'
          }
        }
      });
    } catch (error) {
      // Enhanced error logging
      logger.error(`[VoiceController] Voice processing error:`, {
        message: error.message,
        stack: error.stack,
        errorDetails: error.toString()
      });

      res.status(500).json({
        success: false,
        error: error.message || 'Voice processing failed',
        // Include detailed error in development
        ...(process.env.NODE_ENV !== 'production' && {
          details: error.toString(),
          stack: error.stack
        })
      });
    }
  }

  /**
   * POST /api/voice/text
   * Process text input through pipeline (skip Whisper)
   */
  async processText(req, res) {
    try {
      const { text } = req.body;

      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Text input is required'
        });
      }

      const result = await voicePipelineService.processTextPipeline(text.trim());

      res.json({
        success: true,
        data: {
          response: result.geminiResponse,
          audio: result.audio ? result.audio.toString('base64') : null,
          audioFormat: result.audioFormat || 'audio/mpeg',
          ttsError: result.ttsError || null
        }
      });
    } catch (error) {
      logger.error(`Text processing error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: error.message || 'Text processing failed'
      });
    }
  }

  /**
   * GET /api/voice/health
   * Health check endpoint
   */
  async health(req, res) {
    const vectorStats = faissService.getStats();
    const mongoConnected = mongodbConnection.isConnected();
    const healthy = mongoConnected && vectorStats.isInitialized;

    res.json({
      success: true,
      status: healthy ? 'healthy' : 'degraded',
      services: {
        whisper: 'groq-configured',
        llm: 'groq-configured',
        elevenlabs: 'configured',
        mongodb: mongoConnected ? 'connected' : 'disconnected',
        vectorStore: vectorStats.isInitialized
          ? `ready (${vectorStats.totalVectors} vectors, ${vectorStats.source})`
          : 'not initialized'
      },
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new VoiceController();

