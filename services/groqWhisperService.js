/**
 * Groq Whisper Service - FAST API-BASED STT
 * Uses Groq's free tier Whisper API for fast, accurate multilingual transcription
 * 
 * BENEFITS:
 * - Much faster than local Whisper (2-5 seconds vs 30+ seconds)
 * - Better language detection
 * - Supports 99+ languages including Marathi, Hindi, English
 * - Free tier available
 */

const axios = require('axios');
const FormData = require('form-data');
const logger = require('../utils/logger');

class GroqWhisperService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY;
    if (!this.apiKey) {
      throw new Error('GROQ_API_KEY is not set in environment variables');
    }
    
    this.baseURL = 'https://api.groq.com/openai/v1';
    this.model = process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3'; // Best accuracy
    
    // Create axios instance with optimized defaults (faster for real-time)
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 15000, // Reduced to 15s for faster response
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
      }
    });
  }

  /**
   * Transcribe audio using Groq Whisper API
   * @param {Buffer} audioBuffer - Audio buffer (WAV, MP3, etc.)
   * @param {Object} options - Transcription options
   * @returns {Promise<Object>} - { text, language }
   */
  async transcribe(audioBuffer, options = {}) {
    try {
      const startTime = Date.now();
      
      // Validate audio buffer
      if (!audioBuffer || audioBuffer.length < 44) {
        throw new Error('Audio buffer is too small or invalid');
      }

      logger.info('[Groq Whisper] 🚀 Starting Groq Whisper transcription...', {
        audioSize: audioBuffer.length,
        audioSizeKB: (audioBuffer.length / 1024).toFixed(2),
        model: this.model
      });

      // Create FormData for multipart/form-data request
      const formData = new FormData();
      
      // Add audio file
      formData.append('file', audioBuffer, {
        filename: 'audio.wav',
        contentType: options.mimetype || 'audio/wav'
      });
      
      // Add model
      formData.append('model', this.model);
      
      // Add language (auto-detect if not specified)
      // Groq auto-detects if language is not provided
      if (options.language && options.language !== 'auto') {
        formData.append('language', options.language);
      }
      // If auto, don't add language parameter - Groq will auto-detect
      
      // Add response format to get language info (CRITICAL for language detection)
      formData.append('response_format', 'verbose_json');
      
      // Add temperature for better accuracy (0 = deterministic, faster)
      formData.append('temperature', '0');
      
      // Add prompt hint for better accuracy (optional but helps)
      // formData.append('prompt', 'This is a conversation about VIT Pune college.');

      // Make API request
      const apiStart = Date.now();
      const response = await this.axiosInstance.post('/audio/transcriptions', formData, {
        headers: {
          ...formData.getHeaders(),
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      
      const apiTime = Date.now() - apiStart;
      
      // Extract results from Groq response
      const result = response.data;
      const transcribedText = result.text || '';
      // Groq returns language code (e.g., 'hi', 'mr', 'en', 'ur' for Urdu)
      let detectedLanguage = result.language || 'en';
      
      // CRITICAL: Detect language from text content if Groq detection is wrong
      // This handles cases where Groq detects wrong language (e.g., Urdu instead of Hindi/Marathi)
      const actualLanguage = this._detectLanguageFromText(transcribedText, detectedLanguage);
      
      const totalTime = Date.now() - startTime;
      
      logger.info('[Groq Whisper] ✅ Transcription completed', {
        textLength: transcribedText.length,
        textPreview: transcribedText.substring(0, 100) + '...',
        groqDetectedLanguage: detectedLanguage,
        actualLanguage: actualLanguage,
        apiTime: `${apiTime}ms`,
        totalTime: `${totalTime}ms`
      });

      // Return in same format as local Whisper service
      return {
        text: transcribedText.trim(),
        language: actualLanguage
      };
      
    } catch (error) {
      logger.error('[Groq Whisper] ❌ Transcription failed:', {
        error: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      if (error.response) {
        throw new Error(`Groq Whisper API error: ${error.response.data?.error?.message || error.message}`);
      }
      throw new Error(`Groq Whisper transcription failed: ${error.message}`);
    }
  }

  /**
   * Detect language from text content (more accurate than Groq's detection)
   * @param {string} text - Transcribed text
   * @param {string} groqLanguage - Language detected by Groq
   * @returns {string} - Actual language code (mr, hi, en)
   */
  _detectLanguageFromText(text, groqLanguage) {
    if (!text || text.length === 0) return 'en';
    
    const textLower = text.toLowerCase();
    
    // Check for Devanagari script (Hindi/Marathi)
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    
    if (hasDevanagari) {
      // Check for Marathi-specific words
      const marathiWords = ['आहे', 'आणि', 'मी', 'तू', 'आम्ही', 'तुम्ही', 'काय', 'कसे', 'कुठे'];
      const marathiCount = marathiWords.filter(word => text.includes(word)).length;
      
      // Check for Hindi-specific words
      const hindiWords = ['है', 'और', 'मैं', 'तू', 'हम', 'तुम', 'क्या', 'कैसे', 'कहाँ'];
      const hindiCount = hindiWords.filter(word => text.includes(word)).length;
      
      // Return language with more matches
      if (marathiCount > hindiCount) {
        return 'mr';
      } else if (hindiCount > 0) {
        return 'hi';
      }
      
      // Default to Hindi if Devanagari but can't distinguish
      return 'hi';
    }
    
    // Check if Groq detected a supported language
    const lang = groqLanguage?.toLowerCase().trim();
    if (lang === 'mr' || lang === 'hi' || lang === 'en') {
      return lang;
    }
    
    // Map common language codes
    const languageMap = {
      'ur': 'hi',  // Urdu often confused with Hindi - treat as Hindi
      'urdu': 'hi',
      'marathi': 'mr',
      'hindi': 'hi',
      'english': 'en',
      'mar': 'mr',
      'hin': 'hi'
    };
    
    return languageMap[lang] || 'en'; // Default to English if unknown
  }
}

module.exports = new GroqWhisperService();

