import React from 'react';

/**
 * AudioLevelPanel Component
 * Displays real-time audio spectrum frequency bands (60, 250, 1K, 4K, 12K, 16K)
 * using actual Web Audio API frequencyData.
 */
export function AudioLevelPanel({ frequencyData = new Uint8Array(32), isListening = false }) {
  // Map frequency array indexes into 6 designated bands (60, 250, 1K, 4K, 12K, 16K)
  const bands = [
    { label: '60', value: frequencyData[1] || 0 },
    { label: '250', value: frequencyData[3] || 0 },
    { label: '1K', value: frequencyData[7] || 0 },
    { label: '4K', value: frequencyData[12] || 0 },
    { label: '12K', value: frequencyData[20] || 0 },
    { label: '16K', value: frequencyData[28] || 0 },
  ];

  return (
    <div className="p-3.5 rounded border border-cyan-500/30 bg-[#030a16]/80 backdrop-blur-md glow-box-cyan flex flex-col gap-2">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1.5">
        <span className="text-[11px] font-mono tracking-widest text-cyan-400 font-bold uppercase">
          AUDIO LEVEL
        </span>
        <span className="text-[9px] font-mono text-cyan-400/60 uppercase">
          {isListening ? 'LIVE SPECTRUM' : 'IDLE'}
        </span>
      </div>

      {/* Frequency Band Bars */}
      <div className="h-24 sm:h-28 flex items-end justify-between gap-1 px-1 pt-2">
        {bands.map((b, idx) => {
          // Normalize value 0-255 to percentage height 5%-100%
          const pct = isListening ? Math.max(8, Math.min(100, (b.value / 255) * 100)) : 8;

          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <div className="w-full bg-slate-900/80 rounded-t border border-cyan-500/20 h-full flex items-end p-[1px] overflow-hidden">
                <div
                  className="w-full bg-gradient-to-t from-cyan-600 via-cyan-400 to-cyan-200 rounded-t transition-all duration-75 shadow-[0_0_8px_rgba(0,240,255,0.6)]"
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono text-cyan-400/70">{b.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
