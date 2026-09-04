import React, { useState } from 'react';
import { Volume2, Square, Smartphone, CheckCircle, XCircle, Terminal, ChevronRight, ChevronDown } from 'lucide-react';

/**
 * ResponsePanel Component (Assistant Activity)
 * Unified right-hand HUD panel combining live activity, questions, commands, and optional logs.
 */
export function ResponsePanel({
  transcription = '',
  answer = '',
  commandData = null,
  deviceResponse = null,
  isSpeaking = false,
  logs = [],
  onReplayAudio,
  onStopAudio,
}) {
  const [showLogs, setShowLogs] = useState(false);
  const hasActivity = Boolean(transcription || answer || commandData);

  return (
    <div className="relative p-4 rounded-lg border border-cyan-500/20 bg-[#030a16]/70 backdrop-blur-md flex flex-col justify-between gap-3 font-mono text-xs max-h-[calc(100vh-120px)] overflow-hidden">
      {/* Top Activity Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] tracking-[0.25em] text-cyan-400/60 uppercase">
            ASSISTANT ACTIVITY
          </span>
          <span className="text-xs font-bold text-cyan-300 tracking-wider">
            {isSpeaking ? '● SPEAKING...' : hasActivity ? '● RECENT INTERACTION' : '● STANDBY'}
          </span>
        </div>

        {answer && (
          <div className="flex items-center gap-1.5">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopAudio}
                className="flex items-center gap-1 px-2 py-0.5 text-[10px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded hover:bg-rose-900/60 transition cursor-pointer"
              >
                <Square className="w-2.5 h-2.5" /> STOP
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplayAudio}
                className="flex items-center gap-1 px-2 py-0.5 text-[10px] text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded hover:bg-cyan-900/60 transition cursor-pointer"
              >
                <Volume2 className="w-3 h-3" /> REPLAY
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Dynamic Content Area */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {hasActivity ? (
          <>
            {/* User Request */}
            {transcription && (
              <div className="p-2.5 rounded bg-slate-900/60 border border-cyan-500/10 space-y-1">
                <span className="text-[10px] text-cyan-400/80 font-bold tracking-wider uppercase">USER</span>
                <p className="text-slate-200 font-sans text-xs sm:text-sm leading-relaxed">{transcription}</p>
              </div>
            )}

            {/* Command Execution Card */}
            {commandData && (
              <div className="p-2.5 rounded bg-cyan-950/20 border border-cyan-500/30 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                    <span>COMMAND</span>
                  </div>
                  {deviceResponse?.success ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-bold text-[10px]">
                      <CheckCircle className="w-3 h-3 text-emerald-400" /> EXECUTED
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-400 font-bold text-[10px]">
                      <XCircle className="w-3 h-3 text-rose-400" /> {deviceResponse ? 'FAILED' : 'PENDING'}
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-300 flex justify-between">
                  <span className="text-slate-400 font-sans uppercase">{commandData.action?.replace('_', ' ') || 'ACTION'}</span>
                  <span className="text-cyan-300 font-bold">{commandData.app || commandData.query || ''}</span>
                </div>
              </div>
            )}

            {/* Assistant Response */}
            {answer && (
              <div className="p-2.5 rounded bg-cyan-950/10 border border-cyan-500/20 space-y-1">
                <span className="text-[10px] text-cyan-400/80 font-bold tracking-wider uppercase">ASSISTANT</span>
                <p className="text-cyan-100 font-sans text-xs sm:text-sm leading-relaxed">{answer}</p>
              </div>
            )}
          </>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center gap-1 text-cyan-400/30 text-center">
            <span className="text-xs">READY FOR VOICE OR TEXT</span>
            <span className="text-[10px] text-slate-500">Say a command or ask a question</span>
          </div>
        )}

        {/* Collapsible System Logs View */}
        {showLogs && (
          <div className="mt-3 p-2 rounded bg-black/80 border border-cyan-500/20 text-[10px] space-y-1 max-h-36 overflow-y-auto font-mono">
            <span className="text-[9px] text-cyan-400/60 font-bold uppercase tracking-wider block border-b border-cyan-500/10 pb-1">
              SYSTEM LOG TELEMETRY
            </span>
            {logs.slice(-10).map((log, idx) => (
              <div key={idx} className="flex items-center justify-between text-slate-400 leading-tight">
                <span className="truncate pr-2">{log.message}</span>
                <span className={`text-[9px] ${log.status === 'OK' ? 'text-cyan-400' : log.status === 'FAILED' ? 'text-rose-400' : 'text-slate-500'}`}>
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Log Toggle Action */}
      <div className="border-t border-cyan-500/10 pt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowLogs((prev) => !prev)}
          className="flex items-center gap-1 text-[10px] text-cyan-400/60 hover:text-cyan-300 transition cursor-pointer"
        >
          <Terminal className="w-3 h-3 text-cyan-400/60" />
          <span>SYSTEM LOG</span>
          {showLogs ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
}
