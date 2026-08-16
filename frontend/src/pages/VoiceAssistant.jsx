import React, { useState, useEffect, useCallback } from 'react';
import { useVoiceState, VOICE_STATES } from '../hooks/useVoiceState';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { defaultVoiceService } from '../services/voiceService';

import { SystemStatus } from '../components/SystemStatus';
import { StatusDisplay } from '../components/StatusDisplay';
import { VoiceCore } from '../components/VoiceCore/VoiceCore';
import { ProcessingHUD } from '../components/ProcessingHUD';
import { QuestionPanel } from '../components/QuestionPanel';
import { AnswerPanel } from '../components/AnswerPanel';
import { BottomControls } from '../components/BottomControls';

import { TextInputModal } from '../components/Modals/TextInputModal';
import { HistoryModal } from '../components/Modals/HistoryModal';
import { SettingsModal } from '../components/Modals/SettingsModal';

export function VoiceAssistant() {
  const {
    state,
    setVoiceState,
    transcription,
    setTranscription,
    answer,
    setAnswer,
    errorMessage,
    setErrorMessage,
    processingStage,
    setProcessingStage,
    metrics,
    setMetrics,
    history,
    addHistoryItem,
    resetState,
    isIdle,
    isListening,
    isProcessing,
    isSpeaking,
    isComplete,
  } = useVoiceState();

  // Audio settings (defaults to Live API mode)
  const [mockMode, setMockMode] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(4.5);
  const [speechRate, setSpeechRate] = useState(1.05);
  const [whisperModel, setWhisperModel] = useState('base.en');

  // Modals
  const [isTextModalOpen, setIsTextModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Web Audio Visualizer & Real-time Blob Capture
  const { amplitude, frequencyData, permissionError, stopAndGetAudioBlob } = useAudioVisualizer(isListening);

  // Speech Synthesis (TTS)
  const {
    isSpeaking: isTtsPlaying,
    speechAmplitude,
    speakText,
    cancelSpeech,
  } = useSpeechSynthesis({
    onStart: () => {
      setVoiceState(VOICE_STATES.SPEAKING);
    },
    onEnd: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
    },
    onError: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
    },
  });

  // Effective amplitude combined from mic input or TTS speaking
  const effectiveAmplitude = isListening ? amplitude : isSpeaking ? speechAmplitude : 0;

  // Sync mock mode with voice service
  useEffect(() => {
    defaultVoiceService.setMockMode(mockMode);
  }, [mockMode]);

  // Handle Voice Recording Cycle
  const handleStartListening = useCallback(() => {
    cancelSpeech();
    setErrorMessage('');
    setVoiceState(VOICE_STATES.LISTENING);

    // Auto-record for specified duration, then advance to backend processing
    const recordTimer = setTimeout(async () => {
      setVoiceState(VOICE_STATES.PROCESSING);
      setProcessingStage('recording');

      try {
        const audioBlob = await stopAndGetAudioBlob();

        const result = await defaultVoiceService.processVoiceQuery({
          audioBlob,
          onStageUpdate: (stage) => setProcessingStage(stage),
          duration: recordingDuration * 1000,
        });

        if (result.success) {
          setTranscription(result.transcription);
          setAnswer(result.answer);
          setMetrics(result.metrics);

          addHistoryItem({
            question: result.question,
            answer: result.answer,
            metrics: result.metrics,
          });

          // Simultaneous Text + Voice response
          setVoiceState(VOICE_STATES.ANSWERING);
          speakText(result.answer, { rate: speechRate });
        } else {
          setErrorMessage(result.error || 'Speech validation failed.');
          setVoiceState(VOICE_STATES.ERROR);
        }
      } catch (err) {
        setErrorMessage(err.message || 'An unexpected pipeline error occurred.');
        setVoiceState(VOICE_STATES.ERROR);
      }
    }, recordingDuration * 1000);

    return () => clearTimeout(recordTimer);
  }, [cancelSpeech, recordingDuration, speechRate, setVoiceState, setProcessingStage, stopAndGetAudioBlob, setTranscription, setAnswer, setMetrics, addHistoryItem, setErrorMessage, speakText]);

  // Handle Core Click Action
  const handleCoreClick = useCallback(() => {
    if (isListening) {
      // Manual stop
      setVoiceState(VOICE_STATES.PROCESSING);
    } else if (isSpeaking) {
      // Stop speech
      cancelSpeech();
      setVoiceState(VOICE_STATES.COMPLETE);
    } else if (isComplete || isIdle) {
      handleStartListening();
    } else {
      resetState();
    }
  }, [isListening, isSpeaking, isComplete, isIdle, setVoiceState, cancelSpeech, handleStartListening, resetState]);

  // Handle Text Query Submission
  const handleTextQuerySubmit = useCallback(async (customText) => {
    cancelSpeech();
    resetState();
    setVoiceState(VOICE_STATES.PROCESSING);
    setProcessingStage('question_processing');

    try {
      const result = await defaultVoiceService.processVoiceQuery({
        customText,
        onStageUpdate: (stage) => setProcessingStage(stage),
      });

      if (result.success) {
        setTranscription(result.transcription);
        setAnswer(result.answer);
        setMetrics(result.metrics);

        addHistoryItem({
          question: result.question,
          answer: result.answer,
          metrics: result.metrics,
        });

        setVoiceState(VOICE_STATES.ANSWERING);
        speakText(result.answer, { rate: speechRate });
      } else {
        setErrorMessage(result.error || 'Failed to process query.');
        setVoiceState(VOICE_STATES.ERROR);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Pipeline processing failed.');
      setVoiceState(VOICE_STATES.ERROR);
    }
  }, [cancelSpeech, resetState, setVoiceState, setProcessingStage, setTranscription, setAnswer, setMetrics, addHistoryItem, setErrorMessage, speakText, speechRate]);

  // Keyboard Shortcuts (Space for mic, Escape to cancel)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isTextModalOpen || isHistoryModalOpen || isSettingsModalOpen) {
        if (e.key === 'Escape') {
          setIsTextModalOpen(false);
          setIsHistoryModalOpen(false);
          setIsSettingsModalOpen(false);
        }
        return;
      }

      if (e.code === 'Space' && !e.repeat && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        handleCoreClick();
      } else if (e.key === 'Escape') {
        cancelSpeech();
        resetState();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTextModalOpen, isHistoryModalOpen, isSettingsModalOpen, handleCoreClick, cancelSpeech, resetState]);

  const hasContent = Boolean(transcription || answer);

  return (
    <div className="relative w-screen h-screen flex flex-col justify-between overflow-hidden bg-[#03070a] scanlines vignette">
      {/* Background Holographic Glow Ambience */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-900/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-teal-900/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top System Status Bar */}
      <SystemStatus
        mockMode={mockMode}
        onToggleMock={() => setMockMode((prev) => !prev)}
        isListening={isListening}
      />

      {/* Main Center Stage with Clean Vertical Spacing */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 overflow-y-auto z-20 py-2 w-full max-w-xl mx-auto">
        {/* Status Cue (Positioned safely above core) */}
        <StatusDisplay state={state} errorMessage={errorMessage || permissionError} />

        {/* Central Futuristic Holographic Core (Adaptive sizing) */}
        <VoiceCore
          state={state}
          amplitude={effectiveAmplitude}
          frequencyData={frequencyData}
          onCoreClick={handleCoreClick}
          compact={hasContent}
        />

        {/* Processing Progress HUD (Only shown while processing) */}
        {isProcessing && <ProcessingHUD currentStage={processingStage} />}

        {/* Detected Question Panel */}
        <QuestionPanel transcription={transcription} />

        {/* Generated Answer Panel */}
        <AnswerPanel
          answer={answer}
          isSpeaking={isSpeaking}
          onReplayAudio={() => speakText(answer, { rate: speechRate })}
          onStopAudio={cancelSpeech}
          metrics={metrics}
        />
      </main>

      {/* Bottom Navigation & Controls */}
      <BottomControls
        state={state}
        onMicClick={handleCoreClick}
        onOpenTextInput={() => setIsTextModalOpen(true)}
        onOpenHistory={() => setIsHistoryModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onReset={resetState}
      />

      {/* Modals */}
      <TextInputModal
        isOpen={isTextModalOpen}
        onClose={() => setIsTextModalOpen(false)}
        onSubmit={handleTextQuerySubmit}
      />

      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        history={history}
        onSelectHistoryItem={(item) => {
          setTranscription(item.question);
          setAnswer(item.answer);
          setMetrics(item.metrics);
          setVoiceState(VOICE_STATES.COMPLETE);
        }}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        mockMode={mockMode}
        onToggleMock={() => setMockMode((prev) => !prev)}
        recordingDuration={recordingDuration}
        onDurationChange={setRecordingDuration}
        speechRate={speechRate}
        onSpeechRateChange={setSpeechRate}
        whisperModel={whisperModel}
        onWhisperModelChange={setWhisperModel}
      />
    </div>
  );
}
