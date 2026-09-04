import React from 'react';
import { Volume2, Square, Smartphone, CheckCircle, XCircle, X } from 'lucide-react';

/**
 * FloatingResponseCard Component
 * Sleek, non-intrusive floating card that displays the latest query, command, and assistant answer.
 */
export function FloatingResponseCard({
  transcription = '',
  answer = '',
  commandData = null,
  deviceResponse = null,
  isSpeaking = false,
  onReplayAudio,
  onStopAudio,
  onDismiss,
}) {
  const hasContent = Boolean(transcription || answer || commandData);
  if (!hasContent) return null;

  return (
    <div className="w-full max-w-xl mx-auto mt-4 p-4 rounded-2xl bg-[#030a16]/85 border border-cyan-500/30 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.7)] font-mono text-xs animate-in fade-in slide-in-from-bottom-3 duration-200">
      {/* Top Card Controls */}
      <div className="flex items-center justify-between border-b border-cyan-500/15 pb-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#00e5ff]" />
          <span className="text-[10px] font-bold text-cyan-400/80 uppercase tracking-widest">
            {isSpeaking ? 'VORA SPEAKING' : 'INTERACTION'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {answer && (
            <div>
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={onStopAudio}
                  className="flex items-center gap-1 px-2 py-0.5 text-[10px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-md hover:bg-rose-900/60 transition cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5" /> STOP
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onReplayAudio}
                  className="flex items-center gap-1 px-2 py-0.5 text-[10px] text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-md hover:bg-cyan-900/60 transition cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> REPLAY
                </button>
              )}
            </div>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="text-slate-400 hover:text-white transition p-0.5 cursor-pointer"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* User Query */}
      {transcription && (
        <div className="mb-2.5">
          <span className="text-[9px] text-cyan-400/60 font-bold uppercase tracking-wider block mb-0.5">USER</span>
          <p className="text-slate-200 font-sans text-xs sm:text-sm leading-relaxed font-normal">
            "{transcription}"
          </p>
        </div>
      )}

      {/* Command Executed Badge */}
      {commandData && (
        <div className="mb-2.5 p-2 rounded-lg bg-cyan-950/25 border border-cyan-500/25 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400 uppercase text-[10px]">COMMAND:</span>
            <span className="text-cyan-300 font-bold uppercase tracking-wider">
              {commandData.action?.replace('_', ' ')}
            </span>
          </div>

          {deviceResponse?.success ? (
            <span className="flex items-center gap-1 text-emerald-400 font-bold text-[10px]">
              <CheckCircle className="w-3 h-3" /> EXECUTED
            </span>
          ) : (
            <span className="flex items-center gap-1 text-rose-400 font-bold text-[10px]">
              <XCircle className="w-3 h-3" /> {deviceResponse ? 'FAILED' : 'PENDING'}
            </span>
          )}
        </div>
      )}

      {/* VORA Assistant Response */}
      {answer && (
        <div className="mt-1">
          <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider block mb-0.5">VORA</span>
          <p className="text-cyan-100 font-sans text-xs sm:text-sm leading-relaxed font-medium">
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}
