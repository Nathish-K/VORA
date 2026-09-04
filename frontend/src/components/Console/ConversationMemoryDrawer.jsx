import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  History,
  Volume2,
  Copy,
  Check,
  Trash2,
  Download,
  Search,
  Zap,
  Mic,
  MessageSquare,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { sfx } from '../../utils/sfxAudio';

/**
 * ConversationMemoryDrawer Component
 * Collapsible holographic HUD timeline displaying recent voice & text interactions,
 * question-and-answer context, executed device commands, audio replay, search, and export.
 */
export function ConversationMemoryDrawer({
  isOpen = false,
  onClose,
  interactions = [],
  onReplayAudio,
  onSelectQuery,
  onClearHistory,
  activePersona,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL', 'VOICE', 'COMMANDS', 'QUESTIONS'
  const [copiedId, setCopiedId] = useState(null);

  const themePrimary = activePersona?.theme?.primary || '#00e5ff';
  const themeSecondary = activePersona?.theme?.secondary || '#0284c7';

  // Filter and search interactions
  const filteredInteractions = useMemo(() => {
    return interactions.filter((item) => {
      const matchesSearch =
        !searchQuery.trim() ||
        (item.question && item.question.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.answer && item.answer.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.command?.action && item.command.action.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      if (filterType === 'VOICE') return item.isVoice;
      if (filterType === 'COMMANDS') return !!item.command;
      if (filterType === 'QUESTIONS') return !item.command;
      return true;
    });
  }, [interactions, searchQuery, filterType]);

  const handleCopyText = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    sfx.playConfirm();
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportJSON = () => {
    sfx.playConfirm();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(interactions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `vora_conversation_memory_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden bg-black/65 backdrop-blur-sm flex justify-end">
        {/* Backdrop click to close */}
        <div className="absolute inset-0" onClick={onClose} />

        {/* Slide-in Holographic HUD Panel */}
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
          className="relative w-full max-w-lg h-full bg-[#020914]/95 border-l border-cyan-500/30 shadow-[-10px_0_40px_rgba(0,0,0,0.8)] flex flex-col font-mono text-xs z-10 select-none overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between bg-cyan-950/20">
            <div className="flex items-center gap-2.5">
              <History className="w-5 h-5 text-cyan-400" />
              <div>
                <h2 className="text-sm font-bold tracking-widest text-cyan-300 uppercase">
                  CONVERSATION MEMORY
                </h2>
                <span className="text-[9px] tracking-wider text-cyan-400/50">
                  {interactions.length} RECORDED INTERACTION{interactions.length === 1 ? '' : 'S'}
                </span>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-2">
              {interactions.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportJSON}
                    className="p-1.5 rounded-lg bg-cyan-950/40 border border-cyan-500/20 text-cyan-300 hover:text-white hover:bg-cyan-900 transition"
                    title="Export JSON Memory Log"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="p-1.5 rounded-lg bg-rose-950/40 border border-rose-500/20 text-rose-300 hover:text-white hover:bg-rose-900 transition"
                    title="Clear All History"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-700 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="p-4 border-b border-cyan-500/15 flex flex-col gap-2.5 bg-[#030d1e]/50">
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search queries, responses, or commands..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-cyan-100 placeholder-cyan-500/40 text-[11px] font-mono focus:outline-none focus:border-cyan-400 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5">
              {['ALL', 'VOICE', 'COMMANDS', 'QUESTIONS'].map((type) => {
                const isActive = filterType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFilterType(type)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase transition cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/30 border border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(0,229,255,0.3)]'
                        : 'bg-cyan-950/20 border border-cyan-500/15 text-cyan-400/60 hover:text-cyan-300'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timeline Feed Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredInteractions.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 gap-2">
                <History className="w-8 h-8 opacity-30" />
                <span className="text-xs uppercase tracking-wider">
                  {searchQuery ? 'NO MATCHING INTERACTION FOUND' : 'NO RECORDED INTERACTIONS YET'}
                </span>
                <span className="text-[10px] text-slate-600">
                  Speak into the mic or type a command to begin.
                </span>
              </div>
            ) : (
              filteredInteractions.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3.5 rounded-2xl bg-cyan-950/25 border border-cyan-500/20 hover:border-cyan-400/40 transition-all flex flex-col gap-2.5 group"
                >
                  {/* Top Meta: Mode, Timestamp, Persona */}
                  <div className="flex items-center justify-between text-[10px] border-b border-cyan-500/15 pb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-cyan-400 font-bold">
                        {item.isVoice ? (
                          <Mic className="w-3 h-3 text-cyan-400" />
                        ) : (
                          <MessageSquare className="w-3 h-3 text-slate-400" />
                        )}
                        {item.isVoice ? 'VOICE INPUT' : 'TEXT INPUT'}
                      </span>
                      {item.persona && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-900/40 text-[9px] text-cyan-300">
                          {item.persona}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-400">{item.timestamp}</span>
                  </div>

                  {/* Question Query */}
                  <div className="flex items-start gap-1.5">
                    <span className="text-cyan-400 font-bold shrink-0">Q:</span>
                    <p className="text-slate-100 font-semibold text-xs leading-relaxed">
                      "{item.question}"
                    </p>
                  </div>

                  {/* Executed Device Action (if any) */}
                  {item.command && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-center justify-between text-amber-300 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-bold">DEVICE ACTION:</span>
                        <span>{item.command.action}</span>
                      </div>
                      {item.command.app && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-900/60 uppercase font-bold text-[9px]">
                          {item.command.app}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Assistant Answer */}
                  {item.answer && (
                    <div className="flex items-start gap-1.5 p-2 rounded-xl bg-[#020b18]/60 border border-cyan-500/10">
                      <span className="text-emerald-400 font-bold shrink-0">A:</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed select-text">
                        {item.answer}
                      </p>
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-cyan-500/10">
                    {/* Re-run Query */}
                    {onSelectQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectQuery(item.question);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-950/40 text-cyan-400 hover:text-white hover:bg-cyan-900/60 transition text-[10px] cursor-pointer"
                        title="Load into command bar"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        <span>RE-RUN</span>
                      </button>
                    )}

                    {/* Copy Answer */}
                    {item.answer && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(item.id, item.answer)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-950/40 text-cyan-400 hover:text-white hover:bg-cyan-900/60 transition text-[10px] cursor-pointer"
                        title="Copy Answer"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-300">COPIED</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>COPY</span>
                          </>
                        )}
                      </button>
                    )}

                    {/* Replay Voice Audio */}
                    {item.answer && onReplayAudio && (
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playConfirm();
                          onReplayAudio(item.answer);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 hover:text-white hover:bg-emerald-900/60 transition text-[10px] font-bold cursor-pointer"
                        title="Replay Voice Audio"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>REPLAY</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
