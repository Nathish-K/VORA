import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { VOICE_STATES } from '../../hooks/useVoiceState';

export function ParticleField({ state, amplitude = 0 }) {
  const isListening = state === VOICE_STATES.LISTENING;
  const isProcessing = state === VOICE_STATES.PROCESSING || state === VOICE_STATES.TRANSCRIBING;

  // Generate deterministic particle coordinates
  const particles = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => {
      const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const distance = 110 + Math.random() * 70;
      const size = 1.5 + Math.random() * 2.5;
      return {
        id: i,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        size,
        duration: 3 + Math.random() * 4,
        delay: Math.random() * 2,
      };
    });
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      {particles.map((p) => {
        const spreadMultiplier = isListening ? 1 + amplitude * 0.4 : isProcessing ? 1.2 : 1.0;
        return (
          <motion.div
            key={p.id}
            animate={{
              x: [p.x * 0.9, p.x * spreadMultiplier, p.x * 0.9],
              y: [p.y * 0.9, p.y * spreadMultiplier, p.y * 0.9],
              opacity: isListening ? [0.4, 0.9, 0.4] : [0.15, 0.5, 0.15],
              scale: isListening ? [1, 1.4 + amplitude * 0.5, 1] : [1, 1.2, 1],
            }}
            transition={{
              repeat: Infinity,
              duration: p.duration,
              delay: p.delay,
              ease: 'easeInOut',
            }}
            className="absolute rounded-full bg-cyan-300"
            style={{
              width: `${p.size}px`,
              height: `${p.size}px`,
              boxShadow: `0 0 6px rgba(0, 242, 254, 0.8)`,
            }}
          />
        );
      })}
    </div>
  );
}
