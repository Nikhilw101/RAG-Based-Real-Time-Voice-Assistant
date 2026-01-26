import React from 'react';
import { motion } from 'framer-motion';
import { Mic } from 'lucide-react';

// ============================================================================
// MIC BUTTON
// ============================================================================

export default function MicButton({ isRecording, onPress, onRelease, disabled = false }) {
  return (
    <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40">
      <motion.button
        onMouseDown={!disabled ? onPress : undefined}
        onMouseUp={!disabled ? onRelease : undefined}
        onTouchStart={!disabled ? onPress : undefined}
        onTouchEnd={!disabled ? onRelease : undefined}
        animate={isRecording ? { scale: [1, 1.1, 1] } : {}}
        transition={{ repeat: isRecording ? Infinity : 0, duration: 1 }}
        disabled={disabled}
        className={`w-20 h-20 rounded-full shadow-2xl flex items-center justify-center transition-all ${
          disabled
            ? 'bg-gray-400 cursor-not-allowed'
            : isRecording
            ? 'bg-red-500 hover:bg-red-600'
            : 'bg-blue-500 hover:bg-blue-600'
        }`}
        aria-label={
          disabled
            ? 'Microphone not available'
            : isRecording
            ? 'Recording - Release to stop'
            : 'Press and hold to speak'
        }
      >
        <Mic className="w-8 h-8 text-white" />
      </motion.button>
      <p className="text-center text-sm text-gray-600 mt-2">
        {disabled
          ? 'Initializing...'
          : isRecording
          ? 'Release to stop'
          : 'Press to speak'}
      </p>
    </div>
  );
}

