import React from 'react';
import { Mic, MessageSquare, History, Settings, RotateCcw } from 'lucide-react';
import { VOICE_STATES } from '../hooks/useVoiceState';

export function BottomControls({
  state,
  onMicClick,
  onOpenTextInput,
  onOpenHistory,
  onOpenSettings,
  onReset,
}) {
  const isListening = state === VOICE_STATES.LISTENING;

  return (
    <footer className="w-full flex items-center justify-center px-4 py-3 z-30 select-none">
      <nav aria-label="Quick Actions" className="flex items-center space-x-2 sm:space-x-3 px-4 py-2 hud-panel-subtle rounded-full border border-cyan-500/25 shadow-lg">
        {/* Reset / Home */}
        <button
          type="button"
          onClick={onReset}
          className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-all cursor-pointer"
          title="Reset View"
          aria-label="Reset View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Text Input Modal Trigger */}
        <button
          type="button"
          onClick={onOpenTextInput}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/10 text-xs font-rajdhani font-semibold transition-all cursor-pointer"
          title="Type a text question"
          aria-label="Type question"
        >
          <MessageSquare className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline tracking-wider">TYPE</span>
        </button>

        {/* Primary Central Mic Pulse */}
        <button
          type="button"
          onClick={onMicClick}
          className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full cursor-pointer transition-all ${
            isListening
              ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400 shadow-[0_0_15px_rgba(0,242,254,0.5)]'
              : 'bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-400 border border-cyan-500/40 hover:border-cyan-400 shadow-[0_0_10px_rgba(0,242,254,0.2)]'
          }`}
          title={isListening ? 'Stop recording' : 'Start speaking'}
          aria-label={isListening ? 'Stop recording' : 'Start speaking'}
        >
          <Mic className="w-5 h-5" />
        </button>

        {/* History Modal Trigger */}
        <button
          type="button"
          onClick={onOpenHistory}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/10 text-xs font-rajdhani font-semibold transition-all cursor-pointer"
          title="View Q&A History"
          aria-label="View history"
        >
          <History className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline tracking-wider">HISTORY</span>
        </button>

        {/* Settings Trigger */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-all cursor-pointer"
          title="Open Settings"
          aria-label="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </nav>
    </footer>
  );
}
