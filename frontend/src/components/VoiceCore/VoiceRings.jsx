import React from 'react';
import { motion } from 'framer-motion';
import { VOICE_STATES } from '../../hooks/useVoiceState';

export function VoiceRings({ state, amplitude = 0, isSpeaking = false }) {
  const isListening = state === VOICE_STATES.LISTENING;
  const isProcessing = state === VOICE_STATES.PROCESSING || state === VOICE_STATES.TRANSCRIBING;
  const isAnswering = state === VOICE_STATES.ANSWERING || state === VOICE_STATES.SPEAKING;

  // Compute dynamic scale and glow based on amplitude
  const dynamicScale = 1 + amplitude * 0.08;
  const dynamicGlow = isListening
    ? `drop-shadow(0 0 ${12 + amplitude * 25}px rgba(0, 242, 254, ${0.5 + amplitude * 0.5}))`
    : isProcessing
    ? 'drop-shadow(0 0 18px rgba(4, 217, 255, 0.7))'
    : isAnswering
    ? `drop-shadow(0 0 ${10 + amplitude * 18}px rgba(79, 172, 254, 0.6))`
    : 'drop-shadow(0 0 8px rgba(0, 242, 254, 0.25))';

  return (
    <div
      className="absolute inset-0 pointer-events-none flex items-center justify-center transition-all duration-300 overflow-visible"
      style={{ filter: dynamicGlow }}
    >
      {/* Layer 1: Outermost Subtle Radar Ring (100% of container) */}
      <motion.div
        animate={{
          scale: dynamicScale,
          rotate: isProcessing ? 360 : 0,
        }}
        transition={{
          rotate: { repeat: Infinity, duration: isProcessing ? 6 : 40, ease: 'linear' },
          scale: { type: 'spring', stiffness: 300, damping: 20 },
        }}
        className="absolute w-full h-full rounded-full border border-cyan-500/25"
      >
        {/* Cardinal Axis Markers */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-cyan-400/70 rounded-full shadow-[0_0_4px_#00f2fe]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-cyan-400/70 rounded-full shadow-[0_0_4px_#00f2fe]" />
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-cyan-400/70 rounded-full shadow-[0_0_4px_#00f2fe]" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-cyan-400/70 rounded-full shadow-[0_0_4px_#00f2fe]" />
      </motion.div>

      {/* Layer 2: Segmented Holographic Arcs (Clockwise Rotation, ~84%) */}
      <motion.div
        animate={{
          rotate: 360,
          scale: isListening ? 1.03 + amplitude * 0.05 : 1,
        }}
        transition={{
          rotate: { repeat: Infinity, duration: isProcessing ? 4 : isListening ? 8 : 22, ease: 'linear' },
          scale: { duration: 0.1 },
        }}
        className="absolute w-[84%] h-[84%] rounded-full border-2 border-dashed border-cyan-400/40"
        style={{
          borderDasharray: '8 16',
        }}
      />

      {/* Layer 3: Tech Ring with Precision Gauge Ticks (~68%) */}
      <motion.div
        animate={{
          rotate: -360,
          scale: isListening ? 1 + amplitude * 0.04 : 1,
        }}
        transition={{
          rotate: { repeat: Infinity, duration: isProcessing ? 5 : 28, ease: 'linear' },
          scale: { duration: 0.1 },
        }}
        className="absolute w-[68%] h-[68%] rounded-full border border-teal-300/30"
      />

      {/* Layer 4: Inner Active Glowing Aperture Ring (~52%) */}
      <motion.div
        animate={{
          scale: isListening ? [1, 1.04 + amplitude * 0.08, 1] : isSpeaking ? [1, 1.03, 1] : [1, 1.02, 1],
          borderColor: isListening
            ? 'rgba(0, 242, 254, 0.8)'
            : isProcessing
            ? 'rgba(4, 217, 255, 0.9)'
            : 'rgba(0, 242, 254, 0.35)',
        }}
        transition={{
          repeat: Infinity,
          duration: isListening ? 0.8 : isSpeaking ? 1.2 : 3,
          ease: 'easeInOut',
        }}
        className="absolute w-[52%] h-[52%] rounded-full border border-cyan-400/40 bg-cyan-950/15"
      />

      {/* Processing Scanner Beam (Only active in PROCESSING state) */}
      {isProcessing && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
          className="absolute w-[90%] h-[90%] rounded-full pointer-events-none"
          style={{
            background: 'conic-gradient(from 0deg, rgba(0, 242, 254, 0) 0deg, rgba(0, 242, 254, 0.35) 60deg, rgba(0, 242, 254, 0) 70deg)',
          }}
        />
      )}
    </div>
  );
}
