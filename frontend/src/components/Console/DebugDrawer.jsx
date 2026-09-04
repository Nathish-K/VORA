import React from 'react';
import { X, Radio, Brain, Volume2, Smartphone, Terminal, Activity, RefreshCw } from 'lucide-react';

/**
 * DebugDrawer Component
 * Slide-over drawer containing full developer diagnostics, subsystem statuses, and event logs.
 */
export function DebugDrawer({
  isOpen = false,
  onClose,
  statusText = 'READY TO LISTEN',
  speechRecognitionState = 'ACTIVE',
  naturalLanguageState = 'ACTIVE',
  voiceSynthesisState = 'ACTIVE',
  hasMicPermission = true,
  isBackendOnline = true,
  deviceConnectionState = 'CONNECTED',
  deviceDetails = {},
  logs = [],
  onRetryConnection,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md h-full bg-[#020713]/95 border-l border-cyan-500/25 p-5 sm:p-6 overflow-y-auto flex flex-col justify-between font-mono text-xs shadow-[-10px_0_30px_rgba(0,0,0,0.8)] animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm tracking-wider">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span>SYSTEM DIAGNOSTICS</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Engine State */}
          <div className="p-3 rounded-lg bg-slate-900/60 border border-cyan-500/20 space-y-1">
            <span className="text-[10px] text-cyan-400/70 font-bold uppercase tracking-wider">PRIMARY STATE</span>
            <div className="text-cyan-200 font-bold">{statusText}</div>
          </div>

          {/* Subsystems */}
          <div className="space-y-2">
            <span className="text-[10px] text-cyan-400/70 font-bold uppercase tracking-wider">CORE SUBSYSTEMS</span>
            <div className="space-y-1.5 text-slate-300">
              <div className="flex items-center justify-between p-2 rounded bg-slate-900/40 border border-cyan-500/10 text-[11px]">
                <div className="flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Speech Recognition</span>
                </div>
                <span className="text-[10px] font-bold text-cyan-400">
                  {hasMicPermission ? speechRecognitionState : 'OFFLINE'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-slate-900/40 border border-cyan-500/10 text-[11px]">
                <div className="flex items-center gap-2">
                  <Brain className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Natural Language (Gemini)</span>
                </div>
                <span className="text-[10px] font-bold text-cyan-400">
                  {isBackendOnline ? naturalLanguageState : 'OFFLINE'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-slate-900/40 border border-cyan-500/10 text-[11px]">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Voice Synthesis (TTS)</span>
                </div>
                <span className="text-[10px] font-bold text-cyan-400">
                  {voiceSynthesisState}
                </span>
              </div>
            </div>
          </div>

          {/* Android Device Diagnostics */}
          <div className="space-y-2">
            <span className="text-[10px] text-cyan-400/70 font-bold uppercase tracking-wider">ANDROID CONTROLLER</span>
            <div className="p-3 rounded-lg bg-slate-900/40 border border-cyan-500/10 space-y-2 text-[11px] text-slate-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-cyan-300">
                  <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{deviceDetails.device || 'Redmi K50i'}</span>
                </div>
                <span className={`text-[10px] font-bold ${
                  deviceConnectionState === 'CONNECTED'
                    ? 'text-emerald-400'
                    : deviceConnectionState === 'CHECKING'
                    ? 'text-amber-400 animate-pulse'
                    : 'text-rose-400'
                }`}>
                  {deviceConnectionState === 'CONNECTED' ? '● CONNECTED' : deviceConnectionState === 'CHECKING' ? '● POLLING' : '● OFFLINE'}
                </span>
              </div>

              <div className="text-[10px] text-slate-400 space-y-0.5">
                <div>Server URL: <span className="text-cyan-300">{deviceDetails.ip || '192.168.137.208'}:{deviceDetails.port || 8080}</span></div>
                <div>Status message: <span className="text-slate-300">{deviceDetails.message || 'Ready'}</span></div>
              </div>

              {deviceConnectionState === 'FAILED' && onRetryConnection && (
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="w-full mt-1 py-1 flex items-center justify-center gap-1.5 text-[10px] uppercase font-bold tracking-wider bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900 rounded transition cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry Connection
                </button>
              )}
            </div>
          </div>

          {/* System Event Logs */}
          <div className="space-y-2">
            <span className="text-[10px] text-cyan-400/70 font-bold uppercase tracking-wider">EVENT LOGS</span>
            <div className="p-2.5 rounded-lg bg-black/60 border border-cyan-500/15 max-h-48 overflow-y-auto space-y-1 text-[10px]">
              {logs.slice(-20).map((log, idx) => (
                <div key={idx} className="flex items-center justify-between text-slate-400 leading-tight">
                  <span className="truncate pr-2">{log.message}</span>
                  <span className={`text-[9px] shrink-0 ${
                    log.status === 'OK'
                      ? 'text-cyan-400'
                      : log.status === 'ACTIVE'
                      ? 'text-amber-400'
                      : log.status === 'FAILED'
                      ? 'text-rose-400'
                      : 'text-slate-500'
                  }`}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-cyan-500/10 pt-3 text-center text-[10px] text-slate-500">
          VoiceForAll Diagnostic Interface
        </div>
      </div>
    </div>
  );
}
