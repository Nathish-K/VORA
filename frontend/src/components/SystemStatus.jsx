import React from 'react';
import { Activity, Radio, Cpu, ShieldCheck } from 'lucide-react';

export function SystemStatus({ mockMode, onToggleMock, isListening }) {
  return (
    <header className="w-full flex items-center justify-between px-4 sm:px-8 py-3 border-b border-cyan-500/15 bg-[#03070a]/60 backdrop-blur-md z-30 select-none">
      {/* Left: Futuristic Brand Title */}
      <div className="flex items-center space-x-3">
        <div className="relative flex items-center justify-center w-7 h-7 rounded border border-cyan-400/50 bg-cyan-950/40">
          <Cpu className="w-4 h-4 text-cyan-300" />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
        </div>
        <div>
          <h1 className="text-sm sm:text-base font-orbitron font-extrabold tracking-[0.25em] text-cyan-300">
            VOICE FOR ALL
          </h1>
          <p className="text-[9px] font-rajdhani tracking-widest text-slate-400 uppercase -mt-0.5">
            AUTONOMOUS VOICE AI
          </p>
        </div>
      </div>

      {/* Right: Operational Status Badges */}
      <div className="flex items-center space-x-2 sm:space-x-3 text-[11px] font-rajdhani font-semibold">
        {/* Mock Mode Pill / Toggle */}
        <button
          type="button"
          onClick={onToggleMock}
          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
            mockMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20'
          }`}
          title="Click to toggle Mock Simulation vs Live Server mode"
        >
          <Activity className="w-3 h-3" />
          <span>{mockMode ? 'MOCK MODE' : 'LIVE API'}</span>
        </button>

        {/* System Online Status */}
        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300">
          <span className={`w-1.5 h-1.5 rounded-full ${isListening ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400'}`} />
          <span className="tracking-wider">ONLINE</span>
        </div>
      </div>
    </header>
  );
}
