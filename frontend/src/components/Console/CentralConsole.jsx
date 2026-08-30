import React, { useState } from 'react';
import { Mic, Send, AlertCircle, Loader2 } from 'lucide-react';
import { VoiceCore } from '../VoiceCore/VoiceCore';

/**
 * CentralConsole Component
 * The primary focal point of the interface. Houses the 3D procedural VoiceCore,
 * state indicators, central microphone button, and text input box.
 */
export function CentralConsole({
  visualState = 'IDLE',
  statusText = 'READY TO LISTEN',
  audioData,
  isListening = false,
  isProcessing = false,
  isSpeaking = false,
  errorMessage = '',
  onMicClick,
  onTextSubmit,
}) {
  const [textInput, setTextInput] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim() || isProcessing) return;
    onTextSubmit(textInput.trim());
    setTextInput('');
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center py-2 px-2 w-full max-w-2xl mx-auto select-none">
      {/* Visual State Text Header */}
      <div className="flex flex-col items-center gap-1 z-20 mb-1">
        <span className="text-[10px] font-mono tracking-[0.3em] text-cyan-400/70 uppercase">
          CORE VOICE ENGINE
        </span>
        <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/40 glow-box-cyan">
          <div className={`w-2 h-2 rounded-full ${
            isListening ? 'bg-cyan-400 animate-ping' : isProcessing ? 'bg-amber-400 animate-pulse' : isSpeaking ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'
          }`} />
          <span className="text-xs font-mono font-bold tracking-widest text-cyan-300 uppercase drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]">
            {statusText}
          </span>
        </div>
      </div>

      {/* 3D VoiceCore Visualizer Canvas & Overlapping Mic Button */}
      <div className="relative flex items-center justify-center my-1">
        {/* Procedural Three.js 3D Visualizer */}
        <VoiceCore
          state={visualState}
          audioData={audioData}
          compact={false}
        />

        {/* Center Interactive Microphone Button */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
          <button
            type="button"
            onClick={onMicClick}
            disabled={isProcessing}
            className="pointer-events-auto group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center transition-transform active:scale-95 focus:outline-none"
            aria-label={isListening ? 'Stop listening' : 'Start listening'}
          >
            {/* Outer Glowing Rings */}
            <div className={`absolute inset-0 rounded-full border-2 transition-all duration-300 ${
              isListening
                ? 'border-cyan-400 animate-ping shadow-[0_0_30px_#00f0ff]'
                : isProcessing
                ? 'border-amber-400 shadow-[0_0_20px_#f59e0b]'
                : 'border-cyan-500/50 group-hover:border-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.4)]'
            }`} />

            {/* Inner Hexagonal Glass Core */}
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors ${
              isListening
                ? 'bg-cyan-500/40 border-cyan-300'
                : isProcessing
                ? 'bg-amber-500/30 border-amber-400'
                : 'bg-cyan-950/80 border-cyan-500/60 group-hover:bg-cyan-900/90'
            }`}>
              {isProcessing ? (
                <Loader2 className="w-8 h-8 text-amber-300 animate-spin" />
              ) : (
                <Mic className={`w-8 h-8 sm:w-9 sm:h-9 transition-transform group-hover:scale-110 ${
                  isListening ? 'text-cyan-200 animate-pulse' : 'text-cyan-400'
                }`} />
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Error Message Alert Banner */}
      {errorMessage && (
        <div className="z-20 my-2 px-3 py-1.5 rounded bg-red-950/80 border border-red-500/60 flex items-center gap-2 text-red-300 font-mono text-xs max-w-md w-full">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span className="truncate">{errorMessage}</span>
        </div>
      )}

      {/* Text Command Input Form */}
      <form onSubmit={handleFormSubmit} className="z-20 w-full max-w-md mt-1 flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            disabled={isProcessing}
            placeholder="Enter a command... (e.g. Play Believer on Spotify)"
            className="w-full px-4 py-2 rounded-full bg-[#030a16]/90 border border-cyan-500/40 text-cyan-100 placeholder-cyan-500/50 text-xs sm:text-sm font-mono focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.15)] disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={!textInput.trim() || isProcessing}
          className="p-2.5 rounded-full bg-cyan-950/80 border border-cyan-500/60 text-cyan-400 hover:text-white hover:bg-cyan-900/80 disabled:opacity-40 transition-colors shadow-[0_0_10px_rgba(0,240,255,0.3)]"
          aria-label="Send command"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
