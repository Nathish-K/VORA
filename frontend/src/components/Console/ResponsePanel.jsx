import React from 'react';
import { MessageSquare, Volume2, Square, Smartphone, CheckCircle, XCircle } from 'lucide-react';

/**
 * ResponsePanel Component
 * Displays the real-time assistant response, transcription query, and device command execution details.
 */
export function ResponsePanel({
  transcription = '',
  answer = '',
  commandData = null,
  deviceResponse = null,
  isSpeaking = false,
  onReplayAudio,
  onStopAudio,
}) {
  const hasContent = Boolean(transcription || answer || commandData);

  return (
    <div className="p-3.5 sm:p-4 rounded border border-cyan-500/30 bg-[#030a16]/80 backdrop-blur-md glow-box-cyan flex flex-col gap-3 min-h-[140px] justify-between">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-mono font-bold text-cyan-300 tracking-wider uppercase">
            REAL-TIME RESPONSE
          </span>
        </div>
        {answer && (
          <div className="flex items-center gap-2">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopAudio}
                className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-red-400 bg-red-950/40 border border-red-500/40 rounded hover:bg-red-900/60 transition-colors"
              >
                <Square className="w-2.5 h-2.5" /> STOP
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplayAudio}
                className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-500/40 rounded hover:bg-cyan-900/60 transition-colors"
              >
                <Volume2 className="w-3 h-3" /> REPLAY
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Response Content */}
      {hasContent ? (
        <div className="space-y-3 font-mono text-xs">
          {/* User Query */}
          {transcription && (
            <div className="flex flex-col gap-1 p-2 rounded bg-slate-900/70 border border-cyan-500/20">
              <span className="text-[10px] text-cyan-400 font-bold tracking-wider">USER:</span>
              <p className="text-slate-200 leading-relaxed font-sans">{transcription}</p>
            </div>
          )}

          {/* Device Command Result Card */}
          {commandData && (
            <div className="p-2.5 rounded bg-cyan-950/30 border border-cyan-500/40 space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1">
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                  <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>COMMAND DETECTED</span>
                </div>
                {deviceResponse?.success ? (
                  <span className="flex items-center gap-1 text-cyan-300 font-bold">
                    <CheckCircle className="w-3.5 h-3.5 text-cyan-400" /> EXECUTED
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-red-400 font-bold">
                    <XCircle className="w-3.5 h-3.5 text-red-400" /> {deviceResponse ? 'FAILED' : 'PENDING'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-slate-300 pt-1 text-[10px]">
                <div><span className="text-slate-400">ACTION:</span> <span className="text-cyan-300 font-bold">{commandData.action || 'N/A'}</span></div>
                <div><span className="text-slate-400">TARGET:</span> <span className="text-cyan-300 font-bold">{commandData.app || commandData.query || 'N/A'}</span></div>
                {deviceResponse?.message && (
                  <div className="col-span-2 text-slate-300"><span className="text-slate-400">RESULT:</span> {deviceResponse.message}</div>
                )}
              </div>
            </div>
          )}

          {/* Assistant Answer */}
          {answer && (
            <div className="flex flex-col gap-1 p-2.5 rounded bg-cyan-950/20 border border-cyan-500/30">
              <span className="text-[10px] text-cyan-400 font-bold tracking-wider">ASSISTANT:</span>
              <p className="text-cyan-100 leading-relaxed font-sans font-medium">{answer}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="py-4 flex flex-col items-center justify-center gap-1 text-cyan-400/40 font-mono text-xs text-center border border-dashed border-cyan-500/20 rounded">
          <span>AWAITING INPUT</span>
          <span className="text-[10px] text-slate-500">Speak or enter a command below</span>
        </div>
      )}
    </div>
  );
}
