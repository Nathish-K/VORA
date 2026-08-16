import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings, Volume2, Cpu, Mic, ShieldAlert } from 'lucide-react';

export function SettingsModal({
  isOpen,
  onClose,
  mockMode,
  onToggleMock,
  recordingDuration,
  onDurationChange,
  speechRate,
  onSpeechRateChange,
  whisperModel,
  onWhisperModelChange,
}) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-lg p-5 sm:p-6 hud-panel rounded-2xl border border-cyan-400/50 shadow-2xl relative max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Settings className="w-4 h-4 text-cyan-300" />
              <h3 className="text-sm font-orbitron font-bold tracking-widest text-cyan-300 uppercase">
                SYSTEM CONFIGURATION
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5 text-xs font-rajdhani">
            {/* Mock Mode Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20">
              <div>
                <span className="font-bold text-sm text-slate-100 block">SIMULATION MODE</span>
                <span className="text-slate-400">Run client-side simulation without backend requirement</span>
              </div>
              <button
                type="button"
                onClick={onToggleMock}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  mockMode ? 'bg-cyan-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    mockMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Recording Duration */}
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20">
              <div className="flex justify-between mb-2">
                <span className="font-bold text-sm text-slate-100">RECORDING DURATION</span>
                <span className="text-cyan-300 font-bold">{recordingDuration}s</span>
              </div>
              <input
                type="range"
                min="2"
                max="10"
                step="0.5"
                value={recordingDuration}
                onChange={(e) => onDurationChange(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>2s (Fast)</span>
                <span>5s (Standard)</span>
                <span>10s (Long)</span>
              </div>
            </div>

            {/* TTS Speech Rate */}
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20">
              <div className="flex justify-between mb-2">
                <span className="font-bold text-sm text-slate-100">TTS SPEECH SPEED</span>
                <span className="text-cyan-300 font-bold">{speechRate}x</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.5"
                step="0.05"
                value={speechRate}
                onChange={(e) => onSpeechRateChange(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Whisper Tier */}
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20">
              <span className="font-bold text-sm text-slate-100 block mb-2">WHISPER ASR TIER</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'tiny.en', label: 'TINY.EN', sub: 'Fastest' },
                  { id: 'base.en', label: 'BASE.EN', sub: 'Balanced' },
                  { id: 'small.en', label: 'SMALL.EN', sub: 'Accurate' },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onWhisperModelChange(tier.id)}
                    className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                      whisperModel === tier.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="font-bold text-xs">{tier.label}</div>
                    <div className="text-[9px] text-slate-400">{tier.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Security Notice */}
            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 text-[10px] text-emerald-300 flex items-start space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-emerald-400 mt-0.5" />
              <span>
                <strong>SECURITY VERIFIED:</strong> API keys remain isolated in server environment variables and are never exposed to browser memory.
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
