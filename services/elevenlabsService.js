/**
 * ElevenLabs Service - OPTIMIZED FOR SPEED
 * Handles text-to-speech conversion using ElevenLabs API (Free Tier)
 * 
 * OPTIMIZATIONS:
 * - Reduced timeout
 * - Optimized voice settings
 * - Faster error handling
 */

const axios = require('axios');
const logger = require('../utils/logger');
const { sanitizeForSpeech } = require('../utils/speechText');

const isProduction = process.env.NODE_ENV === 'production';

class ElevenLabsService {
  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY;
    if (!this.apiKey) {
      throw new Error('ELEVENLABS_API_KEY is not set in environment variables');
    }

    // Indian voices (Free Tier) - Emotional voices for Marathi, Hindi, English
    // Using most emotional Indian voices available in free tier
    this.modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_turbo_v2';
    this.baseURL = 'https://api.elevenlabs.io/v1';

    // Language-specific voice mapping (Free Tier - Most Emotional Indian Voices)
    // These are free tier voices that work well with Indian languages
    // Note: You can get available voices via /voices API endpoint
    this.voiceMap = {
      'mr': process.env.ELEVENLABS_VOICE_MARATHI || 'EXAVITQu4vr4xnSDxMaL', // Marathi - Emotional Indian voice
      'hi': process.env.ELEVENLABS_VOICE_HINDI || 'EXAVITQu4vr4xnSDxMaL',     // Hindi - Emotional Indian voice
      'en': process.env.ELEVENLABS_VOICE_ENGLISH || 'EXAVITQu4vr4xnSDxMaL'   // English - Indian accent voice
    };

    // Default voice (fallback)
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

    // Create axios instance with optimized defaults
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      // Bounded so a hung ElevenLabs call cannot stall the whole request.
      timeout: 45000,
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': this.apiKey
      }
    });
  }

  /**
   * Turn an axios failure into a readable detail string. ElevenLabs returns a
   * JSON body even for audio requests, and with `responseType: 'arraybuffer'`
   * that body arrives as a Buffer.
   */
  _describeError(error) {
    const data = error.response?.data;
    if (!data) return error.message;

    let text;
    if (Buffer.isBuffer(data)) text = data.toString('utf8');
    else if (typeof data === 'string') text = data;
    else text = JSON.stringify(data);

    try {
      const parsed = JSON.parse(text);
      const detail = parsed.detail;
      if (detail && typeof detail === 'object') {
        return [detail.status, detail.message].filter(Boolean).join(': ') || text;
      }
      return detail || parsed.message || text;
    } catch {
      return text;
    }
  }

  /**
   * Map the HTTP status and body into something a human can act on.
   */
  _friendlyMessage(status, detail = '') {
    const text = String(detail).toLowerCase();

    if (text.includes('quota_exceeded') || text.includes('quota exceeded')) {
      return 'the ElevenLabs character quota is used up — it resets with the monthly cycle or after upgrading the plan';
    }
    if (status === 401) {
      return 'ElevenLabs rejected the API key (401). Check that ELEVENLABS_API_KEY is current and has the text_to_speech permission';
    }
    if (status === 403) {
      return 'this API key is not allowed to use that voice or model (403)';
    }
    if (status === 422) {
      return `ElevenLabs rejected the request (422): ${detail}`;
    }
    if (status === 429) {
      return 'ElevenLabs rate limit hit (429) — retry in a moment';
    }
    if (status >= 500) {
      return `ElevenLabs had a server error (${status}) — retry in a moment`;
    }
    return detail || `request failed with status ${status || 'unknown'}`;
  }

  /**
   * Get voice ID for language
   * @param {string} language - Language code (mr, hi, en)
   * @returns {string} - Voice ID
   */
  _getVoiceForLanguage(language = 'en') {
    return this.voiceMap[language] || this.voiceId;
  }

  /**
   * Convert text to speech - OPTIMIZED with Multilingual Support
   * @param {string} text - Text to convert
   * @param {Object} options - TTS options including language
   * @returns {Promise<Buffer>} - Audio buffer
   */
  async textToSpeech(text, options = {}) {
    try {
      const {
        voiceId = null, // Will be determined by language if not provided
        modelId = this.modelId,
        stability = 0.5,
        similarityBoost = 0.75,
        style = 0.0,
        useSpeakerBoost = true,
        language = 'en'
      } = options;

      // Select voice based on language (Indian voice for all)
      const selectedVoiceId = voiceId || this._getVoiceForLanguage(language);

      // CRITICAL: Use multilingual model for Hindi/Marathi, turbo for English
      // eleven_multilingual_v2 supports Hindi and Marathi properly
      const useMultilingual = (language === 'hi' || language === 'mr');
      const ttsModel = useMultilingual ? 'eleven_multilingual_v2' : modelId;

      // Optimize voice settings for emotional Indian voices
      // Higher stability and similarity for better emotional expression
      const optimizedSettings = {
        'mr': { stability: 0.65, similarityBoost: 0.85, style: 0.4 }, // More emotional for Marathi
        'hi': { stability: 0.65, similarityBoost: 0.85, style: 0.4 }, // More emotional for Hindi
        'en': { stability: 0.5, similarityBoost: 0.75, style: 0.2 }  // Natural for English
      };

      const langSettings = optimizedSettings[language] || optimizedSettings['en'];

      logger.info(`[ElevenLabs] 🔊 Generating TTS audio with emotional Indian voice...`, {
        textLength: text.length,
        language: language,
        voiceId: selectedVoiceId,
        model: ttsModel,
        isMultilingual: useMultilingual,
        settings: langSettings
      });

      const url = `/text-to-speech/${selectedVoiceId}`;
      const ttsStart = Date.now();

      // Strip Markdown/emojis and expand acronyms so the voice reads cleanly.
      const speechText = sanitizeForSpeech(text);

      // Optimized request data (minimal payload, emotional settings)
      // CRITICAL: For multilingual, ensure text is properly formatted
      const requestData = {
        text: speechText.substring(0, 2000), // Reduced to 2000 for faster processing
        model_id: ttsModel, // Use multilingual model for Hindi/Marathi
        voice_settings: {
          stability: langSettings.stability,
          similarity_boost: langSettings.similarityBoost,
          style: langSettings.style,
          use_speaker_boost: useSpeakerBoost
        }
      };

      // CRITICAL: Add language parameter for multilingual model (required for proper pronunciation)
      // This ensures ElevenLabs responds in the correct language
      if (useMultilingual && language) {
        // Map our language codes to ElevenLabs language codes
        const langMap = {
          'mr': 'mr',  // Marathi
          'hi': 'hi',  // Hindi
          'en': 'en'   // English
        };
        requestData.language = langMap[language] || 'en';
        logger.info(`[ElevenLabs] 🌐 Using language parameter: ${requestData.language} for multilingual model`);
      }

      const response = await this.axiosInstance.post(url, requestData, {
        responseType: 'arraybuffer'
      });

      const ttsTime = Date.now() - ttsStart;
      const audioBuffer = Buffer.from(response.data);

      logger.info(`[ElevenLabs] ✅ TTS audio generated successfully`, {
        audioSize: audioBuffer.length,
        audioSizeKB: (audioBuffer.length / 1024).toFixed(2),
        generationTime: `${ttsTime}ms`,
        language: language,
        voiceId: selectedVoiceId,
        source: 'ElevenLabs API (Free Tier)'
      });

      return audioBuffer;
    } catch (error) {
      const status = error.response?.status;
      const detail = this._describeError(error);
      const friendly = this._friendlyMessage(status, detail);

      logger.error(`ElevenLabs TTS failed: ${friendly}`, {
        status: status || null,
        detail
      });

      const wrapped = new Error(friendly);
      wrapped.status = status;
      wrapped.detail = detail;
      wrapped.isTtsError = true;
      throw wrapped;
    }
  }

  /**
   * Stream text to speech (for real-time) - OPTIMIZED
   * @param {string} text - Text to convert
   * @param {Object} options - TTS options
   * @returns {Promise<ReadableStream>} - Audio stream
   */
  async textToSpeechStream(text, options = {}) {
    try {
      const {
        voiceId = this.voiceId,
        modelId = this.modelId,
        stability = 0.5,
        similarityBoost = 0.75,
        style = 0.0,
        useSpeakerBoost = true
      } = options;

      const url = `/text-to-speech/${voiceId}/stream`;

      const requestData = {
        text: sanitizeForSpeech(text).substring(0, 5000),
        model_id: modelId,
        voice_settings: {
          stability,
          similarity_boost: similarityBoost,
          style,
          use_speaker_boost: useSpeakerBoost
        }
      };

      const response = await this.axiosInstance.post(url, requestData, {
        responseType: 'stream'
      });

      return response.data;
    } catch (error) {
      logger.error(`ElevenLabs stream error: ${error.message}`);
      throw new Error(`ElevenLabs TTS stream failed: ${error.message}`);
    }
  }

  /**
   * Get available voices
   * @returns {Promise<Array>} - List of available voices
   */
  async getVoices() {
    try {
      const response = await this.axiosInstance.get('/voices');
      return response.data.voices || [];
    } catch (error) {
      logger.error(`Failed to fetch voices: ${error.message}`);
      return [];
    }
  }
}

module.exports = new ElevenLabsService();
