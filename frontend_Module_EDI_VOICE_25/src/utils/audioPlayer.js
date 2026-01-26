// ============================================================================
// AUDIO PLAYER UTILITY
// ============================================================================

/**
 * Play base64 encoded audio
 * @param {string} base64Audio - Base64 encoded audio string
 * @param {string} format - Audio format (default: 'mpeg' or 'mp3')
 * @returns {Promise<HTMLAudioElement>} Audio element
 */
export const playAudio = (base64Audio, format = 'mpeg') => {
  return new Promise((resolve, reject) => {
    try {
      if (!base64Audio || typeof base64Audio !== 'string') {
        reject(new Error('Invalid audio data'));
        return;
      }

      // Normalize format (handle "audio/mpeg" -> "mpeg", "mp3" -> "mpeg")
      let normalizedFormat = format.toLowerCase();
      if (normalizedFormat.includes('/')) {
        normalizedFormat = normalizedFormat.split('/')[1];
      }
      if (normalizedFormat === 'mp3') {
        normalizedFormat = 'mpeg';
      }
      
      // Create data URL
      const audioUrl = `data:audio/${normalizedFormat};base64,${base64Audio}`;
      
      // Create audio element
      const audio = new Audio(audioUrl);
      
      audio.onloadeddata = () => {
        audio.play()
          .then(() => {
            resolve(audio);
          })
          .catch((error) => {
            reject(new Error('Failed to play audio: ' + error.message));
          });
      };
      
      audio.onerror = (error) => {
        reject(new Error('Audio loading error: ' + error.message));
      };
      
      // Load audio
      audio.load();
    } catch (error) {
      reject(new Error('Failed to create audio: ' + error.message));
    }
  });
};

/**
 * Stop currently playing audio
 * @param {HTMLAudioElement} audioElement - Audio element to stop
 */
export const stopAudio = (audioElement) => {
  if (audioElement) {
    audioElement.pause();
    audioElement.currentTime = 0;
  }
};

/**
 * Create audio element from base64 (for controls)
 * @param {string} base64Audio - Base64 encoded audio string
 * @param {string} format - Audio format (default: 'mpeg' or 'mp3')
 * @returns {string} Data URL for audio element src
 */
export const createAudioUrl = (base64Audio, format = 'mpeg') => {
  if (!base64Audio || typeof base64Audio !== 'string') {
    return '';
  }

  // Normalize format (handle "audio/mpeg" -> "mpeg", "mp3" -> "mpeg")
  let normalizedFormat = format.toLowerCase();
  if (normalizedFormat.includes('/')) {
    normalizedFormat = normalizedFormat.split('/')[1];
  }
  if (normalizedFormat === 'mp3') {
    normalizedFormat = 'mpeg';
  }
  
  return `data:audio/${normalizedFormat};base64,${base64Audio}`;
};

export default {
  playAudio,
  stopAudio,
  createAudioUrl,
};


