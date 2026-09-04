import React, { useState, useRef, useEffect } from 'react';
import { Smartphone, RefreshCw, Terminal, X, Volume2, VolumeX, Radio, Sparkles, History } from 'lucide-react';
import { PERSONAS } from '../../config/personas';

/**
 * TopBar Component
 * Sleek, minimal header with branding, Persona switcher, system status, device popover, Memory toggle, Wake Word toggle, SFX audio toggle, and debug drawer toggle.
 */
export function TopBar({
  isConnected = true,
  isBackendOnline = true,
  deviceConnectionState = 'CONNECTED',
  deviceDetails = {},
  isSfxMuted = false,
  onToggleSfx,
  isWakeWordEnabled = true,
  onToggleWakeWord,
  activePersonaId = 'JARVIS',
  onSelectPersona,
  onToggleMemory,
  isMemoryOpen = false,
  historyCount = 0,
  onRetryConnection,
  onToggleDebug,
  isDebugOpen = false,
}) {
  const [showDevicePopover, setShowDevicePopover] = useState(false);
  const popoverRef = useRef(null);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setShowDevicePopover(false);
      }
    };
    if (showDevicePopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDevicePopover]);

  return (
    <header className="relative w-full px-5 py-3 sm:px-8 flex items-center justify-between z-40 bg-transparent">
      {/* Left: Clean Futuristic Branding */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="text-lg sm:text-xl font-black tracking-widest text-white font-mono drop-shadow-[0_0_12px_rgba(0,229,255,0.4)]">
            VOICE<span className="text-cyan-400">FORALL</span>
          </span>
        </div>
        <span className="text-[9px] font-mono tracking-[0.25em] text-cyan-400/50 uppercase">
          INTELLIGENT VOICE ASSISTANT
        </span>
      </div>

      {/* Right: Clean Minimal Status & Device Pill */}
      <div className="flex items-center gap-3 font-mono text-xs">
        {/* System Online Status */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/20 border border-cyan-500/20 text-cyan-300 text-[11px]">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#00e5ff]" />
          <span className="tracking-wider">SYSTEM ONLINE</span>
        </div>

        {/* Device Status Trigger Badge with Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setShowDevicePopover((prev) => !prev)}
            className={`flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] transition cursor-pointer ${deviceConnectionState === 'CONNECTED'
                ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 hover:border-emerald-400/60'
                : deviceConnectionState === 'CHECKING'
                  ? 'bg-amber-950/20 border-amber-500/30 text-amber-400 animate-pulse hover:border-amber-400/60'
                  : 'bg-rose-950/20 border-rose-500/30 text-rose-400 hover:border-rose-400/60'
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${deviceConnectionState === 'CONNECTED'
                  ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                  : deviceConnectionState === 'CHECKING'
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
                }`}
            />
            <span className="tracking-wider">
              {deviceConnectionState === 'CONNECTED'
                ? 'DEVICE CONNECTED'
                : deviceConnectionState === 'CHECKING'
                  ? 'CONNECTING...'
                  : 'DEVICE OFFLINE'}
            </span>
          </button>

          {/* Interactive Device Popover */}
          {showDevicePopover && (
            <div className="absolute right-0 mt-2 w-72 p-4 rounded-xl bg-[#030a16]/95 border border-cyan-500/30 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 flex flex-col gap-3 font-mono text-xs animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
                <div className="flex items-center gap-2 text-cyan-300 font-bold">
                  <Smartphone className="w-4 h-4 text-cyan-400" />
                  <span>ANDROID DEVICE</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDevicePopover(false)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {deviceConnectionState === 'CONNECTED' ? (
                <div className="space-y-2 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Device:</span>
                    <span className="text-white font-medium">{deviceDetails.device || 'Redmi K50i'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Server:</span>
                    <span className="text-emerald-400 font-medium">
                      {deviceDetails.ip || '192.168.137.208'}:{deviceDetails.port || 8080}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 text-emerald-400 text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                    <span>Connected & Ready for Commands</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-rose-300 text-[11px]">
                  <p>Android device server unreachable on port 8080.</p>
                  <p className="text-[10px] text-slate-400">
                    Ensure VoiceForAllDevice is running on your phone connected to the same Wi-Fi network.
                  </p>
                  {onRetryConnection && (
                    <button
                      type="button"
                      onClick={() => {
                        onRetryConnection();
                        setShowDevicePopover(false);
                      }}
                      className="w-full mt-2 py-1.5 flex items-center justify-center gap-2 text-[10px] uppercase font-bold tracking-wider bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900 rounded transition cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      RETRY CONNECTION
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Wake Word Hands-Free Toggle Button */}
        {onToggleWakeWord && (
          <button
            type="button"
            onClick={onToggleWakeWord}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] transition cursor-pointer ${isWakeWordEnabled
                ? 'bg-cyan-950/30 border-cyan-400 text-cyan-300 shadow-[0_0_8px_rgba(0,229,255,0.25)]'
                : 'bg-slate-900/40 border-slate-700 text-slate-500 hover:text-slate-400'
              }`}
            title={isWakeWordEnabled ? 'Hands-Free "Hey Jarvis" active' : 'Enable Hands-Free "Hey Jarvis"'}
          >
            <Radio className={`w-3.5 h-3.5 ${isWakeWordEnabled ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="hidden sm:inline tracking-wider">{isWakeWordEnabled ? 'WAKE: ON' : 'WAKE: OFF'}</span>
          </button>
        )}

        {/* SFX Audio Mute/Unmute Button */}
        {onToggleSfx && (
          <button
            type="button"
            onClick={onToggleSfx}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] transition cursor-pointer ${isSfxMuted
                ? 'bg-slate-900/40 border-slate-700 text-slate-500 hover:text-slate-400'
                : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-300 hover:border-cyan-400'
              }`}
            title={isSfxMuted ? 'Unmute Sci-Fi SFX' : 'Mute Sci-Fi SFX'}
          >
            {isSfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline tracking-wider">{isSfxMuted ? 'SFX MUTED' : 'SFX'}</span>
          </button>
        )}

        {/* Conversation Memory / Voice Log Button */}
        {onToggleMemory && (
          <button
            type="button"
            onClick={onToggleMemory}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] transition cursor-pointer ${
              isMemoryOpen
                ? 'bg-cyan-900/40 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(0,229,255,0.3)]'
                : 'bg-cyan-950/25 border-cyan-500/20 text-cyan-300 hover:border-cyan-400/50'
            }`}
            title="Open Conversation Memory & Timeline"
          >
            <History className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline tracking-wider">MEMORY</span>
            {historyCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/30 text-[9px] text-cyan-200 font-bold">
                {historyCount}
              </span>
            )}
          </button>
        )}

        {/* Debug / System Drawer Button */}
        <button
          type="button"
          onClick={onToggleDebug}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] transition cursor-pointer ${isDebugOpen
              ? 'bg-cyan-900/40 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(0,229,255,0.3)]'
              : 'bg-slate-900/40 border-cyan-500/20 text-cyan-400/70 hover:text-cyan-300 hover:border-cyan-500/40'
            }`}
          title="Toggle System Diagnostics & Logs"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline tracking-wider">SYSTEM</span>
        </button>
      </div>
    </header>
  );
}
