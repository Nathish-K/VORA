import React from 'react';
import { ShieldCheck, Cpu, Wifi, WifiOff } from 'lucide-react';

/**
 * TopBar Component
 * Header featuring VOICEFORALL title, subtitle, centered glowing "SYSTEM ONLINE" bracket,
 * and live system status indicators.
 */
export function TopBar({
  isConnected = true,
  isBackendOnline = true,
  deviceConnectionState = 'CONNECTED',
  deviceDetails = {},
  onRetryConnection,
}) {
  return (
    <header className="relative w-full px-4 py-2 sm:px-6 flex items-center justify-between z-30 border-b border-cyan-500/20 bg-[#02060e]/80 backdrop-blur-md">
      {/* Top Outer Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

      {/* Left: Branding & Subtitle */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="text-xl sm:text-2xl font-black tracking-widest text-white drop-shadow-[0_0_10px_rgba(0,240,255,0.6)] font-mono">
            VOICE<span className="text-cyan-400">FORALL</span>
          </span>
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono tracking-wider uppercase border border-cyan-500/40 text-cyan-300 bg-cyan-950/30 rounded-sm">
            v1.0.0
          </span>
        </div>
        <span className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] text-cyan-400/70 uppercase">
          INTELLIGENT VOICE ASSISTANT
        </span>
      </div>

      {/* Center: Glowing Status Header Bracket */}
      <div className="hidden md:flex items-center justify-center">
        <div className="relative px-6 py-1 flex items-center gap-3 bg-cyan-950/20 border-x-2 border-cyan-500/60 clip-chamfer">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
          <span className="text-xs sm:text-sm font-mono tracking-[0.25em] font-bold text-cyan-300 uppercase drop-shadow-[0_0_6px_rgba(0,240,255,0.8)]">
            SYSTEM ONLINE
          </span>
        </div>
      </div>

      {/* Right: Connection & Health Indicator */}
      <div className="flex items-center gap-3">
        {/* Android Device Status Badge */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900/80 border border-cyan-500/30 font-mono text-[11px]">
          {deviceConnectionState === 'CHECKING' && (
            <span className="text-amber-400 flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              🟡 CONNECTING TO DEVICE...
            </span>
          )}

          {deviceConnectionState === 'CONNECTED' && (
            <span className="text-emerald-400 flex items-center gap-1.5" title={`${deviceDetails.device || 'Redmi K50i'} (${deviceDetails.ip || '10.170.111.133'}:${deviceDetails.port || 8080})`}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
              🟢 DEVICE CONNECTED
            </span>
          )}

          {deviceConnectionState === 'FAILED' && (
            <div className="flex items-center gap-2">
              <span className="text-rose-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                🔴 CONNECTION FAILED
              </span>
              {onRetryConnection && (
                <button
                  onClick={onRetryConnection}
                  className="px-2 py-0.5 text-[10px] uppercase tracking-wider bg-rose-950/60 border border-rose-500/50 text-rose-300 hover:bg-rose-900/80 transition rounded cursor-pointer"
                >
                  RETRY
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900/80 border border-cyan-500/30">
          <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="text-[11px] font-mono text-cyan-300 tracking-wider uppercase hidden xs:inline">
            CORE ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900/80 border border-cyan-500/30">
          {isConnected && isBackendOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px] font-mono text-cyan-300 tracking-wider">NET OK</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-mono text-amber-300 tracking-wider">OFFLINE</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
