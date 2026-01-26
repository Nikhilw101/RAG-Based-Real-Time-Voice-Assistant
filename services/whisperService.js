/**
 * Local Whisper Service - OPTIMIZED FOR SPEED
 * Handles speech-to-text conversion using local Whisper model (@xenova/transformers)
 * 
 * OPTIMIZATIONS:
 * - Local processing (no API calls)
 * - Model caching for faster subsequent requests
 * - Optimized audio preprocessing
 * - Efficient memory management
 */

const { pipeline, env } = require('@xenova/transformers');
const { WaveFile } = require('wavefile');
const logger = require('../utils/logger');

// Configure transformers.js for Node.js environment
// This prevents it from trying to use browser AudioContext
env.allowLocalModels = false;
env.useBrowserCache = false;

const isProduction = process.env.NODE_ENV === 'production';

class WhisperService {
  constructor() {
    this.modelName = process.env.WHISPER_MODEL || 'Xenova/whisper-tiny.en';
    this.transcriber = null;
    this.modelLoaded = false;
    this.loadingPromise = null;
    
    // Model cache settings
    this.cacheDir = process.env.WHISPER_CACHE_DIR || './.whisper-cache';
    
    // Performance settings
    this.chunkLength = parseInt(process.env.WHISPER_CHUNK_LENGTH || '15', 10); // seconds (reduced from 30 for better detection)
    this.strideLength = parseInt(process.env.WHISPER_STRIDE_LENGTH || '5', 10); // seconds
  }

  /**
   * Initialize and load Whisper model (lazy loading)
   * @returns {Promise<void>}
   */
  async _loadModel() {
    // If model is already loaded, return immediately
    if (this.modelLoaded && this.transcriber) {
      return;
    }

    // If model is currently loading, wait for it
    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    // Start loading model
    this.loadingPromise = (async () => {
      try {
        logger.info(`[Whisper] Loading local model: ${this.modelName}`);
        
        // Load Whisper pipeline with optimizations
        // Note: chunk_length_s and stride_length_s should be passed during transcription, not during pipeline creation
        this.transcriber = await pipeline(
          'automatic-speech-recognition',
          this.modelName,
          {
            device: 'cpu', // Use CPU (can be changed to 'cuda' if GPU available)
            dtype: 'q8', // Quantized model for faster inference
          }
        );

        this.modelLoaded = true;
        logger.info('[Whisper] Model loaded successfully');
      } catch (error) {
        this.loadingPromise = null;
        logger.error(`[Whisper] Failed to load model: ${error.message}`);
        throw new Error(`Failed to load Whisper model: ${error.message}`);
      }
    })();

    return this.loadingPromise;
  }

  /**
   * Convert audio buffer to Float32Array for Whisper
   * @param {Buffer} audioBuffer - Input audio buffer
   * @param {string} mimeType - Audio MIME type
   * @returns {Promise<Float32Array>} - Decoded audio data
   */
  async _convertBufferToAudioData(audioBuffer, mimeType) {
    try {
      // For WAV files, use wavefile library (recommended by Hugging Face for Node.js)
      if (mimeType === 'audio/wav' || mimeType === 'audio/wave') {
        let wav;
        try {
          // Create WaveFile instance from buffer
          wav = new WaveFile(audioBuffer);
          
          // Convert to 32-bit float for processing
          wav.toBitDepth('32f');
          
          // Get sample rate
          const sampleRate = wav.sampleRate || 16000;
          
          // Resample to 16kHz if needed (Whisper expects 16kHz)
          if (sampleRate !== 16000) {
            logger.info(`[Whisper] Resampling from ${sampleRate}Hz to 16000Hz`);
            wav.toSampleRate(16000);
          }
          
          // Get samples - wavefile returns Float64Array or array of Float64Arrays
          // We need to convert to Float32Array for Whisper
          let audioSamples = wav.getSamples(false); // Returns Float64Array or array of Float64Arrays
          
          // Validate samples
          if (!audioSamples) {
            throw new Error('No audio samples extracted from WAV file');
          }
          
          // Helper function to convert TypedArray to Float32Array
          const toFloat32Array = (arr) => {
            if (arr instanceof Float32Array) {
              return arr;
            } else if (arr instanceof Float64Array || arr instanceof Int16Array || arr instanceof Int32Array) {
              return new Float32Array(arr);
            } else if (Array.isArray(arr)) {
              return new Float32Array(arr);
            } else {
              throw new Error(`Cannot convert to Float32Array: ${arr.constructor.name}`);
            }
          };
          
          // Convert to mono if stereo and ensure Float32Array
          let audio;
          
          // Check if it's a single TypedArray (mono) or array of TypedArrays (multi-channel)
          if (audioSamples instanceof Float64Array || audioSamples instanceof Float32Array) {
            // Single channel - convert to Float32Array
            audio = toFloat32Array(audioSamples);
          } else if (Array.isArray(audioSamples)) {
            // Multiple channels
            if (audioSamples.length === 0) {
              throw new Error('Audio samples array is empty');
            }
            
            if (audioSamples.length === 1) {
              // Single channel in array format
              audio = toFloat32Array(audioSamples[0]);
            } else {
              // Multiple channels - convert to mono by averaging
              const numSamples = audioSamples[0].length;
              audio = new Float32Array(numSamples);
              const SCALING_FACTOR = Math.sqrt(2); // Normalization factor
              
              for (let i = 0; i < numSamples; i++) {
                let sum = 0;
                for (let ch = 0; ch < audioSamples.length; ch++) {
                  if (audioSamples[ch] && audioSamples[ch][i] !== undefined) {
                    sum += audioSamples[ch][i];
                  }
                }
                audio[i] = (SCALING_FACTOR * sum) / audioSamples.length;
              }
            }
          } else {
            // Try to convert directly
            try {
              audio = toFloat32Array(audioSamples);
            } catch (convError) {
              logger.error(`[Whisper] Cannot convert audio samples:`, {
                type: typeof audioSamples,
                constructor: audioSamples ? audioSamples.constructor.name : 'N/A',
                isArray: Array.isArray(audioSamples),
                keys: audioSamples ? Object.keys(audioSamples) : []
              });
              throw new Error(`Unexpected audio samples format: ${audioSamples ? audioSamples.constructor.name : typeof audioSamples}. Expected Float32Array, Float64Array, or array of TypedArrays.`);
            }
          }
          
          // Validate final audio
          if (!audio || !(audio instanceof Float32Array) || audio.length === 0) {
            throw new Error('Invalid audio data after processing');
          }
          
          // CRITICAL: Normalize audio to [-1, 1] range (Whisper requirement)
          let maxAbs = 0;
          for (let i = 0; i < audio.length; i++) {
            maxAbs = Math.max(maxAbs, Math.abs(audio[i]));
          }
          
          // Calculate RMS for gain decision (use full audio length for accuracy)
          let sumSquares = 0;
          for (let i = 0; i < audio.length; i++) {
            sumSquares += audio[i] * audio[i];
          }
          const currentRMS = Math.sqrt(sumSquares / audio.length);
          
          logger.info(`[Whisper] Pre-processing audio stats:`, {
            maxAbs: maxAbs.toFixed(6),
            rms: currentRMS.toFixed(6),
            duration: `${(audio.length / 16000).toFixed(2)}s`,
            samples: audio.length
          });
          
          if (maxAbs > 1.0) {
            // Clipping detected - normalize
            logger.warn(`[Whisper] Audio samples exceed [-1, 1] range (max: ${maxAbs.toFixed(4)}). Normalizing...`);
            for (let i = 0; i < audio.length; i++) {
              audio[i] = audio[i] / maxAbs;
            }
            // Recalculate RMS after normalization
            sumSquares = 0;
            for (let i = 0; i < audio.length; i++) {
              sumSquares += audio[i] * audio[i];
            }
            const newRMS = Math.sqrt(sumSquares / audio.length);
            logger.info(`[Whisper] After normalization - RMS: ${newRMS.toFixed(6)}`);
          }
          
          // Apply gain if audio is quiet (more aggressive threshold)
          // Whisper works better with RMS around 0.1-0.3 for speech
          if (currentRMS > 0.0001 && currentRMS < 0.15) {
            const targetRMS = 0.15; // Target higher RMS for better detection
            const gainFactor = Math.min(targetRMS / currentRMS, 5.0); // Allow up to 5x gain
            
            logger.info(`[Whisper] 🔊 Applying gain: ${gainFactor.toFixed(2)}x (RMS: ${currentRMS.toFixed(6)} -> target: ${targetRMS})`);
            
            for (let i = 0; i < audio.length; i++) {
              audio[i] = Math.max(-1.0, Math.min(1.0, audio[i] * gainFactor));
            }
            
            // Verify gain was applied
            let postGainSumSquares = 0;
            for (let i = 0; i < Math.min(10000, audio.length); i++) {
              postGainSumSquares += audio[i] * audio[i];
            }
            const postGainRMS = Math.sqrt(postGainSumSquares / Math.min(10000, audio.length));
            logger.info(`[Whisper] ✅ After gain - RMS: ${postGainRMS.toFixed(6)}`);
          } else if (currentRMS <= 0.0001) {
            logger.warn(`[Whisper] ⚠️ Audio RMS is very low (${currentRMS.toFixed(6)}). May be silence.`);
          } else {
            logger.info(`[Whisper] Audio RMS is ${currentRMS.toFixed(6)} - no gain needed.`);
          }
          
          // Ensure all samples are in valid range
          for (let i = 0; i < audio.length; i++) {
            audio[i] = Math.max(-1.0, Math.min(1.0, audio[i]));
          }
          
          const numChannels = Array.isArray(audioSamples) ? audioSamples.length : 1;
          
          // Validate decoded audio has actual content (reuse RMS calculation from above)
          let minVal = Infinity;
          let maxVal = -Infinity;
          let validationSumSquares = 0;
          let nonZeroCount = 0;
          for (let i = 0; i < Math.min(10000, audio.length); i++) {
            const val = Math.abs(audio[i]);
            minVal = Math.min(minVal, val);
            maxVal = Math.max(maxVal, val);
            validationSumSquares += audio[i] * audio[i];
            if (val > 0.001) nonZeroCount++;
          }
          const sampleRMS = Math.sqrt(validationSumSquares / Math.min(10000, audio.length));
          
          logger.info(`[Whisper] WAV decoded successfully: ${audio.length} samples, ${numChannels} channel(s), 16000Hz`, {
            duration: `${(audio.length / 16000).toFixed(2)}s`,
            sampleMin: minVal.toFixed(6),
            sampleMax: maxVal.toFixed(6),
            sampleRMS: sampleRMS.toFixed(6),
            nonZeroSamples: nonZeroCount,
            nonZeroPercent: `${((nonZeroCount / Math.min(10000, audio.length)) * 100).toFixed(2)}%`,
            hasContent: sampleRMS > 0.001
          });
          
          // Warn if decoded audio appears silent
          if (sampleRMS < 0.001) {
            logger.warn(`[Whisper] ⚠️ Decoded WAV audio appears to be silent (RMS: ${sampleRMS.toFixed(6)})`);
          }
          
          return audio;
        } catch (decodeError) {
          logger.error(`[Whisper] WAV decode failed: ${decodeError.message}`, {
            error: decodeError,
            bufferSize: audioBuffer.length,
            bufferFirstBytes: Array.from(audioBuffer.slice(0, 20)).map(b => `0x${b.toString(16).padStart(2, '0')}`).join(' '),
            bufferHeader: audioBuffer.slice(0, 12).toString('ascii')
          });
          throw new Error(`Failed to decode WAV file: ${decodeError.message}`);
        }
      }

      // For other formats (MP3, WebM, OGG, M4A), we need to convert to WAV first
      // Since we don't have a universal decoder, we'll try to decode as WAV
      // (some formats might have WAV-like headers)
      // For production, consider using ffmpeg or similar
      
      logger.warn(`[Whisper] Non-WAV format detected (${mimeType}). Attempting WAV decode (may fail).`);
      
      try {
        // Try using wavefile to decode (might work for some formats)
        const wav = new WaveFile(audioBuffer);
        wav.toBitDepth('32f');
        
        const sampleRate = wav.sampleRate || 16000;
        if (sampleRate !== 16000) {
          wav.toSampleRate(16000);
        }
        
        let audioSamples = wav.getSamples(false);
        
        if (!audioSamples) {
          throw new Error('No audio samples extracted');
        }
        
        // Helper function to convert TypedArray to Float32Array
        const toFloat32Array = (arr) => {
          if (arr instanceof Float32Array) {
            return arr;
          } else if (arr instanceof Float64Array || arr instanceof Int16Array || arr instanceof Int32Array) {
            return new Float32Array(arr);
          } else if (Array.isArray(arr)) {
            return new Float32Array(arr);
          } else {
            throw new Error(`Cannot convert to Float32Array: ${arr.constructor.name}`);
          }
        };
        
        let audio;
        if (audioSamples instanceof Float64Array || audioSamples instanceof Float32Array) {
          // Single channel TypedArray
          audio = toFloat32Array(audioSamples);
        } else if (Array.isArray(audioSamples)) {
          if (audioSamples.length === 0) {
            throw new Error('Audio samples array is empty');
          }
          if (audioSamples.length === 1) {
            audio = toFloat32Array(audioSamples[0]);
          } else {
            // Multiple channels - convert to mono
            const numSamples = audioSamples[0].length;
            audio = new Float32Array(numSamples);
            const SCALING_FACTOR = Math.sqrt(2);
            for (let i = 0; i < numSamples; i++) {
              let sum = 0;
              for (let ch = 0; ch < audioSamples.length; ch++) {
                if (audioSamples[ch] && audioSamples[ch][i] !== undefined) {
                  sum += audioSamples[ch][i];
                }
              }
              audio[i] = (SCALING_FACTOR * sum) / audioSamples.length;
            }
          }
        } else {
          // Try to convert directly
          try {
            audio = toFloat32Array(audioSamples);
          } catch (convError) {
            throw new Error(`Unexpected audio samples format: ${audioSamples ? audioSamples.constructor.name : typeof audioSamples}`);
          }
        }
        
        if (!audio || !(audio instanceof Float32Array) || audio.length === 0) {
          throw new Error('Invalid audio data after processing');
        }
        
        return audio;
      } catch (wavError) {
        throw new Error(`Unsupported audio format: ${mimeType}. Please convert to WAV format. Error: ${wavError.message}`);
      }
    } catch (error) {
      logger.error(`[Whisper] Audio decoding error: ${error.message}`);
      throw new Error(`Failed to decode audio buffer: ${error.message}`);
    }
  }

  /**
   * Resample audio to target sample rate
   * @param {Float32Array} audio - Input audio data
   * @param {number} sourceRate - Source sample rate
   * @param {number} targetRate - Target sample rate
   * @returns {Float32Array} - Resampled audio data
   */
  _resampleAudio(audio, sourceRate, targetRate) {
    const ratio = sourceRate / targetRate;
    const newLength = Math.floor(audio.length / ratio);
    const resampled = new Float32Array(newLength);
    
    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio;
      const index = Math.floor(srcIndex);
      const fraction = srcIndex - index;
      
      if (index + 1 < audio.length) {
        resampled[i] = audio[index] * (1 - fraction) + audio[index + 1] * fraction;
      } else {
        resampled[i] = audio[index];
      }
    }
    
    return resampled;
  }

  /**
   * Get file extension from MIME type
   * @param {string} mimeType - MIME type
   * @returns {string} - File extension
   */
  _getFileExtension(mimeType) {
    const extensionMap = {
      'audio/wav': 'wav',
      'audio/wave': 'wav',
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/webm': 'webm',
      'audio/ogg': 'ogg',
      'audio/m4a': 'm4a',
      'audio/x-m4a': 'm4a'
    };
    
    return extensionMap[mimeType] || 'wav';
  }

  /**
   * Detect audio format from buffer
   * @param {Buffer} buffer - Audio buffer
   * @returns {string} - MIME type
   */
  _detectAudioFormat(buffer) {
    if (!buffer || buffer.length < 12) {
      return 'audio/wav'; // Default fallback
    }

    // Check for WAV format (RIFF header)
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WAVE') {
      return 'audio/wav';
    }

    // Check for WebM format (EBML header: 0x1A 0x45 0xDF 0xA3)
    if (buffer[0] === 0x1A && buffer[1] === 0x45 && buffer[2] === 0xDF && buffer[3] === 0xA3) {
      return 'audio/webm';
    }
    
    // Check for 'webm' string (less common)
    if (buffer.toString('ascii', 0, 4) === 'webm') {
      return 'audio/webm';
    }

    // Check for OGG format
    if (buffer.toString('ascii', 0, 4) === 'OggS') {
      return 'audio/ogg';
    }

    // Check for MP3/MPEG format (ID3 or frame sync)
    if (buffer.toString('ascii', 0, 3) === 'ID3' || 
        (buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0)) {
      return 'audio/mpeg';
    }

    // Check for M4A format
    if (buffer.toString('ascii', 4, 8) === 'ftyp' && 
        (buffer.toString('ascii', 8, 12) === 'M4A ' || buffer.toString('ascii', 8, 12) === 'mp41')) {
      return 'audio/m4a';
    }

    // Default to wav if unknown
    return 'audio/wav';
  }

  /**
   * Validate audio buffer
   * @param {Buffer} buffer - Audio buffer
   * @returns {boolean} - Is valid
   */
  _validateAudioBuffer(buffer) {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      return false;
    }

    // Minimum size check (at least 44 bytes for WAV header)
    if (buffer.length < 44) {
      logger.warn(`[Whisper] Audio buffer too small: ${buffer.length} bytes`);
      return false;
    }

    // Check if buffer is all zeros (empty/corrupt)
    const hasData = buffer.some(byte => byte !== 0);
    if (!hasData) {
      logger.warn('[Whisper] Audio buffer appears to be empty (all zeros)');
      return false;
    }

    return true;
  }

  /**
   * Transcribe audio buffer to text - OPTIMIZED FOR LOCAL PROCESSING
   * @param {Buffer} audioBuffer - Audio data buffer
   * @param {Object} options - Transcription options
   * @returns {Promise<string>} - Transcribed text
   */
  async transcribe(audioBuffer, options = {}) {
    try {
      // Validate audio buffer first
      if (!this._validateAudioBuffer(audioBuffer)) {
        throw new Error('Invalid or empty audio buffer');
      }

      const {
        language = 'en',
        task = 'transcribe',
        return_timestamps = false,
        mimetype = null
      } = options;

      // Detect audio format automatically
      const detectedMimeType = mimetype || this._detectAudioFormat(audioBuffer);
      
      // Log detailed information for debugging
      logger.info(`[Whisper] Processing audio locally:`, {
        size: audioBuffer.length,
        detectedFormat: detectedMimeType,
        providedMimetype: mimetype,
        model: this.modelName
      });

      // Ensure model is loaded
      await this._loadModel();

      if (!this.transcriber) {
        throw new Error('Whisper model not loaded');
      }

      // Convert audio buffer to Float32Array
      // In Node.js, we must pass audio data directly (not file paths)
      const audioData = await this._convertBufferToAudioData(audioBuffer, detectedMimeType);

      // Validate audioData is Float32Array
      if (!(audioData instanceof Float32Array)) {
        throw new Error(`Invalid audio data type: expected Float32Array, got ${typeof audioData}`);
      }

      if (audioData.length === 0) {
        throw new Error('Audio data is empty after conversion');
      }

      logger.info(`[Whisper] Audio data ready: ${audioData.length} samples, type: ${audioData.constructor.name}, duration: ${(audioData.length / 16000).toFixed(2)}s`);

      // Validate audio has actual content (not all zeros)
      const hasAudioContent = audioData.some(sample => Math.abs(sample) > 0.001);
      if (!hasAudioContent) {
        logger.warn(`[Whisper] Audio data appears to be silence (all zeros or very small values)`);
      }

      // Calculate audio statistics for debugging
      let minSample = Infinity;
      let maxSample = -Infinity;
      let sumSquares = 0;
      let nonZeroCount = 0;
      for (let i = 0; i < audioData.length; i++) {
        const sample = audioData[i];
        minSample = Math.min(minSample, sample);
        maxSample = Math.max(maxSample, sample);
        sumSquares += sample * sample;
        if (Math.abs(sample) > 0.001) {
          nonZeroCount++;
        }
      }
      const rms = Math.sqrt(sumSquares / audioData.length);
      const duration = audioData.length / 16000;
      
      logger.info(`[Whisper] Audio statistics:`, {
        duration: `${duration.toFixed(2)}s`,
        samples: audioData.length,
        minSample: minSample.toFixed(6),
        maxSample: maxSample.toFixed(6),
        rms: rms.toFixed(6),
        nonZeroSamples: nonZeroCount,
        nonZeroPercent: `${((nonZeroCount / audioData.length) * 100).toFixed(2)}%`,
        hasContent: hasAudioContent,
        minDurationCheck: duration >= 0.5 ? '✅' : '⚠️ (may be too short)'
      });

      // Check minimum duration (Whisper typically needs at least 0.5 seconds)
      if (duration < 0.5) {
        logger.warn(`[Whisper] Audio duration is very short (${duration.toFixed(2)}s). Whisper may not detect speech in very short audio.`);
      }

      // Perform transcription with Float32Array
      // In Node.js, transformers.js expects Float32Array directly
      // The pipeline will automatically detect it's not a path/URL and process it
      const startTime = Date.now();
      
      try {
        // Pass Float32Array directly - transformers.js handles it in Node.js
        // The pipeline checks if input is string (path) or Float32Array/TypedArray
        logger.info(`[Whisper] Calling Whisper pipeline with ${audioData.length} samples (${duration.toFixed(2)}s)...`);
        const result = await this.transcriber(audioData, {
          language: language,
          task: task,
          return_timestamps: return_timestamps,
          chunk_length_s: this.chunkLength,
          stride_length_s: this.strideLength,
        });
        
        logger.info(`[Whisper] Pipeline returned result, extracting transcript...`);
        
        // Log the raw result structure for debugging
        const extractedText = result && typeof result === 'object' && result.text ? String(result.text) : '';
        logger.info(`[Whisper] Pipeline result structure:`, {
          resultType: typeof result,
          isObject: typeof result === 'object' && result !== null,
          isString: typeof result === 'string',
          isArray: Array.isArray(result),
          isNull: result === null,
          isUndefined: result === undefined,
          resultKeys: result && typeof result === 'object' && !Array.isArray(result) ? Object.keys(result) : [],
          hasText: !!(result && typeof result === 'object' && result.text),
          textValue: extractedText ? extractedText.substring(0, 100) : '(empty)',
          textLength: extractedText ? extractedText.length : 0,
          textTrimmedLength: extractedText ? extractedText.trim().length : 0,
          hasChunks: !!(result && typeof result === 'object' && result.chunks),
          chunksLength: result && typeof result === 'object' && Array.isArray(result.chunks) ? result.chunks.length : 0,
          fullResult: result ? JSON.stringify(result, (key, value) => {
            // Handle circular references and large arrays
            if (value instanceof Float32Array || value instanceof Float64Array) {
              return `[TypedArray:${value.length}]`;
            }
            if (typeof value === 'object' && value !== null) {
              if (Array.isArray(value) && value.length > 10) {
                return `[Array:${value.length}]`;
              }
            }
            return value;
          }, 2).substring(0, 1000) : 'null/undefined'
        });
        
        // Log warning if text is empty
        if (!extractedText || extractedText.trim().length === 0) {
          logger.warn(`[Whisper] ⚠️ Whisper returned empty transcript. This could mean:`, {
            possibleCauses: [
              'Audio is too quiet or silent',
              'Audio duration is too short (< 0.5s)',
              'Audio does not contain recognizable speech',
              'Audio format/encoding issue',
              'Model not detecting speech in this audio'
            ],
            audioDuration: `${duration.toFixed(2)}s`,
            audioRMS: rms.toFixed(6),
            audioHasContent: hasAudioContent
          });
        }
        
        return this._extractTranscript(result, startTime);
      } catch (pipelineError) {
        // If pipeline error occurs, log detailed info
        logger.error(`[Whisper] Pipeline error:`, {
          error: pipelineError.message,
          audioDataType: audioData.constructor.name,
          audioDataLength: audioData.length,
          audioDataSample: Array.from(audioData.slice(0, 5)),
          isFloat32Array: audioData instanceof Float32Array,
          stack: pipelineError.stack
        });
        throw pipelineError;
      }
    } catch (error) {
      logger.error(`[Whisper] Transcription error: ${error.message}`);
      
      // Provide helpful error messages
      if (error.message.includes('model') || error.message.includes('load')) {
        throw new Error(`Whisper model error: ${error.message}. Please check your model configuration.`);
      }
      
      if (error.message.includes('audio') || error.message.includes('format')) {
        throw new Error(`Audio processing error: ${error.message}. Please ensure audio is in a supported format.`);
      }
      
      throw new Error(`Whisper transcription failed: ${error.message}`);
    }
  }

  /**
   * Extract transcript from pipeline result
   * @param {*} result - Pipeline result
   * @param {number} startTime - Start timestamp
   * @returns {string} - Transcribed text
   */
  _extractTranscript(result, startTime) {
    const duration = Date.now() - startTime;

    // Extract transcript from result - transformers.js returns { text: "..." } format
    let transcript = '';
    
    if (!result) {
      throw new Error('Whisper pipeline returned null or undefined result');
    }
    
    // Case 1: Direct string result (unlikely but possible)
    if (typeof result === 'string') {
      transcript = result;
    }
    // Case 2: Object with text property (MOST COMMON - confirmed by test)
    else if (result && typeof result === 'object' && !Array.isArray(result)) {
      // PRIMARY: Check for result.text (confirmed format from test)
      if ('text' in result) {
        transcript = result.text;
        // Handle different text types
        if (typeof transcript !== 'string') {
          if (transcript && typeof transcript === 'object' && transcript.text) {
            transcript = transcript.text;
          } else {
            transcript = String(transcript || '');
          }
        }
      }
      // Check for chunks array (alternative format)
      else if (result.chunks && Array.isArray(result.chunks) && result.chunks.length > 0) {
        transcript = result.chunks.map(chunk => {
          if (typeof chunk === 'string') return chunk;
          if (chunk && typeof chunk === 'object') {
            return chunk.text || chunk.transcript || chunk.label || '';
          }
          return '';
        }).filter(t => t).join(' ');
      }
      // Check for other possible properties
      else if (result.transcript) {
        transcript = result.transcript;
      } else if (result.label) {
        transcript = result.label;
      } else if (result.generated_text) {
        transcript = result.generated_text;
      }
    }
    // Case 3: Array format
    else if (Array.isArray(result) && result.length > 0) {
      if (result[0] && typeof result[0] === 'object' && result[0].text) {
        transcript = result[0].text;
      } else if (typeof result[0] === 'string') {
        transcript = result[0];
      } else {
        // Try to extract from all array elements
        transcript = result.map(item => {
          if (typeof item === 'string') return item;
          if (item && item.text) return item.text;
          return '';
        }).filter(t => t).join(' ');
      }
    }

    // Convert to string and trim
    transcript = typeof transcript === 'string' ? transcript : String(transcript || '');
    const trimmedTranscript = transcript.trim();

    // Handle empty transcript (no speech detected)
    if (trimmedTranscript.length === 0) {
      logger.warn(`[Whisper] Empty transcript returned - no speech detected in audio`);
      // Return empty string instead of throwing error - let the pipeline handle it
      // The pipeline service will check for empty transcript and throw appropriate error
      return '';
    }

    if (!isProduction) {
      logger.info(`[Whisper] Transcription completed in ${duration}ms: ${trimmedTranscript.substring(0, 50)}...`);
    }

    return trimmedTranscript;
  }

  /**
   * Get model info
   * @returns {Object} - Model information
   */
  getModelInfo() {
    return {
      modelName: this.modelName,
      modelLoaded: this.modelLoaded,
      chunkLength: this.chunkLength,
      strideLength: this.strideLength
    };
  }
}

module.exports = new WhisperService();
