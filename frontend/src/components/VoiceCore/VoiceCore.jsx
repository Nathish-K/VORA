import React from 'react';
import { motion } from 'framer-motion';
import { Mic, Volume2, Loader2, Check, AlertCircle } from 'lucide-react';
import { VOICE_STATES } from '../../hooks/useVoiceState';
import { VoiceRings } from './VoiceRings';
import { AudioVisualizer } from './AudioVisualizer';
import { ParticleField } from './ParticleField';

export function VoiceCore({
  state,
  amplitude = 0,
  frequencyData,
  onCoreClick,
  disabled = false,
  compact = false,
}) {
  const isListening = state === VOICE_STATES.LISTENING;
  const isProcessing = state === VOICE_STATES.PROCESSING || state === VOICE_STATES.TRANSCRIBING;
  const isSpeaking = state === VOICE_STATES.SPEAKING;
  const isComplete = state === VOICE_STATES.COMPLETE;
  const isError = state === VOICE_STATES.ERROR;

  const renderIcon = () => {
    const iconSize = compact ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-7 h-7 sm:w-9 sm:h-9';

    if (isListening) {
      return (
        <motion.div
          animate={{ scale: [1, 1.12 + amplitude * 0.2, 1] }}
          transition={{ repeat: Infinity, duration: 0.6 }}
        >
          <Mic className={`${iconSize} text-cyan-300 drop-shadow-[0_0_10px_rgba(0,242,254,0.9)]`} />
        </motion.div>
      );
    }
    if (isProcessing) {
      return (
        <Loader2 className={`${iconSize} text-cyan-300 animate-spin drop-shadow-[0_0_10px_rgba(0,242,254,0.9)]`} />
      );
    }
    if (isSpeaking) {
      return (
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 0.9 }}
        >
          <Volume2 className={`${iconSize} text-cyan-300 drop-shadow-[0_0_10px_rgba(0,242,254,0.9)]`} />
        </motion.div>
      );
    }
    if (isComplete) {
      return <Check className={`${iconSize} text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]`} />;
    }
    if (isError) {
      return <AlertCircle className={`${iconSize} text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]`} />;
    }
    return (
      <Mic className={`${iconSize} text-cyan-400 group-hover:text-cyan-200 transition-colors drop-shadow-[0_0_8px_rgba(0,242,254,0.6)]`} />
    );
  };

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 260, damping: 25 }}
      className={`relative flex items-center justify-center select-none flex-shrink-0 transition-all duration-300 ${
        compact
          ? 'w-32 h-32 sm:w-36 sm:h-36 my-1'
          : 'w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 my-2'
      }`}
    >
      {/* Background Soft Atmospheric Ambient Glow */}
      <motion.div
        animate={{
          scale: isListening ? [1, 1.15, 1] : [1, 1.05, 1],
          opacity: isListening ? 0.6 : 0.2,
        }}
        transition={{ repeat: Infinity, duration: isListening ? 1.2 : 4, ease: 'easeInOut' }}
        className="absolute w-3/4 h-3/4 rounded-full bg-cyan-500/20 blur-2xl pointer-events-none"
      />

      {/* Layer 1-3: Multi-Layered Futuristic Holographic Concentric Rings */}
      <VoiceRings state={state} amplitude={amplitude} isSpeaking={isSpeaking} />

      {/* Layer 4: Floating Holographic Digital Particles */}
      <ParticleField state={state} amplitude={amplitude} />

      {/* Layer 5: Real-time Circular Audio Waveform Visualizer */}
      <AudioVisualizer
        state={state}
        frequencyData={frequencyData}
        amplitude={amplitude}
        compact={compact}
      />

      {/* Layer 6: Central Core Interaction Button */}
      <motion.button
        type="button"
        disabled={disabled}
        onClick={onCoreClick}
        whileHover={{ scale: isProcessing ? 1 : 1.05 }}
        whileTap={{ scale: isProcessing ? 1 : 0.94 }}
        className={`group relative z-20 flex flex-col items-center justify-center rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400/80 transition-all duration-300 ${
          compact ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-18 h-18 sm:w-20 sm:h-20'
        } ${
          isListening
            ? 'bg-cyan-950/90 border-2 border-cyan-400 shadow-[0_0_25px_rgba(0,242,254,0.6)]'
            : isProcessing
            ? 'bg-cyan-950/70 border-2 border-cyan-500/50 shadow-[0_0_15px_rgba(0,242,254,0.3)]'
            : isSpeaking
            ? 'bg-cyan-950/80 border-2 border-cyan-400/80 shadow-[0_0_20px_rgba(0,242,254,0.5)]'
            : 'bg-[#04131c]/90 hover:bg-cyan-950/70 border border-cyan-500/40 hover:border-cyan-400 shadow-[0_0_12px_rgba(0,242,254,0.2)]'
        }`}
        aria-label={
          isListening ? 'Stop listening' : isSpeaking ? 'Stop speaking' : 'Activate Voice Assistant'
        }
      >
        {renderIcon()}
        <div className="absolute inset-1 rounded-full border border-cyan-300/20 pointer-events-none" />
      </motion.button>
    </motion.div>
  );
}
