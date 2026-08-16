import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles } from 'lucide-react';

export function TextInputModal({ isOpen, onClose, onSubmit }) {
  const [text, setText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSubmit(text.trim());
      setText('');
      onClose();
    }
  };

  const sampleQueries = [
    'What is machine learning?',
    'What is 2 + 2?',
    'What is Python?',
    'What is a stack in data structures?',
    'How does photosynthesis work?',
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-lg p-5 sm:p-6 hud-panel rounded-2xl border border-cyan-400/50 shadow-2xl relative"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <h3 className="text-sm font-orbitron font-bold tracking-widest text-cyan-300 uppercase">
                ENTER QUERY
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your question here (e.g. What is machine learning?)..."
                autoFocus
                className="w-full px-4 py-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 focus:border-cyan-400 text-slate-100 placeholder-slate-500 font-inter text-sm focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all"
              />
            </div>

            {/* Quick Sample Chips */}
            <div>
              <span className="text-[11px] font-rajdhani text-cyan-400 tracking-wider block mb-2">
                SUGGESTED QUERIES:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sampleQueries.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setText(q)}
                    className="px-2.5 py-1 rounded-full bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-500/20 hover:border-cyan-400 text-[11px] font-rajdhani text-slate-300 hover:text-cyan-200 transition-all cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 font-rajdhani font-semibold text-xs transition-colors cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={!text.trim()}
                className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-cyan-500/30 hover:bg-cyan-500/40 border border-cyan-400 text-cyan-200 font-rajdhani font-bold text-xs tracking-wider cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_0_12px_rgba(0,242,254,0.3)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>SUBMIT</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
