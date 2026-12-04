// ============================================================================
// API CONFIGURATION
// ============================================================================
//
// The backend handles Speech-to-Text (Groq Whisper), the vector RAG lookup,
// and Text-to-Speech (ElevenLabs).
//
// Requests use the current origin by default, so the same build works on
// Netlify (static site + /api routes on one domain) and locally through the
// Vite dev proxy. Set VITE_API_BASE_URL only when the API lives elsewhere.
//
// ============================================================================

import axios from 'axios';
import { API_BASE_URL } from '../config/env';

// Base URL for API endpoints. Empty string means "same origin" on the web;
// the packaged mobile app resolves this to the deployed Netlify API.
const BASE_URL = API_BASE_URL;

// API Endpoints
export const API_ENDPOINTS = {
  // Voice Processing (Complete Voice-to-Voice)
  VOICE_PROCESS: `${BASE_URL}/api/voice/process`,
  
  // Text Processing (Text-to-Voice, Skip STT)
  TEXT_PROCESS: `${BASE_URL}/api/voice/text`,
  
  // Health Check
  HEALTH: `${BASE_URL}/api/voice/health`,
  
  // Root endpoint
  ROOT: `${BASE_URL}/`,
};

// ============================================================================
// API HELPER FUNCTIONS
// ============================================================================

/**
 * Handle API errors according to backend documentation
 * Includes user-friendly error messages for audio-related errors
 */
const handleError = (error) => {
  if (error.response) {
    // Server responded with error
    const errorMessage = error.response.data?.error || error.response.data?.message || 'Unknown error';
    
    // Handle specific audio-related error messages with user-friendly text
    let userFriendlyMessage = errorMessage;
    
    if (errorMessage.toLowerCase().includes('audio format may be corrupted or unsupported')) {
      userFriendlyMessage = 'Audio format issue detected. Please try recording again. If the problem persists, check your browser\'s audio recording support.';
    } else if (errorMessage.toLowerCase().includes('audio buffer is too small or invalid')) {
      userFriendlyMessage = 'Audio recording is too short or empty. Please speak clearly and hold the button longer (at least 1 second).';
    } else if (errorMessage.toLowerCase().includes('failed to decode base64 audio')) {
      userFriendlyMessage = 'Audio encoding error. Please try recording again.';
    } else if (errorMessage.toLowerCase().includes('corrupt or unsupported data')) {
      userFriendlyMessage = 'Audio format not supported. Please try recording again. Make sure your microphone is working properly.';
    } else if (errorMessage.toLowerCase().includes('no speech detected')) {
      // Backend detected no speech even though frontend validated audio has sound
      // This could indicate backend audio processing issue or audio quality problem
      userFriendlyMessage = 'Backend could not detect speech in audio. The audio file appears valid, but speech recognition failed. Please try speaking more clearly, closer to the microphone, or check if the backend Whisper model is configured correctly.';
        } else if (errorMessage.toLowerCase().includes('whisper') || errorMessage.toLowerCase().includes('transcription failed')) {
          userFriendlyMessage = 'Speech recognition error: ' + errorMessage;
        } else if (errorMessage.toLowerCase().includes('no transcript returned') || errorMessage.toLowerCase().includes('no transcript')) {
          userFriendlyMessage = 'No speech detected in audio. Please speak clearly into your microphone and try again. Make sure your microphone is working and not muted.';
        } else if (errorMessage.toLowerCase().includes('silent') || errorMessage.toLowerCase().includes('appears to be silent')) {
          userFriendlyMessage = 'Audio recording appears to be silent. Please speak clearly into your microphone and ensure it is working properly.';
        }
    
    if (error.response.status === 400) {
      throw new Error(userFriendlyMessage);
    }
    if (error.response.status === 401) {
      throw new Error(errorMessage || 'Invalid API key. Please check your configuration.');
    }
    if (error.response.status === 429) {
      throw new Error(errorMessage || 'Rate limit exceeded. Please try again later.');
    }
    if (error.response.status === 500) {
      throw new Error(userFriendlyMessage || 'Server error. Please try again later.');
    }
    
    throw new Error(userFriendlyMessage || `Server error: ${error.response.status}`);
  } else if (error.request) {
    // Request made but no response
    throw new Error('Failed to connect to backend. Please ensure the backend server is running at ' + BASE_URL);
  } else {
    // Error setting up request
    throw new Error(error.message || 'Network error. Please check your connection.');
  }
};

/**
 * Convert base64 to Blob
 */
const base64ToBlob = (base64, mimeType = 'audio/mpeg') => {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
};

/**
 * Process voice input through complete pipeline (Local Whisper STT → RAG → TTS)
 * @param {File} audioFile - Audio file (WAV, MP3, WebM, OGG, M4A)
 * @returns {Promise<Object>} Pipeline result
 */
export const processVoice = async (audioFile) => {
  // Validate file exists
  if (!audioFile || !(audioFile instanceof File)) {
    throw new Error('Audio file is required');
  }

  // Validate file size - minimum 44 bytes (WAV header size)
  if (audioFile.size < 44) {
    throw new Error('Audio file is too small or invalid. Please record again and ensure you speak clearly.');
  }

  // Validate file size (10MB limit)
  if (audioFile.size > 10 * 1024 * 1024) {
    throw new Error('Audio file too large. Maximum size is 10MB.');
  }

  // Validate file type - supported formats
  // Note: Browsers may include codec parameters (e.g., "audio/webm;codecs=opus")
  const allowedBaseTypes = [
    'audio/wav',
    'audio/mpeg',
    'audio/mp3',
    'audio/webm',
    'audio/ogg',
    'audio/m4a',
    'audio/x-m4a'
  ];
  
  // Check if type is supported (also allow empty type as some browsers don't set it)
  if (audioFile.type) {
    const baseType = audioFile.type.split(';')[0].trim(); // Remove codec parameters
    if (!allowedBaseTypes.includes(baseType)) {
      throw new Error(`Invalid audio file type: ${audioFile.type}. Supported: wav, mp3, webm, ogg, m4a`);
    }
  }

  // Additional validation: ensure file is not empty
  if (audioFile.size === 0) {
    throw new Error('Audio file is empty. Please record again and ensure your microphone is working.');
  }

  try {
    // Log file details before sending
    console.log('📤 Sending audio to backend:', {
      name: audioFile.name,
      type: audioFile.type,
      size: audioFile.size,
      sizeKB: (audioFile.size / 1024).toFixed(2) + ' KB',
      lastModified: audioFile.lastModified
    });
    
    // Verify file is actually a File object
    if (!(audioFile instanceof File) && !(audioFile instanceof Blob)) {
      throw new Error('Invalid file object. Expected File or Blob.');
    }
    
    // Verify it's a WAV file
    if (!audioFile.type.includes('wav') && !audioFile.name.endsWith('.wav')) {
      console.warn('⚠️ Warning: File may not be WAV format:', {
        type: audioFile.type,
        name: audioFile.name
      });
  }
  
  const formData = new FormData();
    // Ensure filename has .wav extension for backend compatibility
    const fileName = audioFile.name || `recording_${Date.now()}.wav`;
    const finalFileName = fileName.endsWith('.wav') ? fileName : `${fileName}.wav`;
    
    formData.append('audio', audioFile, finalFileName);

    // Verify the file is actually a File/Blob before sending
    if (!(audioFile instanceof File) && !(audioFile instanceof Blob)) {
      throw new Error('Invalid file object. Expected File or Blob instance.');
    }

    // Verify file can be read as ArrayBuffer (for backend compatibility)
    try {
      const testArrayBuffer = await audioFile.arrayBuffer();
      if (!testArrayBuffer || testArrayBuffer.byteLength === 0) {
        throw new Error('File cannot be read as ArrayBuffer');
      }
      console.log('✅ File ArrayBuffer verification:', {
        byteLength: testArrayBuffer.byteLength,
        canBeRead: true
      });
    } catch (bufferError) {
      console.error('❌ File ArrayBuffer verification failed:', bufferError);
      throw new Error('File cannot be read properly. Please try recording again.');
    }

    // Log FormData contents (for debugging)
    console.log('📦 FormData prepared:', {
      hasAudio: formData.has('audio'),
      endpoint: API_ENDPOINTS.VOICE_PROCESS,
      encoding: 'multipart/form-data (binary, NOT base64)',
      transferFormat: 'Binary File Object',
      fileName: finalFileName,
      fileType: audioFile.type || 'audio/wav',
      fileSize: audioFile.size,
      isFile: audioFile instanceof File,
      isBlob: audioFile instanceof Blob,
      note: 'Backend should decode this Buffer to Float32Array using Node.js-compatible library (wav-decoder)'
    });

    const response = await axios.post(API_ENDPOINTS.VOICE_PROCESS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 60000, // 60 seconds
      maxContentLength: 50 * 1024 * 1024, // 50MB max response
      maxBodyLength: 10 * 1024 * 1024, // 10MB max request
      // Ensure axios doesn't modify the FormData
      transformRequest: [(data) => data] // Pass FormData as-is
    });
    
    console.log('✅ [API] Backend response received:', {
      success: response.data.success,
      hasData: !!response.data.data,
      hasTranscription: !!response.data.data?.transcribedText,
      hasResponse: !!response.data.data?.response,
      hasAudio: !!response.data.data?.audio,
      language: response.data.data?.language || 'en',
      pipeline: response.data.data?.pipeline || {}
    });
    
    // Log pipeline information
    if (response.data.data?.pipeline) {
      console.log('🎯 [API] Pipeline Status:', {
        whisper: response.data.data.pipeline.whisper,
        gemini: response.data.data.pipeline.gemini,
        elevenlabs: response.data.data.pipeline.elevenlabs,
        audioSource: response.data.data.pipeline.audioSource || 'ElevenLabs API (Free Tier)'
      });
    }
    
    // According to docs, response format: { success: true, data: {...} }
    if (!response.data.success) {
      throw new Error(response.data.error || 'Voice processing failed');
    }
    
    // Validate response data structure
    if (!response.data.data) {
      throw new Error('Invalid response format: missing data field');
    }
    
    const data = response.data.data;

    // Log audio source information
    console.log('🔊 [API] Audio Response Details:', {
      audioSize: data.audio ? `${(atob(data.audio).length / 1024).toFixed(2)} KB` : 'N/A',
      audioFormat: data.audioFormat || 'audio/mpeg',
      audioSource: data.pipeline?.audioSource || 'ElevenLabs API (Free Tier)',
      language: data.language || 'en',
      hasAudio: !!data.audio
    });

    // Return data with expected fields according to docs
    return {
      transcribedText: data.transcribedText || '',
      response: data.response || '',
      audio: data.audio || '',
      audioFormat: data.audioFormat || 'audio/mpeg',
      ttsError: data.ttsError || null,
      language: data.language || 'en',
      pipeline: data.pipeline || {}
    };
  } catch (error) {
    console.error('❌ Voice processing error:', error);
    
    // Log detailed error information for debugging
    if (error.response) {
      const errorData = error.response.data;
      const errorMessage = errorData?.error || errorData?.message || JSON.stringify(errorData);
      
      console.error('❌ Backend error response:', {
        status: error.response.status,
        statusText: error.response.statusText,
        error: errorMessage,
        fullData: errorData,
        contentType: error.response.headers?.['content-type']
      });
      
      // Log the actual error message clearly
      console.error('🔴 Backend Error Message:', errorMessage);
      console.error('🔴 Full Error Data:', JSON.stringify(errorData, null, 2));
    } else if (error.request) {
      console.error('No response from backend:', error.request);
    } else {
      console.error('Error details:', error.message, error.stack);
    }
    
    handleError(error);
  }
};

/**
 * Process text input through pipeline (skips STT, faster)
 * @param {string} text - Text query
 * @returns {Promise<Object>} Pipeline result
 */
export const processText = async (text) => {
  // Validate required parameter according to docs
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    throw new Error('Text input is required');
  }
  
  try {
    const response = await axios.post(
      API_ENDPOINTS.TEXT_PROCESS,
      { text: text.trim() },
      {
      headers: {
          'Content-Type': 'application/json'
        },
        timeout: 60000 // 60 seconds
      }
    );
    
    // According to docs, response format: { success: true, data: {...} }
    if (!response.data.success) {
      throw new Error(response.data.error || 'Text processing failed');
    }
    
    // Validate response data structure
    if (!response.data.data) {
      throw new Error('Invalid response format: missing data field');
    }
    
    const data = response.data.data;

    // Return data with expected fields according to docs
    return {
      response: data.response || '',
      audio: data.audio || '',
      audioFormat: data.audioFormat || 'audio/mpeg',
      ttsError: data.ttsError || null,
    };
  } catch (error) {
    console.error('Text processing error:', error);
    handleError(error);
  }
};

/**
 * Health check
 * @returns {Promise<Object>} Health status
 */
export const checkHealth = async () => {
  try {
    const response = await axios.get(API_ENDPOINTS.HEALTH, {
      timeout: 5000 // 5 seconds
    });

    // According to docs, health response format: { success: true, status: "healthy", services: {...}, timestamp: "..." }
    if (!response.data.success) {
      throw new Error(response.data.error || 'Health check failed');
    }
    
    return {
      success: response.data.success,
      status: response.data.status || 'healthy',
      services: response.data.services || {},
      timestamp: response.data.timestamp || new Date().toISOString(),
    };
  } catch (error) {
    console.error('Health check error:', error);
    handleError(error);
  }
};

/**
 * Get API info from root endpoint
 * @returns {Promise<Object>} API information
 */
export const getAPIInfo = async () => {
  try {
    const response = await axios.get(API_ENDPOINTS.ROOT, {
      timeout: 5000
    });
    return response.data;
  } catch (error) {
    console.error('API info error:', error);
    handleError(error);
  }
};

// ============================================================================
// API SERVICE OBJECT
// ============================================================================

export const api = {
  // Voice processing (Local Whisper STT → RAG → TTS)
  processVoice,
  
  // Text processing (RAG → TTS, skips Local Whisper STT)
  processText,
  
  // Health check
  checkHealth,
  
  // API info
  getAPIInfo,
  
  // Local storage methods
  getConversations: async () => {
    const saved = localStorage.getItem('voice_ai_conversations');
    return saved ? JSON.parse(saved) : [];
  },
  
  startSession: async () => {
    // Check health to verify backend connection
    try {
      await checkHealth();
      return { sessionId: `session_${Date.now()}`, status: 'connected' };
    } catch (error) {
      throw new Error('Failed to connect to backend');
    }
  },
  
  endSession: async () => {
    return { success: true };
  },
};

// Export utility functions
export { base64ToBlob };

export default api;
