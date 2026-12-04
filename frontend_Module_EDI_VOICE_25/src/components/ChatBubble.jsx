import React from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, Volume2, VolumeX } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAudio } from '../context/AudioContext';
import ConversationContext from '../context/ConversationContext';
import { BrandMark } from './Brand';

// ============================================================================
// CHAT BUBBLE
// ============================================================================

function formatTime(timestamp) {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ChatBubble({ message }) {
  const isUser = message.type === 'user';
  const {
    playAudio,
    pauseAudio,
    resumeAudio,
    stopAudio,
    currentMessageId,
    isPlaying,
    isPaused,
  } = useAudio();
  const { settings } = React.useContext(ConversationContext);

  const messageId = `${message.timestamp}-${message.type}`;
  const isThisPlaying = currentMessageId === messageId && isPlaying;
  const isThisPaused = currentMessageId === messageId && isPaused;
  const isActive = isThisPlaying || isThisPaused;

  const handlePlayPause = async () => {
    if (!message.audio) return;

    try {
      if (isThisPlaying) {
        pauseAudio();
      } else if (isThisPaused) {
        await resumeAudio();
      } else {
        const format = message.audioFormat
          ? message.audioFormat.includes('/')
            ? message.audioFormat.split('/')[1]
            : message.audioFormat.replace('audio/', '')
          : 'mpeg';

        await playAudio(message.audio, format, messageId);
      }
    } catch (error) {
      console.error('Error with audio playback:', error);
    }
  };

  const handleStop = () => {
    if (isActive) stopAudio();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex w-full items-start gap-2.5 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isUser && (
        <BrandMark className="mt-1 hidden h-8 w-8 shrink-0 sm:block" />
      )}

      <div
        className={`group relative max-w-[85%] sm:max-w-[78%] ${
          isUser
            ? 'rounded-2xl rounded-br-md bg-gradient-to-br from-vit-600 to-vit-500 px-4 py-3 text-white shadow-sm shadow-vit-600/20 sm:px-5'
            : 'rounded-2xl rounded-bl-md border border-slate-200/90 bg-white px-4 py-3.5 text-ink shadow-card sm:px-5'
        }`}
      >
        {isUser ? (
          <p className="prose-safe whitespace-pre-wrap text-[0.925rem] leading-relaxed">
            {message.text}
          </p>
        ) : (
          <div className="chat-markdown prose-safe">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.text}
            </ReactMarkdown>
            {message.ttsError && (
              <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] font-medium leading-relaxed text-amber-800">
                <VolumeX className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Spoken audio unavailable. {message.ttsError}</span>
              </p>
            )}
          </div>
        )}

        <div
          className={`mt-2 flex items-center gap-2 ${
            isUser ? 'justify-end text-white/70' : 'justify-between text-slate-400'
          }`}
        >
          {settings.showSubtitles && (
            <span className="text-[10px] font-medium tabular-nums">
              {formatTime(message.timestamp)}
            </span>
          )}
          {!settings.showSubtitles && <span aria-hidden="true" />}

          {!isUser && message.audio && (
            <div className="flex items-center gap-1">
              <button
                onClick={handlePlayPause}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-vit-600 text-white'
                    : 'bg-vit-50 text-vit-700 hover:bg-vit-100'
                }`}
                aria-label={
                  isThisPlaying
                    ? 'Pause answer'
                    : isThisPaused
                      ? 'Resume answer'
                      : 'Listen to answer'
                }
              >
                {isThisPlaying ? (
                  <Pause className="h-3 w-3" />
                ) : (
                  <Play className="h-3 w-3" />
                )}
                {isThisPlaying ? 'Pause' : isThisPaused ? 'Resume' : 'Listen'}
              </button>

              {isActive && (
                <>
                  <span className="flex items-end gap-0.5" aria-hidden="true">
                    {[2, 4, 3, 5, 3].map((h, i) => (
                      <span
                        key={i}
                        className="w-0.5 animate-blink rounded-full bg-vit-400"
                        style={{
                          height: `${h * 2}px`,
                          animationDelay: `${i * 110}ms`,
                        }}
                      />
                    ))}
                  </span>
                  <button
                    onClick={handleStop}
                    className="rounded-full bg-red-50 p-1.5 text-red-600 transition-colors hover:bg-red-100"
                    aria-label="Stop audio"
                  >
                    <Square className="h-3 w-3" />
                  </button>
                </>
              )}

              {!isActive && (
                <Volume2 className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              )}
            </div>
          )}
        </div>
      </div>

      {isUser && (
        <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-600 sm:flex">
          You
        </span>
      )}
    </motion.div>
  );
}
