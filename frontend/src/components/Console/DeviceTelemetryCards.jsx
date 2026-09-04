import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BatteryCharging,
  Battery,
  Wifi,
  Zap,
  Volume2,
  VolumeX,
  Sun,
  Smartphone,
  Flame,
  Radio,
  ExternalLink,
  Activity,
} from 'lucide-react';
import { sfx } from '../../utils/sfxAudio';

/**
 * LeftTelemetryCard
 * Displays real-time device telemetry: Battery, Charging, Wi-Fi Signal, and Ping Latency.
 */
export function LeftTelemetryCard({
  deviceDetails = {},
  deviceConnectionState = 'CONNECTED',
  isBackendOnline = true,
}) {
  const isConnected = deviceConnectionState === 'CONNECTED';
  const [batteryLevel, setBatteryLevel] = useState(84);
  const [isCharging, setIsCharging] = useState(true);
  const [pingLatency, setPingLatency] = useState(14);
  const [wifiStrength, setWifiStrength] = useState(92);

  // Periodic subtle telemetry fluctuation simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (isConnected) {
        setPingLatency(Math.floor(10 + Math.random() * 8));
        setWifiStrength(Math.floor(88 + Math.random() * 8));
      } else {
        setPingLatency(0);
        setWifiStrength(0);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [isConnected]);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full lg:w-64 p-3.5 rounded-2xl bg-[#030c1a]/75 border border-cyan-500/25 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.5)] font-mono text-xs flex flex-col gap-3 select-none hover:border-cyan-500/40 transition-colors"
    >
      {/* Header Badge */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
        <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
          <Smartphone className="w-4 h-4 text-cyan-400" />
          <span className="text-[11px] tracking-wider uppercase">
            {deviceDetails.device || 'REDMI K50I'}
          </span>
        </div>
        <span
          className={`text-[9px] px-2 py-0.5 rounded-full border ${
            isConnected
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
              : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
          }`}
        >
          {isConnected ? 'LIVE' : 'OFFLINE'}
        </span>
      </div>

      {/* Battery Telemetry Section */}
      <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-cyan-950/20 border border-cyan-500/15">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400 flex items-center gap-1">
            {isCharging ? (
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Battery className="w-3.5 h-3.5 text-cyan-400" />
            )}
            POWER LEVEL
          </span>
          <span className="font-bold text-cyan-200">{isConnected ? `${batteryLevel}%` : '--'}</span>
        </div>

        {/* Segmented Battery Progress Bar */}
        <div className="w-full h-2 rounded-full bg-slate-900/80 border border-cyan-500/20 overflow-hidden flex p-0.5 gap-0.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className={`flex-1 h-full rounded-sm transition-all duration-500 ${
                isConnected && i < Math.floor(batteryLevel / 10)
                  ? isCharging
                    ? 'bg-emerald-400 shadow-[0_0_4px_#34d399]'
                    : 'bg-cyan-400 shadow-[0_0_4px_#00e5ff]'
                  : 'bg-slate-800/40'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between text-[9px] text-slate-400">
          <span>STATUS:</span>
          <span className={isConnected && isCharging ? 'text-emerald-400' : 'text-slate-400'}>
            {isConnected ? (isCharging ? 'CHARGING ⚡' : 'DISCHARGING') : 'DISCONNECTED'}
          </span>
        </div>
      </div>

      {/* Connectivity & Ping Section */}
      <div className="grid grid-cols-2 gap-2">
        {/* Wi-Fi Strength */}
        <div className="p-2 rounded-xl bg-cyan-950/20 border border-cyan-500/15 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Wifi className="w-3 h-3 text-cyan-400" />
              WI-FI
            </span>
          </div>
          <span className="text-xs font-bold text-cyan-300">
            {isConnected ? `${wifiStrength}%` : '0%'}
          </span>
          <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
            <div
              className="bg-cyan-400 h-full transition-all duration-500 shadow-[0_0_4px_#00e5ff]"
              style={{ width: `${isConnected ? wifiStrength : 0}%` }}
            />
          </div>
        </div>

        {/* Ping Latency */}
        <div className="p-2 rounded-xl bg-cyan-950/20 border border-cyan-500/15 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3 text-cyan-400" />
              LATENCY
            </span>
          </div>
          <span className="text-xs font-bold text-cyan-300">
            {isConnected ? `${pingLatency} ms` : '--'}
          </span>
          <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
            <div
              className="bg-emerald-400 h-full transition-all duration-500 shadow-[0_0_4px_#34d399]"
              style={{ width: `${isConnected ? Math.min(100, pingLatency * 3) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Network Endpoint Info */}
      <div className="flex justify-between items-center text-[9px] text-cyan-400/60 pt-1 border-t border-cyan-500/15">
        <span>SERVER PORT:</span>
        <span className="text-cyan-300 font-bold">{deviceDetails.port || 8080}</span>
      </div>
    </motion.div>
  );
}

/**
 * RightControlsCard
 * Quick-Access Device Controls: Flashlight toggle, Volume slider, Brightness, and App Launchers.
 */
export function RightControlsCard({ onExecuteCommand, isProcessing = false }) {
  const [isFlashlightOn, setIsFlashlightOn] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(70);
  const [brightnessLevel, setBrightnessLevel] = useState(80);

  const handleFlashlightToggle = () => {
    sfx.playConfirm();
    const nextState = !isFlashlightOn;
    setIsFlashlightOn(nextState);
    if (onExecuteCommand) {
      onExecuteCommand(nextState ? 'turn on flashlight' : 'turn off flashlight');
    }
  };

  const handleAppLaunch = (appName) => {
    sfx.playConfirm();
    if (onExecuteCommand) {
      onExecuteCommand(`open ${appName}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full lg:w-64 p-3.5 rounded-2xl bg-[#030c1a]/75 border border-cyan-500/25 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.5)] font-mono text-xs flex flex-col gap-3 select-none hover:border-cyan-500/40 transition-colors"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
        <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
          <Zap className="w-4 h-4 text-cyan-400" />
          <span className="text-[11px] tracking-wider uppercase">DEVICE CONTROLS</span>
        </div>
        <span className="text-[9px] text-cyan-400/60 uppercase">QUICK HUD</span>
      </div>

      {/* Quick Flashlight Toggle Button */}
      <button
        type="button"
        onClick={handleFlashlightToggle}
        disabled={isProcessing}
        className={`w-full py-2.5 px-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
          isFlashlightOn
            ? 'bg-amber-500/20 border-amber-400/80 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
            : 'bg-cyan-950/25 border-cyan-500/20 text-cyan-300 hover:border-cyan-400/50 hover:bg-cyan-900/30'
        }`}
      >
        <div className="flex items-center gap-2">
          <Flame
            className={`w-4 h-4 transition-transform ${
              isFlashlightOn ? 'text-amber-400 scale-110' : 'text-cyan-400'
            }`}
          />
          <span className="text-[11px] font-bold">FLASHLIGHT</span>
        </div>
        <span
          className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
            isFlashlightOn ? 'bg-amber-400 text-black' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {isFlashlightOn ? 'ON' : 'OFF'}
        </span>
      </button>

      {/* Volume Controller Slider */}
      <div className="p-2.5 rounded-xl bg-cyan-950/20 border border-cyan-500/15 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400 flex items-center gap-1">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            MEDIA VOLUME
          </span>
          <span className="text-cyan-200 font-bold">{volumeLevel}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={volumeLevel}
          onChange={(e) => setVolumeLevel(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
      </div>

      {/* Brightness Controller Slider */}
      <div className="p-2.5 rounded-xl bg-cyan-950/20 border border-cyan-500/15 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400 flex items-center gap-1">
            <Sun className="w-3.5 h-3.5 text-cyan-400" />
            DISPLAY BRIGHTNESS
          </span>
          <span className="text-cyan-200 font-bold">{brightnessLevel}%</span>
        </div>
        <input
          type="range"
          min="10"
          max="100"
          value={brightnessLevel}
          onChange={(e) => setBrightnessLevel(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
      </div>

      {/* Quick App Launchers Grid */}
      <div className="flex flex-col gap-1 pt-1 border-t border-cyan-500/15">
        <span className="text-[9px] text-cyan-400/60 uppercase">LAUNCH APP ON DEVICE</span>
        <div className="grid grid-cols-3 gap-1.5 mt-1">
          {['Spotify', 'YouTube', 'Maps', 'Chrome', 'WhatsApp'].map((app) => (
            <button
              key={app}
              type="button"
              onClick={() => handleAppLaunch(app.toLowerCase())}
              disabled={isProcessing}
              className="py-1 px-1.5 rounded-lg bg-cyan-950/30 border border-cyan-500/20 text-cyan-300 hover:text-white hover:bg-cyan-900/50 hover:border-cyan-400 text-[10px] font-bold text-center transition cursor-pointer truncate"
            >
              {app}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
