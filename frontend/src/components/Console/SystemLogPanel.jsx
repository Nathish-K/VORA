import React, { useEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';

/**
 * SystemLogPanel Component
 * Displays a live terminal-style log output reflecting real system events and pipeline stages.
 */
export function SystemLogPanel({ logs = [] }) {
  const scrollRef = useRef(null);

  // Auto scroll to latest log line
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="p-3.5 rounded border border-cyan-500/30 bg-[#030a16]/80 backdrop-blur-md glow-box-cyan flex flex-col gap-2 h-44 sm:h-52">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1.5">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-mono font-bold text-cyan-300 tracking-wider uppercase">
            SYSTEM LOG
          </span>
        </div>
        <span className="text-[9px] font-mono text-cyan-400/60 uppercase">
          LIVE EVENTS
        </span>
      </div>

      {/* Terminal Log Output */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[10px] sm:text-[11px] pr-1 select-text"
      >
        {logs.length === 0 ? (
          <div className="text-cyan-400/40 py-2 text-center italic">Initializing System Log...</div>
        ) : (
          logs.map((item, idx) => (
            <div key={idx} className="flex items-start justify-between gap-2 text-slate-300 leading-tight">
              <span className="text-cyan-400/80 shrink-0">&gt;</span>
              <span className="flex-1 break-words">{item.message}</span>
              {item.status && (
                <span className={`shrink-0 font-bold px-1.5 py-0.2 rounded text-[9px] ${
                  item.status === 'OK' || item.status === 'READY' || item.status === 'EXECUTED'
                    ? 'text-cyan-300 bg-cyan-950/60 border border-cyan-500/40'
                    : item.status === 'FAILED' || item.status === 'ERROR'
                    ? 'text-red-400 bg-red-950/60 border border-red-500/40'
                    : 'text-amber-300 bg-amber-950/60 border border-amber-500/40'
                }`}>
                  [{item.status}]
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
