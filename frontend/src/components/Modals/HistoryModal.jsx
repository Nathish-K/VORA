import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, History, Trash2, MessageSquare } from 'lucide-react';

export function HistoryModal({ isOpen, onClose, history = [], onSelectHistoryItem }) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-xl p-5 sm:p-6 hud-panel rounded-2xl border border-cyan-400/50 shadow-2xl relative max-h-[85vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <History className="w-4 h-4 text-cyan-300" />
              <h3 className="text-sm font-orbitron font-bold tracking-widest text-cyan-300 uppercase">
                INTERACTION LOG
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body List */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {history.length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-rajdhani text-sm">
                NO RECORDED INTERACTIONS YET
              </div>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (onSelectHistoryItem) onSelectHistoryItem(item);
                    onClose();
                  }}
                  className="p-3 rounded-xl bg-cyan-950/30 hover:bg-cyan-950/60 border border-cyan-500/20 hover:border-cyan-400/60 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-[10px] font-rajdhani text-cyan-400/70 mb-1">
                    <span>QUERY #{item.id.toString().slice(-4)}</span>
                    <span>{item.timestamp}</span>
                  </div>
                  <p className="text-xs sm:text-sm font-rajdhani font-semibold text-slate-200 group-hover:text-cyan-200 line-clamp-1 mb-1">
                    Q: "{item.question}"
                  </p>
                  <p className="text-xs font-inter text-slate-400 line-clamp-2">
                    A: {item.answer}
                  </p>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
