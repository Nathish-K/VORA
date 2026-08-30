import React from 'react';
import { Activity } from 'lucide-react';

/**
 * VoiceAnalysisPanel Component
 * Displays real-time voice & audio analysis parameters extracted from the microphone input.
 */
export function VoiceAnalysisPanel({ audioData = {}, isListening = false }) {
  const {
    volume = 0,
    bass = 0,
    mid = 0,
    treble = 0,
    isSpeaking = false,
  } = audioData;

  const renderMetricRow = (label, val) => {
    const pct = isListening ? Math.round(val * 100) : 0;
    return (
      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-[10px] font-mono text-slate-300">
          <span>{label}</span>
          <span className="text-cyan-400 font-bold">{isListening ? `${pct}%` : 'N/A'}</span>
        </div>
        <div className="w-full h-1.5 bg-slate-900 rounded border border-cyan-500/20 overflow-hidden">
          <div
            className="h-full bg-cyan-400 shadow-[0_0_6px_#00f0ff] transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="p-3.5 rounded border border-cyan-500/30 bg-[#030a16]/80 backdrop-blur-md glow-box-cyan flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-mono font-bold text-cyan-300 tracking-wider uppercase">
            VOICE ANALYSIS
          </span>
        </div>
        <span className="text-[9px] font-mono text-cyan-400/60 uppercase">
          {isListening ? 'ANALYZING' : 'STANDBY'}
        </span>
      </div>

      {/* Analysis Metrics */}
      {isListening ? (
        <div className="space-y-2.5">
          {renderMetricRow('INPUT LEVEL', volume)}
          {renderMetricRow('BASS FREQ', bass)}
          {renderMetricRow('MID FREQ', mid)}
          {renderMetricRow('TREBLE FREQ', treble)}

          {/* Speech Activity Status */}
          <div className="pt-1 flex items-center justify-between font-mono text-[10px] border-t border-cyan-500/10">
            <span className="text-slate-400">SPEECH ACTIVITY</span>
            <span className={`px-2 py-0.5 rounded font-bold border ${isSpeaking ? 'text-cyan-300 border-cyan-500/50 bg-cyan-950/40 animate-pulse' : 'text-slate-400 border-slate-700 bg-slate-900'}`}>
              {isSpeaking ? 'DETECTED' : 'QUIET'}
            </span>
          </div>
        </div>
      ) : (
        <div className="py-6 flex flex-col items-center justify-center gap-1.5 text-cyan-400/50 font-mono text-xs text-center border border-dashed border-cyan-500/20 rounded">
          <span>WAITING FOR AUDIO</span>
          <span className="text-[10px] text-slate-500">Activate mic to view real-time analysis</span>
        </div>
      )}
    </div>
  );
}
