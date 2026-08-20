import React from 'react';
import { motion } from 'framer-motion';
import { Mic, Volume2, Loader2, Check, AlertCircle } from 'lucide-react';
import { VOICE_STATES } from '../../hooks/useVoiceState';
import { VoiceEnergyOrb } from '../VoiceEnergyOrb/VoiceEnergyOrb';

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
  const isSpeaking = state === VOICE_STATES.SPEAKING || state === VOICE_STATES.ANSWERING;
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
          <Mic className={`${iconSize} text-cyan-200 drop-shadow-[0_0_12px_rgba(255,215,0,0.9)]`} />
        </motion.div>
      );
    }
    if (isProcessing) {
      return (
        <Loader2 className={`${iconSize} text-amber-300 animate-spin drop-shadow-[0_0_12px_rgba(255,140,0,0.9)]`} />
      );
    }
    if (isSpeaking) {
      return (
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 0.9 }}
        >
          <Volume2 className={`${iconSize} text-amber-200 drop-shadow-[0_0_12px_rgba(255,215,0,0.9)]`} />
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
      <Mic className={`${iconSize} text-amber-300 group-hover:text-amber-100 transition-colors drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]`} />
    );
  };

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 260, damping: 25 }}
      className={`relative flex items-center justify-center select-none flex-shrink-0 transition-all duration-300 ${
        compact
          ? 'w-48 h-48 sm:w-56 sm:h-56 my-1'
          : 'w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 my-2'
      }`}
    >
      {/* 3D Audio-Reactive Energy Orb (WebGL Shader + Bloom) */}
      <VoiceEnergyOrb state={state} amplitude={amplitude} />

      {/* Central Core Interactive Microphone Button */}
      <motion.button
        type="button"
        disabled={disabled}
        onClick={onCoreClick}
        whileHover={{ scale: isProcessing ? 1 : 1.06 }}
        whileTap={{ scale: isProcessing ? 1 : 0.94 }}
        className={`group relative z-30 flex flex-col items-center justify-center rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400/80 transition-all duration-300 ${
          compact ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-18 h-18 sm:w-20 sm:h-20'
        } ${
          isListening
            ? 'bg-amber-950/80 border-2 border-amber-400 shadow-[0_0_30px_rgba(255,215,0,0.8)]'
            : isProcessing
            ? 'bg-orange-950/70 border-2 border-orange-500/70 shadow-[0_0_20px_rgba(255,140,0,0.6)]'
            : isSpeaking
            ? 'bg-amber-950/80 border-2 border-amber-400/90 shadow-[0_0_25px_rgba(255,215,0,0.7)]'
            : 'bg-[#0e0700]/80 hover:bg-amber-950/70 border border-amber-500/50 hover:border-amber-400 shadow-[0_0_15px_rgba(255,140,0,0.3)]'
        }`}
        aria-label={
          isListening ? 'Stop listening' : isSpeaking ? 'Stop speaking' : 'Activate Voice Assistant'
        }
      >
        {renderIcon()}
        <div className="absolute inset-1 rounded-full border border-amber-300/30 pointer-events-none" />
      </motion.button>
    </motion.div>
  );
}

