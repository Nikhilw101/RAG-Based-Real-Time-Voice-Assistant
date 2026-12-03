import React from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAudio } from '../context/AudioContext';

// ============================================================================
// CHAT BUBBLE
// ============================================================================

export default function ChatBubble({ message }) {
  const isUser = message.type === 'user';
  const { playAudio, pauseAudio, resumeAudio, stopAudio, currentMessageId, isPlaying, isPaused } = useAudio();

  // Generate unique message ID
  const messageId = `${message.timestamp}-${message.type}`;
  const isThisPlaying = currentMessageId === messageId && isPlaying;
  const isThisPaused = currentMessageId === messageId && isPaused;

  const handlePlayPause = async () => {
    if (!message.audio) {
      console.warn('No audio available');
      return;
    }

    try {
      if (isThisPlaying) {
        // Pause current audio
        pauseAudio();
      } else if (isThisPaused) {
        // Resume paused audio
        await resumeAudio();
      } else {
        // Play new audio (will auto-stop any other playing audio)
        const format = message.audioFormat
          ? (message.audioFormat.includes('/')
            ? message.audioFormat.split('/')[1]
            : message.audioFormat.replace('audio/', ''))
          : 'mpeg';

        await playAudio(message.audio, format, messageId);
      }
    } catch (error) {
      console.error('Error with audio playback:', error);
    }
  };

  const handleStop = () => {
    if (isThisPlaying || isThisPaused) {
      stopAudio();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`max-w-[80%] ${isUser ? 'bg-blue-500 text-white' : 'bg-white text-gray-900 shadow-md'} rounded-2xl px-6 py-4`}>
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
        ) : (
          <div className="text-sm leading-relaxed chat-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
          </div>
        )}
        {!isUser && message.audio && (
          <div className="flex gap-2 mt-3">
            {/* Play/Pause Button */}
            <button
              onClick={handlePlayPause}
              className={`p-2 rounded-lg transition-colors ${isThisPlaying || isThisPaused
                  ? 'bg-blue-100 hover:bg-blue-200'
                  : 'hover:bg-gray-100'
                }`}
              aria-label={isThisPlaying ? 'Pause audio' : isThisPaused ? 'Resume audio' : 'Play audio'}
              title={isThisPlaying ? 'Pause' : isThisPaused ? 'Resume' : 'Play'}
            >
              {isThisPlaying ? (
                <Pause className="w-4 h-4 text-blue-600" />
              ) : (
                <Play className="w-4 h-4 text-gray-600" />
              )}
            </button>

            {/* Stop Button (only show when playing or paused) */}
            {(isThisPlaying || isThisPaused) && (
              <button
                onClick={handleStop}
                className="p-2 rounded-lg transition-colors bg-red-100 hover:bg-red-200"
                aria-label="Stop audio"
                title="Stop"
              >
                <Square className="w-4 h-4 text-red-600" />
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

