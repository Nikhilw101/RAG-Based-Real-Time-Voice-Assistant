import React from 'react';
import { motion } from 'framer-motion';

// ============================================================================
// VOICE VISUALIZER
// ============================================================================

const BAR_HEIGHTS = [10, 18, 26, 14, 30, 22, 12, 24, 16, 28, 20, 13, 22, 9];

export default function VoiceVisualizer({ isActive }) {
  return (
    <div
      className="flex h-10 items-center justify-center gap-1"
      aria-hidden="true"
    >
      {BAR_HEIGHTS.map((height, i) => (
        <motion.span
          key={i}
          animate={
            isActive
              ? { scaleY: [0.45, 1, 0.6, 0.9, 0.45] }
              : { scaleY: 0.45 }
          }
          transition={{
            repeat: isActive ? Infinity : 0,
            duration: 1.1,
            delay: i * 0.06,
            ease: 'easeInOut',
          }}
          className={`w-1 origin-center rounded-full ${
            isActive ? 'bg-vit-500' : 'bg-slate-300'
          }`}
          style={{ height: `${height * 1.6}px` }}
        />
      ))}
    </div>
  );
}
