import React from 'react';
import { motion } from 'framer-motion';
import { Mic, Square } from 'lucide-react';

// ============================================================================
// MIC BUTTON (press and hold)
// ============================================================================

export default function MicButton({
  isRecording,
  onPress,
  onRelease,
  disabled = false,
  className = '',
}) {
  const handleDown = (event) => {
    if (disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    onPress?.();
  };

  const handleUp = (event) => {
    if (disabled) return;
    event.preventDefault();
    onRelease?.();
  };

  return (
    <motion.button
      type="button"
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onPointerLeave={(event) => {
        // Only cancel if the pointer is actually released outside the button.
        if (isRecording && event.buttons === 0) onRelease?.();
      }}
      onContextMenu={(event) => event.preventDefault()}
      animate={isRecording ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={{ repeat: isRecording ? Infinity : 0, duration: 1.1 }}
      disabled={disabled}
      className={`relative flex h-14 w-14 shrink-0 touch-none select-none items-center justify-center rounded-full text-white shadow-lg transition-colors ${
        disabled
          ? 'cursor-not-allowed bg-slate-300 shadow-none'
          : isRecording
            ? 'bg-gradient-to-br from-red-500 to-red-600 shadow-mic'
            : 'bg-gradient-to-br from-vit-500 to-vit-700 shadow-glow hover:from-vit-400 hover:to-vit-600'
      } ${className}`}
      aria-label={
        disabled
          ? 'Microphone unavailable'
          : isRecording
            ? 'Recording — release to send'
            : 'Hold to speak'
      }
    >
      {isRecording && (
        <>
          <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-red-400/70" />
          <span
            className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-red-400/50"
            style={{ animationDelay: '0.6s' }}
          />
        </>
      )}
      {isRecording ? (
        <Square className="h-5 w-5 fill-current" />
      ) : (
        <Mic className="h-5 w-5" />
      )}
    </motion.button>
  );
}
