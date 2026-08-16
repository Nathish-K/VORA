import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Volume2, RotateCcw, Clock } from 'lucide-react';

export function AnswerPanel({
  answer,
  isSpeaking,
  onReplayAudio,
  onStopAudio,
  metrics,
}) {
  if (!answer) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="w-full max-w-xl mx-auto my-1.5 p-3.5 sm:p-4 hud-panel rounded-xl shadow-xl border border-cyan-400/40 relative overflow-hidden flex flex-col flex-shrink"
    >
      {/* Top Glowing Cyber-Accent */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1.5 mb-2 flex-shrink-0">
        <div className="flex items-center space-x-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
          <span className="text-[11px] font-orbitron font-bold tracking-[0.18em] text-cyan-300 uppercase">
            VOICE FOR ALL
          </span>
        </div>

        {/* Audio State Badge & Controls */}
        <div className="flex items-center space-x-2">
          {isSpeaking ? (
            <button
              onClick={onStopAudio}
              className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-[10px] font-rajdhani font-semibold cursor-pointer hover:bg-cyan-500/30 transition-all"
            >
              <Volume2 className="w-3 h-3 animate-bounce" />
              <span className="tracking-wider">SPEAKING... (STOP)</span>
            </button>
          ) : (
            <button
              onClick={onReplayAudio}
              className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-slate-800/80 hover:bg-cyan-950/60 border border-slate-700 hover:border-cyan-500/50 text-slate-300 hover:text-cyan-300 text-[9px] font-rajdhani cursor-pointer transition-all"
              title="Replay Voice Audio"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>REPLAY</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Answer Content (Scrollable if long) */}
      <div className="text-slate-100 font-inter text-xs sm:text-sm leading-relaxed tracking-wide mb-2 max-h-40 overflow-y-auto pr-1">
        {answer}
      </div>

      {/* Performance Latency Footer */}
      {metrics && (
        <div className="flex flex-wrap items-center justify-between gap-1 pt-1.5 border-t border-cyan-500/10 text-[9px] font-rajdhani text-slate-400 flex-shrink-0">
          <div className="flex items-center space-x-1">
            <Clock className="w-2.5 h-2.5 text-cyan-400" />
            <span>TOTAL: <strong className="text-cyan-300">{metrics.totalTime}</strong></span>
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            {metrics.whisperTime && <span>STT: <span className="text-slate-300">{metrics.whisperTime}</span></span>}
            {metrics.llmTime && <span>LLM: <span className="text-slate-300">{metrics.llmTime}</span></span>}
          </div>
        </div>
      )}
    </motion.div>
  );
}
