import React, { useState } from 'react';
import { Send, AlertCircle } from 'lucide-react';
import { FloatingResponseCard } from './FloatingResponseCard';
import { JarvisArcOrbit } from './JarvisArcOrbit';
import { LeftTelemetryCard, RightControlsCard } from './DeviceTelemetryCards';

/**
 * CentralConsole Component
 * The central hero stage for VoiceForAll.
 * Houses the J.A.R.V.I.S Arc Reactor HUD Orbit flanked by Live Telemetry Cards.
 */
export function CentralConsole({
  visualState = 'IDLE',
  statusText = 'READY TO LISTEN',
  audioData,
  isListening = false,
  isProcessing = false,
  isSpeaking = false,
  errorMessage = '',
  transcription = '',
  answer = '',
  commandData = null,
  deviceResponse = null,
  deviceDetails = {},
  deviceConnectionState = 'CONNECTED',
  isBackendOnline = true,
  isConversationActive = false,
  onMicClick,
  onTextSubmit,
  onReplayAudio,
  onStopAudio,
  onDismissResponse,
}) {
  const [textInput, setTextInput] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim() || isProcessing) return;
    onTextSubmit(textInput.trim());
    setTextInput('');
  };

  // Human-readable status mapping as requested
  const displayStatus =
    isListening
      ? (isConversationActive ? 'LISTENING (CONTINUOUS)...' : 'LISTENING...')
      : isProcessing
        ? 'THINKING...'
        : isSpeaking
          ? 'SPEAKING...'
          : errorMessage
            ? 'ERROR'
            : isConversationActive
              ? 'SESSION ACTIVE (SAY "THANK YOU" TO EXIT)'
              : 'READY TO LISTEN';

  return (
    <div className="relative flex flex-col items-center justify-center py-2 px-2 w-full max-w-6xl mx-auto select-none">
      {/* Top Engine Label & Minimal Primary Status */}
      <div className="flex flex-col items-center gap-1.5 z-20 mb-2">
        <span className="text-[9px] font-mono tracking-[0.35em] text-cyan-400/50 uppercase">
          CORE VOICE ENGINE
        </span>
        <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-cyan-950/20 border border-cyan-500/25">
          <div
            className={`w-1.5 h-1.5 rounded-full ${isListening
                ? 'bg-cyan-400 animate-ping shadow-[0_0_8px_#00e5ff]'
                : isProcessing
                  ? 'bg-amber-400 animate-pulse'
                  : isSpeaking
                    ? 'bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]'
                    : errorMessage
                      ? 'bg-rose-500'
                      : isConversationActive
                        ? 'bg-amber-400 animate-pulse shadow-[0_0_6px_#fbbf24]'
                        : 'bg-cyan-400 shadow-[0_0_6px_#00e5ff]'
              }`}
          />
          <span className="text-xs font-mono font-bold tracking-widest text-cyan-300 uppercase">
            {displayStatus}
          </span>
        </div>

        {/* Active Conversation Session Indicator */}
        {isConversationActive && (
          <span className="text-[10px] font-mono tracking-wider text-amber-300 bg-amber-950/50 border border-amber-500/40 px-3 py-0.5 rounded-full uppercase shadow-[0_0_10px_rgba(251,191,36,0.2)]">
            Continuous Conversation • Say "Thank you" to finish
          </span>
        )}
      </div>

      {/* Central Hero Stage with Flanking Telemetry HUD Cards */}
      <div className="w-full flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-8 my-1 z-20">
        {/* Left Telemetry Card */}
        <div className="w-full lg:w-auto flex justify-center order-2 lg:order-1">
          <LeftTelemetryCard
            deviceDetails={deviceDetails}
            deviceConnectionState={deviceConnectionState}
            isBackendOnline={isBackendOnline}
          />
        </div>

        {/* Center J.A.R.V.I.S Arc Reactor Orbit HUD */}
        <div className="order-1 lg:order-2 flex flex-col items-center shrink-0">
          <JarvisArcOrbit
            isListening={isListening}
            isProcessing={isProcessing}
            isSpeaking={isSpeaking}
            audioData={audioData}
            onClick={onMicClick}
            systemName="J.A.R.V.I.S"
          />
        </div>

        {/* Right Controls Card */}
        <div className="w-full lg:w-auto flex justify-center order-3 lg:order-3">
          <RightControlsCard
            onExecuteCommand={onTextSubmit}
            isProcessing={isProcessing}
          />
        </div>
      </div>

      {/* Error Alert (if any) */}
      {errorMessage && (
        <div className="z-20 my-2 px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/40 flex items-center gap-2 text-rose-300 font-mono text-xs max-w-md w-full animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="truncate">{errorMessage}</span>
        </div>
      )}

      {/* Compact Futuristic Text Input Bar */}
      <form onSubmit={handleFormSubmit} className="z-20 w-full max-w-md mt-3 flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            disabled={isProcessing}
            placeholder="Say something or type a command..."
            className="w-full px-4 py-2.5 rounded-full bg-[#030a16]/80 border border-cyan-500/30 text-cyan-100 placeholder-cyan-500/40 text-xs sm:text-sm font-mono focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 transition disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={!textInput.trim() || isProcessing}
          className="p-2.5 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-cyan-400 hover:text-white hover:bg-cyan-900/80 disabled:opacity-40 transition cursor-pointer"
          aria-label="Send command"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Non-intrusive Floating Response Card (Appears only during / after interaction) */}
      <FloatingResponseCard
        transcription={transcription}
        answer={answer}
        commandData={commandData}
        deviceResponse={deviceResponse}
        isSpeaking={isSpeaking}
        onReplayAudio={onReplayAudio}
        onStopAudio={onStopAudio}
        onDismiss={onDismissResponse}
      />
    </div>
  );
}
