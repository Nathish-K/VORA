import React from 'react';
import { Radio, Brain, Volume2, Smartphone } from 'lucide-react';

/**
 * StatusPanel Component
 * Streamlined Left HUD Panel displaying System Status and Android Device integration.
 */
export function StatusPanel({
  statusText = 'READY TO LISTEN',
  speechRecognitionState = 'ACTIVE',
  naturalLanguageState = 'ACTIVE',
  voiceSynthesisState = 'ACTIVE',
  hasMicPermission = true,
  isBackendOnline = true,
  deviceConnectionState = 'CONNECTED',
  deviceDetails = {},
  onRetryConnection,
}) {
  return (
    <div className="relative p-4 rounded-lg border border-cyan-500/20 bg-[#030a16]/70 backdrop-blur-md flex flex-col gap-4 font-mono text-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] tracking-[0.25em] text-cyan-400/60 uppercase">
            SYSTEM STATUS
          </span>
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs tracking-wider">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#00e5ff]" />
            <span>{statusText}</span>
          </div>
        </div>
      </div>

      {/* Subsystem Rows */}
      <div className="flex flex-col gap-2.5 text-slate-300">
        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-cyan-400/70" />
            <span>Speech Recognition</span>
          </div>
          <span className="text-[10px] font-bold text-cyan-400">
            {hasMicPermission ? speechRecognitionState : 'OFFLINE'}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <Brain className="w-3.5 h-3.5 text-cyan-400/70" />
            <span>Natural Language (Gemini)</span>
          </div>
          <span className="text-[10px] font-bold text-cyan-400">
            {isBackendOnline ? naturalLanguageState : 'OFFLINE'}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400/70" />
            <span>Voice Synthesis</span>
          </div>
          <span className="text-[10px] font-bold text-cyan-400">
            {voiceSynthesisState}
          </span>
        </div>
      </div>

      {/* Android Device Section */}
      <div className="border-t border-cyan-500/20 pt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-[11px] tracking-wider">
            <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
            <span>ANDROID DEVICE</span>
          </div>
          <span className={`text-[10px] font-bold ${
            deviceConnectionState === 'CONNECTED'
              ? 'text-emerald-400'
              : deviceConnectionState === 'CHECKING'
              ? 'text-amber-400 animate-pulse'
              : 'text-rose-400'
          }`}>
            {deviceConnectionState === 'CONNECTED' ? '● CONNECTED' : deviceConnectionState === 'CHECKING' ? '● POLLING...' : '● OFFLINE'}
          </span>
        </div>

        {deviceConnectionState === 'CONNECTED' && (
          <div className="text-[11px] text-slate-300/90 pl-5 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Device:</span>
              <span className="text-white font-medium">{deviceDetails.device || 'Redmi K50i'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Server:</span>
              <span className="text-emerald-400 font-medium">{deviceDetails.ip || '192.168.137.208'}:{deviceDetails.port || 8080}</span>
            </div>
          </div>
        )}

        {deviceConnectionState === 'CHECKING' && (
          <div className="text-[10px] text-amber-300/80 pl-5">
            Connecting to phone on port 8080...
          </div>
        )}

        {deviceConnectionState === 'FAILED' && (
          <div className="text-[10px] text-rose-300 pl-5 flex flex-col gap-1.5">
            <span>Connect your VoiceForAllDevice server.</span>
            {onRetryConnection && (
              <button
                type="button"
                onClick={onRetryConnection}
                className="w-full py-1 text-[10px] uppercase font-bold tracking-wider bg-rose-950/80 border border-rose-500/40 text-rose-200 hover:bg-rose-900 transition rounded cursor-pointer mt-1"
              >
                RETRY CONNECTION
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
