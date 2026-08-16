import React from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Circle } from 'lucide-react';

const STAGES = [
  { id: 'recording', label: 'RECORD' },
  { id: 'noise_reduction', label: 'NOISE REDUCE' },
  { id: 'transcription', label: 'WHISPER STT' },
  { id: 'question_processing', label: 'PROCESSOR' },
  { id: 'llm_answering', label: 'GEMINI LLM' },
];

export function ProcessingHUD({ currentStage }) {
  const currentIdx = STAGES.findIndex((s) => s.id === currentStage);

  return (
    <div className="w-full max-w-lg mx-auto my-2 px-4 py-2 hud-panel-subtle rounded-lg">
      <div className="flex items-center justify-between space-x-1 sm:space-x-2">
        {STAGES.map((stg, idx) => {
          const isDone = currentIdx > idx;
          const isCurrent = currentIdx === idx;

          return (
            <div key={stg.id} className="flex flex-col items-center flex-1">
              <div className="flex items-center justify-center w-6 h-6 rounded-full border border-cyan-500/30 mb-1">
                {isDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : isCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 text-cyan-300 animate-spin" />
                ) : (
                  <Circle className="w-2 h-2 text-slate-600" />
                )}
              </div>
              <span
                className={`text-[9px] sm:text-[10px] font-rajdhani font-semibold tracking-wider ${
                  isCurrent
                    ? 'text-cyan-300 drop-shadow-[0_0_6px_rgba(0,242,254,0.6)]'
                    : isDone
                    ? 'text-slate-300'
                    : 'text-slate-600'
                }`}
              >
                {stg.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
