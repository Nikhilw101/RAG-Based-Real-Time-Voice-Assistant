// ============================================================================
// AUDIO RECORDER UTILITY
// ============================================================================
// 
// This recorder converts audio to WAV format optimized for Local Whisper STT
// Local Whisper supports: WAV, MP3, WebM, OGG, M4A
// Optimal format: WAV 16-bit PCM, Mono, 16kHz (but Local Whisper handles other formats)
//
// ============================================================================

/**
 * Audio Recorder class for recording microphone input
 * Converts to WAV format for optimal Local Whisper compatibility
 */
export class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.isRecording = false;
  }

  /**
   * Request microphone access and initialize recorder
   */
  async initialize() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1, // Mono
          sampleRate: 16000, // 16kHz sample rate
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Create MediaRecorder with MIME type that's widely supported
      const options = {
        mimeType: this.getSupportedMimeType(),
        audioBitsPerSecond: 128000, // 128kbps
      };

      this.mediaRecorder = new MediaRecorder(this.stream, options);
      
      this.audioChunks = [];
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.audioChunks.push(event.data);
          console.log('Audio chunk received:', {
            size: event.data.size,
            totalChunks: this.audioChunks.length,
            totalSize: this.audioChunks.reduce((sum, chunk) => sum + chunk.size, 0)
          });
        }
      };

      return true;
    } catch (error) {
      console.error('Error initializing audio recorder:', error);
      throw new Error('Microphone access denied or not available');
    }
  }

  /**
   * Get supported MIME type for audio recording
   * Prioritizes WebM as it's the most widely supported browser format
   */
  getSupportedMimeType() {
    // Prioritize WebM formats (browser default, widely supported)
    const types = [
      'audio/webm;codecs=opus',  // Best quality WebM
      'audio/webm',              // Standard WebM
      'audio/ogg;codecs=opus',   // OGG Opus
      'audio/mp4',               // MP4/M4A
      'audio/wav',               // WAV (less common in browsers)
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.log('Using MediaRecorder type:', type);
        return type;
      }
    }

    // Fallback to default (browser will choose)
    console.warn('No specific MIME type supported, using browser default');
    return '';
  }

  /**
   * Start recording
   */
  start() {
    if (!this.mediaRecorder) {
      throw new Error('Recorder not initialized. Call initialize() first.');
    }

    if (this.isRecording) {
      return;
    }

    // Clear previous chunks
    this.audioChunks = [];
    
    // Start recording with timeslice to ensure data is captured
    // timeslice: 100ms - ensures we get data chunks regularly
    this.mediaRecorder.start(100);
    this.isRecording = true;
    
    console.log('Recording started:', {
      state: this.mediaRecorder.state,
      mimeType: this.mediaRecorder.mimeType
    });
  }

  /**
   * Stop recording and return audio file
   * @returns {Promise<File>} Recorded audio file
   */
  async stop() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('Recorder not initialized'));
        return;
      }

      if (!this.isRecording) {
        reject(new Error('Not recording'));
        return;
      }

      let stopHandlerCalled = false;
      let timeoutId = null;

      // Set up stop handler FIRST before stopping
      const stopHandler = async () => {
        if (stopHandlerCalled) {
          console.warn('Stop handler already called, ignoring duplicate call');
          return;
        }
        stopHandlerCalled = true;
        
        // Clear timeout if it exists
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        
        this.isRecording = false;
        
        try {
          // Wait to ensure all chunks are collected
          await new Promise(resolve => setTimeout(resolve, 300));
          
          // Request any remaining data if recorder is still active
          if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            try {
              this.mediaRecorder.requestData();
        await new Promise(resolve => setTimeout(resolve, 100));
            } catch (err) {
              console.warn('Error requesting final data:', err);
              // Continue anyway
            }
          }
        
        // Check if we have any audio chunks
        if (this.audioChunks.length === 0) {
          reject(new Error('No audio data recorded. Please check your microphone and try again.'));
          return;
        }
          
          // Calculate total size
          const totalSize = this.audioChunks.reduce((sum, chunk) => sum + chunk.size, 0);
          if (totalSize === 0) {
            reject(new Error('Audio chunks are empty. Please try recording again.'));
          return;
        }

        // Create blob from chunks
        const audioBlob = new Blob(this.audioChunks, {
          type: this.mediaRecorder.mimeType || 'audio/webm',
        });

        // Log audio info for debugging
          console.log('📹 Audio recorded:', {
          size: audioBlob.size,
          type: audioBlob.type,
          chunks: this.audioChunks.length,
            mimeType: this.mediaRecorder.mimeType,
            sizeKB: (audioBlob.size / 1024).toFixed(2) + ' KB'
          });

          // Validate audio blob before conversion
          if (audioBlob.size < 44) {
            reject(new Error('Audio buffer is too small or invalid. Please record again and ensure you speak clearly.'));
          return;
        }

          if (audioBlob.size === 0) {
            reject(new Error('Audio recording is empty. Please check your microphone and try again.'));
            return;
          }

          // Convert to WAV format (Local Whisper works best with WAV/PCM)
        try {
          const audioFile = await this.convertToWavIfNeeded(audioBlob);
            
            // Final validation
            if (!audioFile || audioFile.size < 44) {
              reject(new Error('Audio conversion produced invalid file. Please try again.'));
              return;
            }
            
            // Additional validation: ensure it's actually a WAV file
            if (!audioFile.type.includes('wav') && !audioFile.name.endsWith('.wav')) {
              reject(new Error('Audio conversion failed to produce WAV format. Please try again.'));
              return;
            }
            
            console.log('✅ Audio file ready for Local Whisper:', {
              name: audioFile.name,
              type: audioFile.type,
              size: audioFile.size,
              sizeKB: (audioFile.size / 1024).toFixed(2) + ' KB',
              format: '16-bit PCM WAV'
            });
            
          resolve(audioFile);
          } catch (conversionError) {
            console.error('❌ Audio conversion failed:', conversionError);
            
            // If conversion fails, try sending original format as last resort
            console.warn('⚠️ Attempting to use original format as fallback:', audioBlob.type);
            
            const fileName = `recording_${Date.now()}.${this.getFileExtension()}`;
            const fallbackFile = new File([audioBlob], fileName, {
              type: audioBlob.type || 'audio/webm',
            });
            
            // Validate fallback file
            if (fallbackFile.size < 44) {
              reject(new Error(`Audio conversion failed and original format is too small (${fallbackFile.size} bytes). Please try recording again.`));
              return;
            }
            
            console.warn('⚠️ Using original format (may not work optimally with Local Whisper):', {
              type: fallbackFile.type,
              size: fallbackFile.size
            });
            
            resolve(fallbackFile);
          }
        } catch (error) {
          console.error('Error in stop handler:', error);
          reject(error);
        }
      };

      // Set up error handler
      const errorHandler = (event) => {
        console.error('MediaRecorder error:', event.error);
        if (!stopHandlerCalled) {
          reject(new Error('Recording error: ' + (event.error?.message || 'Unknown error')));
        }
      };

      // Attach handlers
      this.mediaRecorder.onstop = stopHandler;
      this.mediaRecorder.onerror = errorHandler;

      // Request data before stopping
      if (this.mediaRecorder.state === 'recording') {
        try {
          this.mediaRecorder.requestData();
        } catch (err) {
          console.warn('Error requesting data before stop:', err);
        }
      }

      // Stop recording
      try {
      if (this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.stop();
        } else if (this.mediaRecorder.state === 'paused') {
          this.mediaRecorder.stop();
        } else {
          // Already stopped, trigger handler manually
          console.warn('MediaRecorder already stopped, triggering handler');
          stopHandler();
        }
      } catch (err) {
        console.error('Error stopping MediaRecorder:', err);
        reject(new Error('Failed to stop recording: ' + err.message));
        return;
      }

      // Safety timeout - if stop handler doesn't fire within 2 seconds, reject
      timeoutId = setTimeout(() => {
        if (!stopHandlerCalled) {
          console.error('Stop handler timeout - MediaRecorder state:', this.mediaRecorder?.state);
          reject(new Error('Recording stop timeout. Please try again.'));
        }
      }, 2000);
    });
  }

  /**
   * Resample audio buffer to target sample rate
   * @param {AudioBuffer} audioBuffer - Source audio buffer
   * @param {number} targetSampleRate - Target sample rate (default: 16000)
   * @returns {Promise<AudioBuffer>} Resampled audio buffer
   */
  async resampleAudioBuffer(audioBuffer, targetSampleRate = 16000) {
    if (audioBuffer.sampleRate === targetSampleRate) {
      return audioBuffer;
    }

    // Use OfflineAudioContext for high-quality resampling
    if (typeof OfflineAudioContext !== 'undefined') {
      try {
        const ratio = audioBuffer.sampleRate / targetSampleRate;
        const newLength = Math.round(audioBuffer.length / ratio);
        const offlineContext = new OfflineAudioContext(
          audioBuffer.numberOfChannels,
          newLength,
          targetSampleRate
        );
        const source = offlineContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(offlineContext.destination);
        source.start(0);
        return await offlineContext.startRendering();
      } catch (error) {
        console.warn('OfflineAudioContext resampling failed, using original sample rate:', error);
        // If resampling fails, use original (Local Whisper handles resampling automatically)
        return audioBuffer;
      }
    } else {
      console.warn('OfflineAudioContext not available, using original sample rate');
      // Fallback: use original sample rate (Local Whisper handles resampling automatically)
      return audioBuffer;
    }
  }

  /**
   * Calculate RMS (Root Mean Square) to detect if audio contains actual sound
   * @param {AudioBuffer} audioBuffer - Audio buffer to analyze
   * @returns {Object} RMS analysis result
   */
  analyzeAudioLevel(audioBuffer) {
    const channelData = audioBuffer.getChannelData(0); // Use first channel (should be mono after conversion)
    const length = channelData.length;
    
    if (length === 0) {
      return { rms: 0, maxAmplitude: 0, hasSound: false, isSilent: true };
    }
    
    // Calculate RMS (Root Mean Square) - measures average power
    let sumSquares = 0;
    let maxAmplitude = 0;
    
    for (let i = 0; i < length; i++) {
      const sample = Math.abs(channelData[i]);
      sumSquares += sample * sample;
      maxAmplitude = Math.max(maxAmplitude, sample);
    }
    
    const rms = Math.sqrt(sumSquares / length);
    
    // Threshold: RMS > 0.01 (1% of max amplitude) indicates actual sound
    // This is a conservative threshold that should catch most speech
    // Very quiet speech might have RMS around 0.01-0.05
    // Normal speech is typically 0.05-0.3
    // Silence is typically < 0.01
    const hasSound = rms > 0.01;
    const isSilent = rms <= 0.01;
    
    return {
      rms: rms,
      maxAmplitude: maxAmplitude,
      hasSound: hasSound,
      isSilent: isSilent,
      rmsPercent: (rms * 100).toFixed(2) + '%'
    };
  }

  /**
   * Convert multi-channel audio to mono
   * @param {AudioBuffer} audioBuffer - Source audio buffer
   * @returns {AudioBuffer} Mono audio buffer
   */
  convertToMono(audioBuffer) {
    if (audioBuffer.numberOfChannels === 1) {
      return audioBuffer;
    }

    // Create AudioContext to create new AudioBuffer
    // Note: We need to keep the context alive until the buffer is fully created
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    let monoBuffer;
    
    try {
      monoBuffer = audioContext.createBuffer(
        1, // numberOfChannels
        audioBuffer.length,
        audioBuffer.sampleRate
      );

      const monoData = monoBuffer.getChannelData(0);
      const numChannels = audioBuffer.numberOfChannels;

      // Average all channels to create mono
      for (let i = 0; i < audioBuffer.length; i++) {
        let sum = 0;
        for (let channel = 0; channel < numChannels; channel++) {
          sum += audioBuffer.getChannelData(channel)[i];
        }
        monoData[i] = sum / numChannels;
      }

      // AudioBuffer is now independent of AudioContext, safe to close
      // Close context asynchronously to avoid blocking
      setTimeout(() => {
        if (audioContext && audioContext.state !== 'closed') {
          audioContext.close().catch(err => {
            console.warn('Failed to close mono conversion context:', err);
          });
        }
      }, 0);
    } catch (error) {
      // Ensure context is closed even on error
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close().catch(() => {});
      }
      throw error;
    }

    return monoBuffer;
  }

  /**
   * Convert audio blob to WAV format if needed
   * @param {Blob} audioBlob - Original audio blob
   * @returns {Promise<File>} WAV audio file
   */
  async convertToWavIfNeeded(audioBlob) {
    // Always convert to WAV for optimal compatibility with Local Whisper
    // Even if it's already WAV, we'll reprocess to ensure it's valid
    // Note: Local Whisper supports multiple formats, but WAV is most reliable
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      
      // Validate array buffer is not empty
      if (arrayBuffer.byteLength === 0) {
        throw new Error('Audio data is empty');
      }
      
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      let audioBuffer;
      
      try {
        audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        // Validate audio buffer
        if (!audioBuffer || audioBuffer.length === 0) {
          throw new Error('Decoded audio buffer is empty');
        }
        
        if (audioBuffer.duration === 0) {
          throw new Error('Audio duration is zero');
        }
        
        console.log('Original audio:', {
          sampleRate: audioBuffer.sampleRate,
          channels: audioBuffer.numberOfChannels,
          length: audioBuffer.length,
          duration: audioBuffer.duration.toFixed(2) + 's'
        });
        
        // Convert to mono (Local Whisper works best with mono)
        audioBuffer = this.convertToMono(audioBuffer);
        
        // Resample to 16kHz (optimal for Local Whisper)
        // If resampling fails, we'll use original rate (Local Whisper handles resampling automatically)
        try {
          audioBuffer = await this.resampleAudioBuffer(audioBuffer, 16000);
        } catch (resampleError) {
          console.warn('Resampling failed, using original sample rate:', resampleError);
          // Continue with original sample rate - Local Whisper handles resampling automatically
        }
        
        // CRITICAL: Check audio duration (Whisper needs at least 0.5 seconds)
        const audioDuration = audioBuffer.duration;
        if (audioDuration < 0.5) {
          throw new Error(`Audio recording is too short (${audioDuration.toFixed(2)}s). Please record for at least 0.5 seconds. Speak clearly and hold the button longer.`);
        }
        
        // CRITICAL: Check if audio contains actual sound (not silence)
        // This prevents sending silent audio that will fail Whisper processing
        // Using a slightly higher threshold (0.02) to ensure audio is loud enough for Whisper
        const audioAnalysis = this.analyzeAudioLevel(audioBuffer);
        const whisperMinRMS = 0.02; // Minimum RMS for Whisper to detect speech reliably
        const isLoudEnough = audioAnalysis.rms >= whisperMinRMS;
        
        console.log('🔊 Audio level analysis:', {
          duration: `${audioDuration.toFixed(2)}s`,
          rms: audioAnalysis.rms.toFixed(4),
          rmsPercent: audioAnalysis.rmsPercent,
          maxAmplitude: audioAnalysis.maxAmplitude.toFixed(4),
          hasSound: audioAnalysis.hasSound,
          isSilent: audioAnalysis.isSilent,
          whisperMinRMS: whisperMinRMS,
          isLoudEnough: isLoudEnough,
          threshold: '0.01 (basic sound detection) / 0.02 (Whisper minimum)',
          note: isLoudEnough ? '✅ Audio is loud enough for Whisper' : '⚠️ Audio may be too quiet for Whisper',
          backendNote: 'If backend reports "no speech detected" despite good RMS, check backend audio decoding and Whisper configuration'
        });
        
        if (audioAnalysis.isSilent) {
          throw new Error('Audio recording appears to be silent. Please speak clearly into your microphone and ensure it is working properly.');
        }
        
        if (!isLoudEnough) {
          console.warn('⚠️ Audio RMS is below Whisper minimum threshold. Speech may not be detected.');
          // Don't throw - let Whisper try, but log warning
        }
      } finally {
        // Close audio context to free resources
        // AudioBuffer is independent of AudioContext once created, so safe to close
        if (audioContext && audioContext.state !== 'closed') {
          audioContext.close().catch(err => {
            console.warn('Failed to close audio context:', err);
          });
        }
      }
      
      console.log('Processed audio:', {
        sampleRate: audioBuffer.sampleRate,
        channels: audioBuffer.numberOfChannels,
        length: audioBuffer.length,
        duration: audioBuffer.duration.toFixed(2) + 's',
        expectedWavSize: (44 + (audioBuffer.length * audioBuffer.numberOfChannels * 2)).toFixed(0) + ' bytes'
      });
      
      // Convert to WAV
      const wavBlob = this.audioBufferToWav(audioBuffer);
      
      // Validate WAV blob
      if (!wavBlob || wavBlob.size === 0) {
        throw new Error('WAV conversion produced empty file');
      }
      
      // Ensure minimum size (WAV header is 44 bytes)
      if (wavBlob.size < 44) {
        throw new Error('WAV file too small (invalid)');
      }
      
      // CRITICAL: Verify WAV file contains non-zero audio data
      // This ensures the file isn't just a header with silent data
      try {
        const wavArrayBuffer = await wavBlob.arrayBuffer();
        const wavView = new DataView(wavArrayBuffer);
        
        // Check data chunk (starts at offset 36, size at offset 40)
        const dataChunkSize = wavView.getUint32(40, true);
        if (dataChunkSize === 0) {
          throw new Error('WAV file contains no audio data');
        }
        
        // Check if audio data contains non-zero samples (skip header, check first 1000 samples)
        let hasNonZeroSamples = false;
        const samplesToCheck = Math.min(1000, Math.floor(dataChunkSize / 2)); // Check up to 1000 samples
        for (let i = 0; i < samplesToCheck; i++) {
          const sampleOffset = 44 + (i * 2); // Each sample is 2 bytes (16-bit)
          if (sampleOffset + 1 < wavArrayBuffer.byteLength) {
            const sample = wavView.getInt16(sampleOffset, true);
            if (sample !== 0) {
              hasNonZeroSamples = true;
              break;
            }
          }
        }
        
        if (!hasNonZeroSamples) {
          console.warn('⚠️ WAV file appears to contain only zero samples (silence)');
          // Don't throw here - let the RMS check handle it, but log for debugging
        }
      } catch (wavCheckError) {
        console.warn('⚠️ WAV data validation check failed (non-critical):', wavCheckError);
        // Continue - the RMS check will catch silent audio
      }
      
      // Validate WAV header by reading first few bytes
      let riff = '';
      let wave = '';
      let headerValid = false;
      
      try {
        const headerArray = await wavBlob.slice(0, 12).arrayBuffer();
        riff = String.fromCharCode(...new Uint8Array(headerArray.slice(0, 4)));
        wave = String.fromCharCode(...new Uint8Array(headerArray.slice(8, 12)));
        
        if (riff !== 'RIFF' || wave !== 'WAVE') {
          console.error('❌ Invalid WAV header:', { 
            riff, 
            wave,
            headerBytes: Array.from(new Uint8Array(headerArray))
          });
          throw new Error('WAV conversion produced invalid file header');
        }
        
        headerValid = true;
        
        // Also verify the file size in RIFF header matches actual size
        const fileSizeInHeader = new DataView(headerArray).getUint32(4, true);
        const expectedFileSize = wavBlob.size - 8; // File size minus 8 bytes (RIFF + size fields)
        
        if (Math.abs(fileSizeInHeader - expectedFileSize) > 1) {
          console.warn('⚠️ WAV file size mismatch in header:', {
            headerSize: fileSizeInHeader,
            expectedSize: expectedFileSize,
            actualFileSize: wavBlob.size
          });
          // Don't throw - this is a warning, file might still work
        }
      } catch (headerError) {
        console.error('❌ WAV header validation failed:', headerError);
        throw new Error('WAV file header validation failed: ' + headerError.message);
      }
      
      // Verify WAV file can be decoded (basic validation)
      const testContext = new (window.AudioContext || window.webkitAudioContext)();
      try {
        const testArrayBuffer = await wavBlob.arrayBuffer();
        // decodeAudioData expects the full ArrayBuffer, not a slice
        const testBuffer = await testContext.decodeAudioData(testArrayBuffer);
        
        if (!testBuffer || testBuffer.length === 0) {
          throw new Error('WAV file cannot be decoded - invalid audio data');
        }
        
        console.log('✅ WAV file validation passed - file is decodable');
      } catch (decodeError) {
        console.error('❌ WAV file decode test failed:', decodeError);
        // Don't throw - let backend handle it, but log the issue
        console.warn('⚠️ WAV file may have issues, but sending anyway');
      } finally {
        // Always close the test context
        if (testContext && testContext.state !== 'closed') {
          testContext.close().catch(err => {
            console.warn('Failed to close test audio context:', err);
          });
        }
      }
      
      const fileName = `recording_${Date.now()}.wav`;
      
      // Create File object with explicit WAV MIME type
      const wavFile = new File([wavBlob], fileName, { 
        type: 'audio/wav',
        lastModified: Date.now()
      });
      
      // Verify the File object is valid
      if (!(wavFile instanceof File)) {
        throw new Error('Failed to create valid File object');
      }
      
      // Verify file size matches blob size
      if (wavFile.size !== wavBlob.size) {
        console.warn('⚠️ File size mismatch:', {
          blobSize: wavBlob.size,
          fileSize: wavFile.size
        });
      }
      
      console.log('✅ Converted audio to WAV:', {
        originalSize: audioBlob.size,
        originalType: audioBlob.type,
        wavSize: wavBlob.size,
        fileSize: wavFile.size,
        fileName: wavFile.name,
        fileType: wavFile.type,
        duration: audioBuffer.duration.toFixed(2) + 's',
        sampleRate: audioBuffer.sampleRate,
        channels: audioBuffer.numberOfChannels,
        format: '16-bit PCM, Mono, 16kHz',
        headerValid: headerValid,
        isFile: wavFile instanceof File,
        isBlob: wavFile instanceof Blob
      });
      
      return wavFile;
    } catch (error) {
      console.error('WAV conversion failed:', error);
      throw error; // Don't fallback - we need valid WAV for Local Whisper
    }
  }

  /**
   * Convert AudioBuffer to WAV Blob
   * @param {AudioBuffer} audioBuffer - Audio buffer to convert
   * @returns {Blob} WAV blob
   */
  audioBufferToWav(audioBuffer) {
    const length = audioBuffer.length;
    const numberOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const bytesPerSample = 2; // 16-bit
    const blockAlign = numberOfChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // WAV header
    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // Calculate file structure:
    // - RIFF header: 12 bytes (4 "RIFF" + 4 size + 4 "WAVE")
    // - fmt chunk: 24 bytes (4 "fmt " + 4 size + 16 fmt data)
    // - data chunk: 8 + dataSize bytes (4 "data" + 4 size + dataSize data)
    // Total file size: 12 + 24 + 8 + dataSize = 44 + dataSize
    // RIFF chunk size (field at offset 4): file size - 8 = (44 + dataSize) - 8 = 36 + dataSize
    
    const totalFileSize = 44 + dataSize;
    const riffChunkSize = totalFileSize - 8; // RIFF chunk size excludes the 8-byte RIFF header
    
    // RIFF header
    writeString(0, 'RIFF');
    view.setUint32(4, riffChunkSize, true); // RIFF chunk size (file size - 8)
    writeString(8, 'WAVE');
    
    // fmt chunk (must be exactly 16 bytes for PCM)
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // fmt chunk size (always 16 for PCM)
    view.setUint16(20, 1, true); // Audio format (1 = PCM, uncompressed)
    view.setUint16(22, numberOfChannels, true); // Number of channels
    view.setUint32(24, sampleRate, true); // Sample rate
    view.setUint32(28, byteRate, true); // Byte rate (sampleRate * channels * bytesPerSample)
    view.setUint16(32, blockAlign, true); // Block align (channels * bytesPerSample)
    view.setUint16(34, 16, true); // Bits per sample (16-bit)
    
    // data chunk
    writeString(36, 'data');
    view.setUint32(40, dataSize, true); // Data chunk size

    // Convert audio data to 16-bit PCM
    // Standard conversion: float [-1.0, 1.0] -> int16 [-32768, 32767]
    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        // Get sample value (already in [-1, 1] range from AudioBuffer)
        let sample = audioBuffer.getChannelData(channel)[i];
        
        // Clamp to valid range (safety check)
        sample = Math.max(-1, Math.min(1, sample));
        
        // Convert to 16-bit signed integer
        // Standard PCM conversion: float [-1.0, 1.0] -> int16 [-32768, 32767]
        // Use industry-standard conversion: scale by 32768 and clamp
        let int16;
        
        // Clamp sample to valid range first
        sample = Math.max(-1.0, Math.min(1.0, sample));
        
        // Standard PCM conversion formula:
        // For positive values: use 32767 to get max 32767
        // For negative values: use 32768 to get min -32768
        // Use Math.round for proper quantization
        if (sample >= 1.0) {
          int16 = 32767; // Max positive value
        } else if (sample <= -1.0) {
          int16 = -32768; // Min negative value
        } else if (sample >= 0) {
          // Positive values: scale by 32767
          int16 = Math.round(sample * 32767);
        } else {
          // Negative values: scale by 32768 to get full range including -32768
          int16 = Math.round(sample * 32768);
        }
        
        // Final safety clamp (shouldn't be needed, but ensures validity)
        int16 = Math.max(-32768, Math.min(32767, int16));
        
        view.setInt16(offset, int16, true); // little-endian
        offset += 2;
      }
    }
    
    // Verify we wrote the correct amount of data
    const expectedOffset = 44 + dataSize;
    if (offset !== expectedOffset) {
      console.error('❌ WAV data size mismatch:', {
        expected: expectedOffset,
        actual: offset,
        length,
        channels: numberOfChannels,
        dataSize,
        difference: offset - expectedOffset
      });
      // This is a critical error - the file will be invalid
      throw new Error(`WAV encoding error: wrote ${offset} bytes, expected ${expectedOffset}`);
    }

    // Verify buffer size matches expected
    if (buffer.byteLength !== expectedOffset) {
      console.error('❌ WAV buffer size mismatch:', {
        expected: expectedOffset,
        actual: buffer.byteLength
      });
      throw new Error(`WAV buffer size error: ${buffer.byteLength} bytes, expected ${expectedOffset}`);
    }

    // Log WAV file structure for debugging
    console.log('📊 WAV file structure:', {
      totalSize: buffer.byteLength,
      headerSize: 44,
      dataSize: dataSize,
      sampleRate: sampleRate,
      channels: numberOfChannels,
      bitsPerSample: 16,
      duration: (length / sampleRate).toFixed(2) + 's',
      format: 'PCM, uncompressed'
    });

    // Verify Local Whisper optimal format requirements
    const whisperOptimal = 
      numberOfChannels === 1 &&           // Mono (optimal)
      sampleRate === 16000 &&             // 16kHz (optimal)
      buffer.byteLength > 44;             // Valid WAV file
    
    if (whisperOptimal) {
      console.log('✅ Local Whisper Format Check:', {
        format: 'WAV 16-bit PCM',
        channels: `${numberOfChannels} (mono)`,
        sampleRate: `${sampleRate} Hz`,
        encoding: 'Little-endian',
        base64Conversion: 'No (binary File)',
        status: 'OPTIMAL ✅',
        note: 'Local Whisper supports multiple formats, but WAV 16kHz mono is optimal'
      });
    } else {
      console.log('ℹ️ Local Whisper Format Info:', {
        format: 'WAV 16-bit PCM',
        channels: numberOfChannels,
        sampleRate: sampleRate,
        optimalChannels: 1,
        optimalSampleRate: 16000,
        status: 'ACCEPTABLE',
        note: 'Local Whisper will handle format conversion automatically'
      });
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Get file extension based on MIME type
   */
  getFileExtension() {
    if (!this.mediaRecorder) return 'webm';
    
    const mimeType = this.mediaRecorder.mimeType || '';
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('ogg')) return 'ogg';
    if (mimeType.includes('mp4')) return 'm4a';
    if (mimeType.includes('wav')) return 'wav';
    return 'webm';
  }

  /**
   * Stop all tracks and release resources
   */
  cleanup() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
  }

  /**
   * Check if recording is active
   */
  getRecordingState() {
    return this.isRecording;
  }
}

/**
 * Create and initialize a new AudioRecorder instance
 */
export const createAudioRecorder = async () => {
  const recorder = new AudioRecorder();
  await recorder.initialize();
  return recorder;
};

export default AudioRecorder;

