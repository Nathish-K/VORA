import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VOICE_STATES } from '../hooks/useVoiceState';

export function StatusDisplay({ state, errorMessage }) {
  const getStatusText = () => {
    switch (state) {
      case VOICE_STATES.LISTENING:
        return {
          header: 'LISTENING...',
          sub: 'SPEAK YOUR QUESTION NOW',
          color: 'text-cyan-300',
        };
      case VOICE_STATES.PROCESSING:
        return {
          header: 'PROCESSING...',
          sub: 'ANALYZING VOICE PATTERNS',
          color: 'text-cyan-400',
        };
      case VOICE_STATES.TRANSCRIBING:
        return {
          header: 'TRANSCRIBING...',
          sub: 'WHISPER SPEECH-TO-TEXT',
          color: 'text-teal-300',
        };
      case VOICE_STATES.ANSWERING:
        return {
          header: 'ANSWERING...',
          sub: 'SYNTHESIZING INTELLIGENCE',
          color: 'text-cyan-300',
        };
      case VOICE_STATES.SPEAKING:
        return {
          header: 'SPEAKING...',
          sub: 'TRANSMITTING AUDIO RESPONSE',
          color: 'text-cyan-300',
        };
      case VOICE_STATES.COMPLETE:
        return {
          header: 'RESPONSE COMPLETE',
          sub: 'TAP MICROPHONE TO ASK AGAIN',
          color: 'text-emerald-400',
        };
      case VOICE_STATES.ERROR:
        return {
          header: 'SYSTEM ALERT',
          sub: errorMessage || 'COMMUNICATION INTERRUPTED',
          color: 'text-rose-400',
        };
      case VOICE_STATES.IDLE:
      default:
        return {
          header: 'SYSTEM READY',
          sub: 'TAP TO SPEAK OR ENTER TEXT',
          color: 'text-cyan-400',
        };
    }
  };

  const status = getStatusText();

  return (
    <div className="flex flex-col items-center justify-center text-center px-4 mb-2 flex-shrink-0 z-20">
      <AnimatePresence mode="wait">
        <motion.div
          key={state + (errorMessage || '')}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center"
        >
          {/* Main Futuristic Header Label */}
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <h2
              className={`text-xs sm:text-sm md:text-base font-orbitron tracking-[0.2em] font-semibold uppercase ${status.color} drop-shadow-[0_0_8px_rgba(0,242,254,0.5)]`}
            >
              {status.header}
            </h2>
          </div>

          {/* Subtitle / User Action Instruction */}
          <p className="text-[10px] sm:text-xs font-rajdhani tracking-widest text-slate-400 uppercase mt-0.5">
            {status.sub}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
