import React from 'react';
import { Radio, Brain, Volume2, Activity, Globe } from 'lucide-react';

/**
 * StatusPanel Component
 * Displays system state and readiness of core voice assistant sub-modules.
 */
export function StatusPanel({
  statusText = 'READY TO LISTEN',
  speechRecognitionState = 'ACTIVE',
  naturalLanguageState = 'ACTIVE',
  voiceSynthesisState = 'ACTIVE',
  systemHealthState = 'OPTIMAL',
  hasMicPermission = true,
  isBackendOnline = true,
  isAndroidConnected = true,
  deviceConnectionState = 'CONNECTED',
  deviceDetails = {},
  onRetryConnection,
}) {
  // Derive status badge styling
  const getStatusColor = (val) => {
    if (val === 'ACTIVE' || val === 'OPTIMAL' || val === 'ONLINE' || val === 'CONNECTED') {
      return 'text-cyan-400 border-cyan-500/40 bg-cyan-950/30';
    }
    if (val === 'DEGRADED' || val === 'STANDBY' || val === 'CHECKING') {
      return 'text-amber-400 border-amber-500/40 bg-amber-950/30';
    }
    return 'text-red-400 border-red-500/40 bg-red-950/30';
  };

  return (
    <div className="relative p-3.5 sm:p-4 rounded border border-cyan-500/30 bg-[#030a16]/80 backdrop-blur-md glow-box-cyan flex flex-col gap-3">
      {/* Top Header & Planet Wireframe Graphic */}
      <div className="flex items-center gap-3 border-b border-cyan-500/20 pb-2.5">
        <div className="relative w-10 h-10 rounded-full border border-cyan-400/40 flex items-center justify-center bg-cyan-950/40">
          <Globe className="w-6 h-6 text-cyan-400 animate-hud-spin-slow" />
          <div className="absolute inset-0 rounded-full border border-cyan-400/20 animate-ping opacity-30" />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-mono tracking-widest text-cyan-400/70 uppercase">
            STATUS
          </span>
          <span className="text-xs sm:text-sm font-mono font-bold tracking-wider text-cyan-300 drop-shadow-[0_0_6px_rgba(0,240,255,0.8)]">
            {statusText}
          </span>
        </div>
      </div>

      {/* Module Status List */}
      <div className="space-y-2 font-mono text-[11px] sm:text-xs">
        {/* Speech Recognition */}
        <div className="flex items-center justify-between p-1.5 rounded bg-slate-900/60 border border-cyan-500/10">
          <div className="flex items-center gap-2 text-slate-300">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            <span>Speech Recognition</span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusColor(hasMicPermission ? speechRecognitionState : 'OFFLINE')}`}>
            {hasMicPermission ? speechRecognitionState : 'OFFLINE'}
          </span>
        </div>

        {/* Natural Language NLP */}
        <div className="flex items-center justify-between p-1.5 rounded bg-slate-900/60 border border-cyan-500/10">
          <div className="flex items-center gap-2 text-slate-300">
            <Brain className="w-3.5 h-3.5 text-cyan-400" />
            <span>Natural Language</span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusColor(isBackendOnline ? naturalLanguageState : 'OFFLINE')}`}>
            {isBackendOnline ? naturalLanguageState : 'OFFLINE'}
          </span>
        </div>

        {/* Voice Synthesis TTS */}
        <div className="flex items-center justify-between p-1.5 rounded bg-slate-900/60 border border-cyan-500/10">
          <div className="flex items-center gap-2 text-slate-300">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Voice Synthesis</span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusColor(voiceSynthesisState)}`}>
            {voiceSynthesisState}
          </span>
        </div>

        {/* Android Device Status */}
        <div className="flex flex-col p-1.5 rounded bg-slate-900/60 border border-cyan-500/10 gap-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>Android Device</span>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusColor(deviceConnectionState)}`}>
              {deviceConnectionState}
            </span>
          </div>

          {deviceConnectionState === 'CONNECTED' && (
            <div className="text-[10px] text-cyan-300/80 pl-5 pt-0.5 flex flex-col gap-0.5">
              <div>Device: <span className="text-white font-semibold">{deviceDetails.device || 'Redmi K50i'}</span></div>
              <div>Server: <span className="text-emerald-400 font-semibold">{deviceDetails.ip || '10.170.111.133'}:{deviceDetails.port || 8080}</span></div>
            </div>
          )}

          {deviceConnectionState === 'CHECKING' && (
            <div className="text-[10px] text-amber-300/80 pl-5 pt-0.5">
              Polling Android server (15s max window)...
            </div>
          )}

          {deviceConnectionState === 'FAILED' && (
            <div className="text-[10px] text-rose-300 pl-5 pt-1 flex flex-col gap-1.5">
              <div className="font-semibold text-rose-400">Android server not reachable</div>
              <div className="text-[9px] text-slate-400 leading-snug">
                1. VoiceForAllDevice app running on phone<br/>
                2. Same Wi-Fi/hotspot network<br/>
                3. Check ANDROID_BASE_URL in .env
              </div>
              {onRetryConnection && (
                <button
                  onClick={onRetryConnection}
                  className="w-full py-1 text-[10px] uppercase font-bold tracking-wider bg-rose-950/80 border border-rose-500/60 text-rose-200 hover:bg-rose-900 transition rounded cursor-pointer mt-1"
                >
                  RETRY CONNECTION
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
