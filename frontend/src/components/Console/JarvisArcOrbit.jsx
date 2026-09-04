import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, Loader2, Volume2 } from 'lucide-react';

/**
 * JarvisArcOrbit Component
 * Faithful J.A.R.V.I.S / Arc Reactor HUD with:
 * - Real-Time Audio Spectrum Oscilloscope Ring
 * - 64 Radial Equalizer Pins around the perimeter
 * - Multi-layer rotating telemetry rings
 * - Left gauge battery meter & capsule tracks
 * - Interactive voice core
 */
export function JarvisArcOrbit({
  isListening = false,
  isProcessing = false,
  isSpeaking = false,
  audioData = {},
  onClick,
  systemName = 'J.A.R.V.I.S',
}) {
  const amplitude = audioData?.volume || 0;
  const bass = audioData?.bass || 0;
  const bins = audioData?.bins || new Array(32).fill(0);

  // Animation phase for idle breathing / oscilloscope wave
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    let animId;
    const updatePhase = () => {
      setPhase((prev) => prev + 0.08);
      animId = requestAnimationFrame(updatePhase);
    };
    animId = requestAnimationFrame(updatePhase);
    return () => cancelAnimationFrame(animId);
  }, []);

  // 1. Generate 64 Radial Equalizer Pins around the outer perimeter (R=186)
  const radialEqualizerPins = useMemo(() => {
    const pinCount = 64;
    return Array.from({ length: pinCount }, (_, i) => {
      const angle = (i * 360) / pinCount;
      const rad = (angle * Math.PI) / 180;
      const binIdx = i < 32 ? i : 63 - i; // Mirrored stereo frequency mapping
      const binVal = bins[binIdx] || 0;

      // Dynamic pin height
      let height = 2;
      if (isListening || isSpeaking) {
        height = 3 + binVal * 22 + amplitude * 6;
      } else if (isProcessing) {
        height = 2 + Math.sin(phase * 2 + i * 0.4) * 4 + 3;
      } else {
        height = 2 + Math.max(0, Math.sin(phase + i * 0.2) * 2.5);
      }

      const rInner = 186;
      const rOuter = rInner + height;

      const x1 = 200 + rInner * Math.cos(rad);
      const y1 = 200 + rInner * Math.sin(rad);
      const x2 = 200 + rOuter * Math.cos(rad);
      const y2 = 200 + rOuter * Math.sin(rad);

      const isHighEnergy = binVal > 0.35 || amplitude > 0.4;
      return { id: i, x1, y1, x2, y2, isHighEnergy, binVal };
    });
  }, [bins, amplitude, isListening, isSpeaking, isProcessing, phase]);

  // 2. Generate Real-Time Concentric Oscilloscope Waveform Path
  const oscilloscopeWavePath = useMemo(() => {
    const pointCount = 72;
    const points = [];
    const baseR = 173;

    for (let i = 0; i <= pointCount; i++) {
      const idx = i % pointCount;
      const angle = (idx * 360) / pointCount;
      const rad = (angle * Math.PI) / 180;

      const binIdx = idx % (bins.length || 32);
      const binEnergy = bins[binIdx] || 0;

      // Waveform displacement
      let displacement = 0;
      if (isListening || isSpeaking) {
        displacement =
          Math.sin(angle * 0.1 + phase * 3) * (amplitude * 9) +
          binEnergy * 11;
      } else if (isProcessing) {
        displacement = Math.sin(angle * 0.15 + phase * 4) * 5;
      } else {
        displacement = Math.sin(angle * 0.08 + phase) * 1.8;
      }

      const r = baseR + displacement;
      const x = 200 + r * Math.cos(rad);
      const y = 200 + r * Math.sin(rad);
      points.push({ x, y });
    }

    if (points.length === 0) return '';
    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`;
    }
    d += ' Z';
    return d;
  }, [bins, amplitude, isListening, isSpeaking, isProcessing, phase]);

  // 3. Generate 72 precision compass ticks
  const compassTicks = useMemo(() => {
    return Array.from({ length: 72 }, (_, i) => {
      const angle = (i * 360) / 72;
      const isMajor = i % 6 === 0;
      const length = isMajor ? 8 : 4;
      const rInner = 104;
      const rOuter = rInner + length;
      const rad = (angle * Math.PI) / 180;
      const x1 = 200 + rInner * Math.cos(rad);
      const y1 = 200 + rInner * Math.sin(rad);
      const x2 = 200 + rOuter * Math.cos(rad);
      const y2 = 200 + rOuter * Math.sin(rad);
      return { id: i, x1, y1, x2, y2, isMajor };
    });
  }, []);

  // 4. Generate left-quadrant segmented meter bars (curved battery/energy gauge)
  const leftMeterBars = useMemo(() => {
    const barCount = 18;
    return Array.from({ length: barCount }, (_, i) => {
      const angle = 135 + (i * 90) / (barCount - 1);
      const rad = (angle * Math.PI) / 180;
      const rInner = 132;
      const rOuter = 146;
      const x1 = 200 + rInner * Math.cos(rad);
      const y1 = 200 + rInner * Math.sin(rad);
      const x2 = 200 + rOuter * Math.cos(rad);
      const y2 = 200 + rOuter * Math.sin(rad);
      return { id: i, x1, y1, x2, y2, angle };
    });
  }, []);

  // 5. Generate Top & Bottom Capsule Chains
  const topPills = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => {
      const angle = 225 + (i * 90) / (count - 1);
      const rad = (angle * Math.PI) / 180;
      const r = 118;
      const cx = 200 + r * Math.cos(rad);
      const cy = 200 + r * Math.sin(rad);
      return { id: i, cx, cy, rot: angle + 90 };
    });
  }, []);

  const bottomPills = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => {
      const angle = 45 + (i * 90) / (count - 1);
      const rad = (angle * Math.PI) / 180;
      const r = 118;
      const cx = 200 + r * Math.cos(rad);
      const cy = 200 + r * Math.sin(rad);
      return { id: i, cx, cy, rot: angle + 90 };
    });
  }, []);

  // Dynamic reaction scale & glow
  const audioPulse = isListening
    ? 1 + amplitude * 0.12
    : isSpeaking
      ? 1 + amplitude * 0.08
      : 1;

  const coreGlow = isListening
    ? '0 0 30px #00e5ff, 0 0 60px rgba(0, 229, 255, 0.6), inset 0 0 25px #00e5ff'
    : isProcessing
      ? '0 0 35px #f59e0b, 0 0 65px rgba(245, 158, 11, 0.5), inset 0 0 25px #f59e0b'
      : isSpeaking
        ? '0 0 30px #34d399, 0 0 60px rgba(52, 211, 153, 0.5), inset 0 0 20px #34d399'
        : '0 0 20px rgba(0, 229, 255, 0.5), inset 0 0 15px rgba(0, 229, 255, 0.3)';

  return (
    <div className="relative flex items-center justify-center select-none my-2 p-2">
      {/* Background Ambient Holographic Glow */}
      <div
        className={`absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${isListening
            ? 'bg-cyan-500/25 scale-110'
            : isProcessing
              ? 'bg-amber-500/20 scale-105'
              : isSpeaking
                ? 'bg-emerald-500/20 scale-105'
                : 'bg-cyan-500/12 scale-100'
          }`}
      />

      {/* Main Interactive HUD Container */}
      <div className="relative w-[340px] h-[340px] sm:w-[410px] sm:h-[410px] flex items-center justify-center">
        {/* Layer 1: SVG HUD Static Vectors, Radial Equalizer Pins & Waveform */}
        <svg
          viewBox="0 0 400 400"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <defs>
            <linearGradient id="cyanGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0077b6" stopOpacity="0.4" />
            </linearGradient>
            <filter id="hudGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="waveGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ⚡ Real-Time Radial Equalizer Pins (64 perimeter spikes) */}
          <g className="transition-all duration-100">
            {radialEqualizerPins.map((pin) => (
              <line
                key={`eq-pin-${pin.id}`}
                x1={pin.x1}
                y1={pin.y1}
                x2={pin.x2}
                y2={pin.y2}
                stroke={
                  pin.isHighEnergy
                    ? '#00e5ff'
                    : isSpeaking
                      ? '#34d399'
                      : '#0284c7'
                }
                strokeWidth={pin.isHighEnergy ? '2.4' : '1.4'}
                strokeOpacity={pin.isHighEnergy ? 0.95 : 0.45}
                strokeLinecap="round"
                filter={pin.isHighEnergy ? 'url(#hudGlow)' : undefined}
              />
            ))}
          </g>

          {/* ⚡ Real-Time Concentric Oscilloscope Waveform Path */}
          <path
            d={oscilloscopeWavePath}
            fill="none"
            stroke={
              isListening
                ? '#00e5ff'
                : isSpeaking
                  ? '#34d399'
                  : isProcessing
                    ? '#f59e0b'
                    : '#00e5ff'
            }
            strokeWidth={isListening || isSpeaking ? '2.2' : '1.2'}
            strokeOpacity={isListening || isSpeaking ? 0.9 : 0.35}
            filter={isListening || isSpeaking ? 'url(#waveGlow)' : undefined}
          />

          {/* Outermost Baseline Guide Circle (R=186) */}
          <circle
            cx="200"
            cy="200"
            r="186"
            fill="none"
            stroke="#00e5ff"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Outermost Concentric Guide (R=178) */}
          <circle
            cx="200"
            cy="200"
            r="178"
            fill="none"
            stroke="#00e5ff"
            strokeOpacity="0.4"
            strokeWidth="0.8"
            strokeDasharray="4 8"
          />

          {/* Outermost Dotted Arc Rings */}
          <circle
            cx="200"
            cy="200"
            r="168"
            fill="none"
            stroke="#00e5ff"
            strokeOpacity="0.3"
            strokeWidth="1.5"
            strokeDasharray="2 10"
          />
        </svg>

        {/* Rotating Outer Segmented Arc Ring (Layer 1 - Clockwise) */}
        <motion.div
          animate={{
            rotate: 360,
            scale: audioPulse,
          }}
          transition={{
            rotate: {
              repeat: Infinity,
              duration: isProcessing ? 6 : isListening ? 14 : 32,
              ease: 'linear',
            },
            scale: { duration: 0.1 },
          }}
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible">
            {/* Thick Outer HUD Arcs matching reference */}
            <circle
              cx="200"
              cy="200"
              r="178"
              fill="none"
              stroke="#00e5ff"
              strokeOpacity={isListening ? '0.95' : '0.75'}
              strokeWidth="3.5"
              strokeDasharray="90 35 140 45 60 40"
              strokeLinecap="round"
              filter="url(#hudGlow)"
            />
            {/* Secondary Concentric Dotted Dash Arc */}
            <circle
              cx="200"
              cy="200"
              r="162"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeDasharray="40 20 80 30"
            />
          </svg>
        </motion.div>

        {/* Rotating Intermediate Arc Ring (Layer 2 - Counter-Clockwise) */}
        <motion.div
          animate={{
            rotate: -360,
          }}
          transition={{
            repeat: Infinity,
            duration: isProcessing ? 8 : isListening ? 18 : 45,
            ease: 'linear',
          }}
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible">
            {/* Beaded dots & segmented tracking */}
            <circle
              cx="200"
              cy="200"
              r="150"
              fill="none"
              stroke="#00e5ff"
              strokeOpacity="0.6"
              strokeWidth="2.5"
              strokeDasharray="6 14"
            />
            <circle
              cx="200"
              cy="200"
              r="140"
              fill="none"
              stroke="#0284c7"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          </svg>
        </motion.div>

        {/* Static Precision SVG Layer: Gauges, Pill Tracks, and Degree Ticks */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible">
            {/* Left Segmented Meter Bars (Battery/Equalizer Gauge reacting to audio bins) */}
            <g className="transition-opacity duration-300">
              {leftMeterBars.map((bar, idx) => {
                const binIdx = Math.floor((idx / 18) * (bins.length || 32));
                const energy = bins[binIdx] || 0;
                const isLit = isListening
                  ? idx < 4 + Math.floor(amplitude * 14 + energy * 6)
                  : isSpeaking
                    ? (idx + Math.floor(Date.now() / 180)) % 18 < 12
                    : idx < 12;
                return (
                  <line
                    key={bar.id}
                    x1={bar.x1}
                    y1={bar.y1}
                    x2={bar.x2}
                    y2={bar.y2}
                    stroke={isLit ? '#00e5ff' : '#0369a1'}
                    strokeWidth={isLit ? '3.2' : '2'}
                    strokeOpacity={isLit ? 0.95 : 0.3}
                    strokeLinecap="round"
                    filter={isLit ? 'url(#hudGlow)' : undefined}
                  />
                );
              })}
            </g>

            {/* Top Capsule Chain (000000000000) */}
            <g>
              {topPills.map((pill) => (
                <rect
                  key={`top-pill-${pill.id}`}
                  x={pill.cx - 3.5}
                  y={pill.cy - 1.8}
                  width="7"
                  height="3.6"
                  rx="1.8"
                  transform={`rotate(${pill.rot} ${pill.cx} ${pill.cy})`}
                  fill="none"
                  stroke="#00e5ff"
                  strokeWidth="1.2"
                  strokeOpacity={isListening ? 0.85 : 0.55}
                />
              ))}
            </g>

            {/* Bottom Capsule Chain (000000000000) */}
            <g>
              {bottomPills.map((pill) => (
                <rect
                  key={`bot-pill-${pill.id}`}
                  x={pill.cx - 3.5}
                  y={pill.cy - 1.8}
                  width="7"
                  height="3.6"
                  rx="1.8"
                  transform={`rotate(${pill.rot} ${pill.cx} ${pill.cy})`}
                  fill="none"
                  stroke="#00e5ff"
                  strokeWidth="1.2"
                  strokeOpacity={isListening ? 0.85 : 0.55}
                />
              ))}
            </g>

            {/* 72 Compass / Gauge Degree Ticks */}
            <g>
              {compassTicks.map((tick) => (
                <line
                  key={`tick-${tick.id}`}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke="#00e5ff"
                  strokeWidth={tick.isMajor ? '1.5' : '0.9'}
                  strokeOpacity={tick.isMajor ? '0.75' : '0.35'}
                />
              ))}
            </g>

            {/* Circular Track enclosing degree ticks */}
            <circle
              cx="200"
              cy="200"
              r="104"
              fill="none"
              stroke="#00e5ff"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <circle
              cx="200"
              cy="200"
              r="114"
              fill="none"
              stroke="#00e5ff"
              strokeOpacity="0.3"
              strokeWidth="0.8"
              strokeDasharray="2 6"
            />
          </svg>
        </div>

        {/* Processing Scanner Conic Radar Beam (During processing) */}
        {isProcessing && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
            className="absolute w-[86%] h-[86%] rounded-full pointer-events-none"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(245, 158, 11, 0.0) 280deg, rgba(245, 158, 11, 0.35) 360deg)',
            }}
          />
        )}

        {/* Center Interactive Core (The Glowing J.A.R.V.I.S / Voice Trigger Core) */}
        <motion.button
          type="button"
          onClick={onClick}
          disabled={isProcessing}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          animate={{
            scale: audioPulse,
          }}
          transition={{ scale: { duration: 0.1 } }}
          className="relative group z-30 w-36 h-36 sm:w-44 sm:h-44 rounded-full flex flex-col items-center justify-center cursor-pointer focus:outline-none transition-all duration-300"
          style={{
            background:
              'radial-gradient(circle at center, #07223d 0%, #031224 60%, #010712 100%)',
            boxShadow: coreGlow,
            border: `2px solid ${isListening
                ? '#00e5ff'
                : isProcessing
                  ? '#f59e0b'
                  : isSpeaking
                    ? '#34d399'
                    : '#00e5ff'
              }`,
          }}
          aria-label={isListening ? 'Stop listening' : 'Start listening'}
        >
          {/* Inner Cyan Glowing Boundary Ring */}
          <div className="absolute inset-1.5 rounded-full border border-cyan-400/40 pointer-events-none" />
          <div className="absolute inset-3 rounded-full border border-cyan-500/20 pointer-events-none" />

          {/* Central System Name & Icon State */}
          <div className="flex flex-col items-center justify-center gap-1 z-10">
            {isProcessing ? (
              <Loader2 className="w-8 h-8 text-amber-300 animate-spin mb-1" />
            ) : isListening ? (
              <Mic className="w-7 h-7 text-cyan-200 animate-pulse drop-shadow-[0_0_8px_#00e5ff]" />
            ) : isSpeaking ? (
              <Volume2 className="w-7 h-7 text-emerald-300 animate-bounce drop-shadow-[0_0_8px_#34d399]" />
            ) : (
              <Mic className="w-6 h-6 text-cyan-400/80 group-hover:text-cyan-200 group-hover:scale-110 transition-transform mb-0.5" />
            )}

            {/* J.A.R.V.I.S Monospace Glowing Label */}
            <span
              className={`font-mono font-bold tracking-[0.22em] text-xs sm:text-sm uppercase transition-colors ${isListening
                  ? 'text-cyan-200 drop-shadow-[0_0_10px_#00e5ff]'
                  : isProcessing
                    ? 'text-amber-300 drop-shadow-[0_0_10px_#f59e0b]'
                    : isSpeaking
                      ? 'text-emerald-300 drop-shadow-[0_0_10px_#34d399]'
                      : 'text-cyan-300 drop-shadow-[0_0_6px_#00e5ff]'
                }`}
            >
              {systemName}
            </span>

            {/* Sub-label state clue */}
            <span className="text-[8px] font-mono tracking-widest text-cyan-400/60 uppercase">
              {isListening
                ? 'LISTENING'
                : isProcessing
                  ? 'COMPUTING'
                  : isSpeaking
                    ? 'TRANSMITTING'
                    : 'TAP TO ACTIVATE'}
            </span>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
