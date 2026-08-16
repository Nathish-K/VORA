import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquare } from 'lucide-react';

export function QuestionPanel({ transcription }) {
  if (!transcription) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-xl mx-auto my-1.5 p-3 hud-panel rounded-xl shadow-lg border border-cyan-500/30 flex-shrink-0"
    >
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1 mb-1.5">
        <div className="flex items-center space-x-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[10px] font-orbitron tracking-widest text-cyan-300 uppercase">
            DETECTED QUERY
          </span>
        </div>
        <span className="text-[9px] font-rajdhani text-cyan-500/70 tracking-wider">
          WHISPER STT
        </span>
      </div>

      <p className="text-xs sm:text-sm font-rajdhani font-medium text-slate-100 italic leading-snug">
        "{transcription}"
      </p>
    </motion.div>
  );
}
