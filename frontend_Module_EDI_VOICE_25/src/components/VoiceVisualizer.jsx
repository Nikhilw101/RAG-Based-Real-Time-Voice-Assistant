import React from 'react';
import { motion } from 'framer-motion';

// ============================================================================
// VOICE VISUALIZER
// ============================================================================

export default function VoiceVisualizer({ isActive }) {
  return (
    <div className="flex items-center justify-center gap-2 h-24">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          animate={isActive ? {
            scaleY: [1, Math.random() * 2 + 1, 1],
          } : { scaleY: 1 }}
          transition={{
            repeat: isActive ? Infinity : 0,
            duration: 0.5,
            delay: i * 0.05,
            ease: 'easeInOut'
          }}
          className="w-1 bg-blue-500 rounded-full origin-center"
          style={{ height: '20px' }}
        />
      ))}
    </div>
  );
}


