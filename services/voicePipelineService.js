/**
 * Voice Pipeline Service
 * Orchestrates the complete flow:
 * 1. Groq Whisper API (Speech-to-Text)
 * 2. Language Detection (Groq LLM)
 * 3. Vector RAG (Cohere + FAISS + MongoDB + Groq LLM)
 * 4. ElevenLabs (Text-to-Speech)
 */

const groqWhisperService = require('./groqWhisperService');
const groqLLMService = require('./groqLLMService');
const ragService = require('./ragService');
const elevenlabsService = require('./elevenlabsService');
const logger = require('../utils/logger');

class VoicePipelineService {
  /**
   * Process complete voice pipeline
   */
  async processVoicePipeline(audioBuffer, options = {}) {
    try {
      const pipelineStart = Date.now();
      const timings = {};

      // 1. Speech-to-Text
      logger.info('🎤 Step 1: Transcribing audio...');
      const whisperStart = Date.now();
      const transcriptionResult = await groqWhisperService.transcribe(audioBuffer, {
        language: options.language || 'auto'
      });

      const transcribedText = transcriptionResult.text || '';
      // Use Whisper's detected language (it has robust Devanagari checks)
      // Fallback to LLM detection only if Whisper returns 'en' but text looks like it might be something else
      let detectedLang = transcriptionResult.language || 'en';

      timings.whisper = Date.now() - whisperStart;
      logger.info(`✅ Transcription: "${transcribedText.substring(0, 50)}..."`);
      logger.info(`✅ Detected Language (Whisper): ${detectedLang}`);

      // 2. Language Verification (Optional - only if needed)
      // If Whisper says English but we want to be sure, we could check again, 
      // but GroqWhisperService already does a regex check. Trusting it is faster.
      timings.languageDetection = 0; // Skipped for speed

      // 3. Vector RAG
      logger.info('🔍 Step 3: Vector RAG Search & Generation...');
      const ragStart = Date.now();
      const ragResult = await ragService.generateResponse(transcribedText, detectedLang);
      timings.rag = Date.now() - ragStart;
      logger.info('✅ RAG response generated');

      // 4. Text-to-Speech
      logger.info('🔊 Step 4: Generating speech...');
      const ttsStart = Date.now();
      const audio = await elevenlabsService.textToSpeech(ragResult.answer, {
        language: detectedLang
      });
      timings.tts = Date.now() - ttsStart;
      logger.info('✅ Speech generated');

      const totalTime = Date.now() - pipelineStart;

      return {
        transcribedText,
        geminiResponse: ragResult.answer, // Keep key for frontend compatibility
        audio,
        audioFormat: 'audio/mpeg',
        language: detectedLang,
        sources: ragResult.sources,
        pipeline: {
          whisper: `${timings.whisper}ms`,
          languageDetection: `${timings.languageDetection}ms`,
          rag: `${timings.rag}ms`,
          tts: `${timings.tts}ms`,
          total: `${totalTime}ms`
        }
      };

    } catch (error) {
      logger.error(`Voice pipeline error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Process text-only pipeline
   */
  async processTextPipeline(text) {
    try {
      const pipelineStart = Date.now();

      // 1. Language Detection
      const detectedLang = await groqLLMService.detectLanguage(text);

      // 2. Vector RAG
      const ragResult = await ragService.generateResponse(text, detectedLang);

      // 3. Text-to-Speech
      const audio = await elevenlabsService.textToSpeech(ragResult.answer, {
        language: detectedLang
      });

      return {
        geminiResponse: ragResult.answer,
        audio,
        audioFormat: 'audio/mpeg',
        language: detectedLang,
        sources: ragResult.sources,
        pipeline: {
          total: `${Date.now() - pipelineStart}ms`
        }
      };

    } catch (error) {
      logger.error(`Text pipeline error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new VoicePipelineService();
