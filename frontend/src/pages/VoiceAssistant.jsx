import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useVoiceState, VOICE_STATES } from '../hooks/useVoiceState';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useWakeWord } from '../hooks/useWakeWord';
import { defaultVoiceService } from '../services/voiceService';

import { TopBar } from '../components/Console/TopBar';
import { CentralConsole } from '../components/Console/CentralConsole';
import { DebugDrawer } from '../components/Console/DebugDrawer';
import { ConversationMemoryDrawer } from '../components/Console/ConversationMemoryDrawer';

import { PERSONAS, DEFAULT_PERSONA_ID } from '../config/personas';
import { extractAudioMetrics, createDefaultAudioData } from '../utils/AudioAnalyzer';
import { sfx } from '../utils/sfxAudio';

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
    resetState,
    isIdle,
    isListening,
    isProcessing,
    isSpeaking,
  } = useVoiceState();

  // Multi-Persona Theme & Voice Profile State
  const [activePersonaId, setActivePersonaId] = useState(() => {
    return localStorage.getItem('vora_persona_v1') || DEFAULT_PERSONA_ID;
  });
  const activePersona = PERSONAS[activePersonaId] || PERSONAS.JARVIS;

  // Dynamic Event Log History (defined early so all callbacks can log)
  const [systemLogs, setSystemLogs] = useState([
    { message: 'VoiceForAll Initialized', status: 'OK' },
    { message: 'Speech Recognition Engine Ready', status: 'OK' },
    { message: 'Natural Language Processing Ready', status: 'OK' },
    { message: 'Voice Synthesis Engine Ready', status: 'OK' },
  ]);

  const addLog = useCallback((message, status = 'OK') => {
    setSystemLogs((prev) => [...prev.slice(-40), { message, status }]);
  }, []);

  // Active command & device response tracking
  const [activeCommand, setActiveCommand] = useState(null);
  const [deviceResponse, setDeviceResponse] = useState(null);

  // Debug Diagnostics Drawer Toggle
  const [isDebugOpen, setIsDebugOpen] = useState(false);

  // Conversation Memory Timeline Drawer State
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [interactionHistory, setInteractionHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('vora_interactions_v1');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const recordInteraction = useCallback((entry) => {
    setInteractionHistory((prev) => {
      const updated = [
        {
          id: `int_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          persona: activePersona?.name || 'J.A.R.V.I.S.',
          ...entry,
        },
        ...prev.slice(0, 99),
      ];
      try {
        localStorage.setItem('vora_interactions_v1', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  }, [activePersona]);

  const handleClearHistory = useCallback(() => {
    setInteractionHistory([]);
    try {
      localStorage.removeItem('vora_interactions_v1');
    } catch (e) {}
    sfx.playConfirm();
    addLog('Conversation memory cleared.', 'OK');
  }, [addLog]);

  const handleSelectPersona = useCallback((id) => {
    if (PERSONAS[id]) {
      setActivePersonaId(id);
      try {
        localStorage.setItem('vora_persona_v1', id);
      } catch (e) {}
      sfx.playConfirm();
      addLog(`HUD Persona switched to ${PERSONAS[id].name}`, 'OK');
    }
  }, [addLog]);

  // System status checks
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [isAndroidConnected, setIsAndroidConnected] = useState(false);
  const [deviceConnectionState, setDeviceConnectionState] = useState('CHECKING'); // 'CHECKING', 'CONNECTED', 'FAILED'
  const [deviceDetails, setDeviceDetails] = useState({
    device: 'Redmi K50i',
    ip: '192.168.137.208',
    port: 8080,
    message: 'Connecting to device...',
  });


  // 15-Second Device Connection Window Logic
  const startConnectionCheck = useCallback(() => {
    setDeviceConnectionState('CHECKING');
    addLog('Initiating Android device connection check...', 'ACTIVE');

    let pollInterval = null;
    let windowTimeout = null;
    let isSettled = false;

    const cleanup = () => {
      if (pollInterval) clearInterval(pollInterval);
      if (windowTimeout) clearTimeout(windowTimeout);
    };

    const pollStatus = async () => {
      if (isSettled) return;
      try {
        const res = await defaultVoiceService.checkDeviceStatus();
        if (res && res.connected) {
          isSettled = true;
          cleanup();
          setDeviceConnectionState('CONNECTED');
          setIsAndroidConnected(true);
          setIsBackendOnline(true);
          setDeviceDetails({
            device: res.device || 'Redmi K50i',
            ip: res.ip || '192.168.137.208',
            port: res.port || 8080,
            message: res.message || 'Android device connected',
          });
          addLog(`Android device connected: ${res.device} (${res.ip}:${res.port})`, 'OK');
        }
      } catch (err) {
        // Continue polling until timeout
      }
    };

    // Execute immediate poll
    pollStatus();

    // Poll every 1 second
    pollInterval = setInterval(pollStatus, 1000);

    // 15-second max window timeout
    windowTimeout = setTimeout(() => {
      if (!isSettled) {
        isSettled = true;
        cleanup();
        setDeviceConnectionState('FAILED');
        setIsAndroidConnected(false);
        setDeviceDetails((prev) => ({
          ...prev,
          message: 'Android device not reachable on configured server.',
        }));
        addLog('Android device not reachable on configured server.', 'FAILED');
      }
    }, 15000);

    return cleanup;
  }, [addLog]);

  useEffect(() => {
    const cancel = startConnectionCheck();
    return () => {
      if (cancel) cancel();
    };
  }, [startConnectionCheck]);

  // Web Audio Visualizer & PCM Capture
  const { amplitude, frequencyData, permissionError, stopAndGetAudioBlob } = useAudioVisualizer(isListening);

  // Speech Synthesis (TTS)
  const {
    speechAmplitude,
    speakText,
    cancelSpeech,
  } = useSpeechSynthesis({
    onStart: () => {
      setVoiceState(VOICE_STATES.SPEAKING);
      addLog('Synthesizing voice response...', 'ACTIVE');
    },
    onEnd: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
      sfx.playSpeechFinished();
      addLog('Voice playback completed.', 'OK');
    },
    onError: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
    },
  });

  // Combine live mic amplitude or speech amplitude
  const effectiveAmplitude = isListening ? amplitude : isSpeaking ? speechAmplitude : 0;
  const audioDataRef = useRef(createDefaultAudioData());
  const audioData = extractAudioMetrics(frequencyData, effectiveAmplitude, audioDataRef);

  // Voice state visual string for VoiceCore (LOCKED)
  const visualState = isListening
    ? 'LISTENING'
    : isProcessing
      ? 'PROCESSING'
      : isSpeaking
        ? 'RESPONDING'
        : 'IDLE';

  const statusText = isListening
    ? 'LISTENING...'
    : isProcessing
      ? 'THINKING...'
      : isSpeaking
        ? 'SPEAKING...'
        : 'READY TO LISTEN';

  // SFX Audio Mute State
  const [isSfxMuted, setIsSfxMuted] = useState(sfx.isMuted());
  const handleToggleSfx = useCallback(() => {
    const muted = sfx.toggleMute();
    setIsSfxMuted(muted);
    addLog(`Sci-Fi SFX audio ${muted ? 'muted' : 'enabled'}.`, 'OK');
  }, [addLog]);

  // Handle Voice Recording Toggle Cycle
  const handleStartListening = useCallback(() => {
    cancelSpeech();
    sfx.stopProcessingHum();
    sfx.playActivate();
    setErrorMessage('');
    setActiveCommand(null);
    setDeviceResponse(null);
    setVoiceState(VOICE_STATES.LISTENING);
    addLog('Microphone input activated.', 'ACTIVE');

    const recordTimer = setTimeout(async () => {
      setVoiceState(VOICE_STATES.PROCESSING);
      setProcessingStage('recording');
      sfx.startProcessingHum();
      addLog('Processing speech audio...', 'OK');

      try {
        const audioBlob = await stopAndGetAudioBlob();

        const result = await defaultVoiceService.processVoiceQuery({
          audioBlob,
          onStageUpdate: (stage, msg) => {
            setProcessingStage(stage);
            if (msg) addLog(msg, 'OK');
          },
        });

        sfx.stopProcessingHum();

        if (result.success) {
          sfx.playConfirm();
          setTranscription(result.transcription);
          setAnswer(result.answer || '');
          if (result.command) {
            setActiveCommand(result.command);
            addLog(`Command interpreted: ${result.command.action}`, 'OK');
          }
          if (result.device_response) {
            setDeviceResponse(result.device_response);
          }

          recordInteraction({
            isVoice: true,
            question: result.transcription || 'Voice Query',
            answer: result.answer || '',
            command: result.command || null,
          });

          setVoiceState(VOICE_STATES.ANSWERING);
          if (result.answer) {
            speakText(result.answer, {
              rate: activePersona?.voice?.rate || 1.05,
              pitch: activePersona?.voice?.pitch || 1.0,
            });
          }
        } else {
          sfx.playError();
          setErrorMessage(result.error || 'Speech processing failed.');
          addLog(`Pipeline note: ${result.error}`, 'FAILED');
          setVoiceState(VOICE_STATES.ERROR);
        }
      } catch (err) {
        sfx.stopProcessingHum();
        sfx.playError();
        setErrorMessage(err.message || 'Pipeline error.');
        addLog(`Error: ${err.message}`, 'FAILED');
        setVoiceState(VOICE_STATES.ERROR);
      }
    }, 4500);

    return () => clearTimeout(recordTimer);
  }, [
    cancelSpeech,
    setVoiceState,
    addLog,
    setProcessingStage,
    stopAndGetAudioBlob,
    setTranscription,
    setAnswer,
    setErrorMessage,
    speakText,
    recordInteraction,
    activePersona,
  ]);

  // Handle Core Click Action
  const handleCoreClick = useCallback(() => {
    if (isListening) {
      setVoiceState(VOICE_STATES.PROCESSING);
      sfx.startProcessingHum();
      addLog('Processing audio...', 'OK');
    } else if (isSpeaking) {
      cancelSpeech();
      sfx.stopProcessingHum();
      sfx.playDeactivate();
      setVoiceState(VOICE_STATES.COMPLETE);
    } else if (isIdle || state === VOICE_STATES.COMPLETE) {
      handleStartListening();
    } else {
      sfx.stopProcessingHum();
      sfx.playDeactivate();
      resetState();
    }
  }, [isListening, isSpeaking, isIdle, state, setVoiceState, addLog, cancelSpeech, handleStartListening, resetState]);

  // Handle Text Command Submission
  const handleTextQuerySubmit = useCallback(async (customText) => {
    cancelSpeech();
    resetState();
    setActiveCommand(null);
    setDeviceResponse(null);
    setVoiceState(VOICE_STATES.PROCESSING);
    setProcessingStage('question_processing');
    sfx.startProcessingHum();
    addLog(`Text query: "${customText}"`, 'OK');

    try {
      const result = await defaultVoiceService.processVoiceQuery({
        customText,
        onStageUpdate: (stage, msg) => {
          setProcessingStage(stage);
          if (msg) addLog(msg, 'OK');
        },
      });

      sfx.stopProcessingHum();

      if (result.success) {
        sfx.playConfirm();
        setTranscription(result.transcription);
        setAnswer(result.answer || '');
        if (result.command) {
          setActiveCommand(result.command);
          addLog(`Command executed: ${result.command.action}`, 'OK');
        }
        if (result.device_response) {
          setDeviceResponse(result.device_response);
        }

        recordInteraction({
          isVoice: false,
          question: customText,
          answer: result.answer || '',
          command: result.command || null,
        });

        setVoiceState(VOICE_STATES.ANSWERING);
        if (result.answer) {
          speakText(result.answer, {
            rate: activePersona?.voice?.rate || 1.05,
            pitch: activePersona?.voice?.pitch || 1.0,
          });
        }
      } else {
        sfx.playError();
        setErrorMessage(result.error || 'Failed to process query.');
        addLog(`Error: ${result.error}`, 'FAILED');
        setVoiceState(VOICE_STATES.ERROR);
      }
    } catch (err) {
      sfx.stopProcessingHum();
      sfx.playError();
      setErrorMessage(err.message || 'Pipeline processing failed.');
      addLog(`Error: ${err.message}`, 'FAILED');
      setVoiceState(VOICE_STATES.ERROR);
    }
  }, [
    cancelSpeech,
    resetState,
    setVoiceState,
    setProcessingStage,
    addLog,
    setTranscription,
    setAnswer,
    setErrorMessage,
    speakText,
    recordInteraction,
    activePersona,
  ]);

  // Hands-Free Wake Word State
  const [isWakeWordEnabled, setIsWakeWordEnabled] = useState(true);
  const handleToggleWakeWord = useCallback(() => {
    setIsWakeWordEnabled((prev) => {
      const next = !prev;
      addLog(`Hands-Free Wake Word ${next ? 'enabled ("Hey Jarvis" / "Hey Vora")' : 'disabled'}.`, 'OK');
      return next;
    });
  }, [addLog]);

  const handleWakeWordDetected = useCallback(
    ({ wakeWord, immediateCommand }) => {
      addLog(`Wake word detected: "${wakeWord}"`, 'ACTIVE');
      if (immediateCommand) {
        handleTextQuerySubmit(immediateCommand);
      } else {
        handleStartListening();
      }
    },
    [addLog, handleTextQuerySubmit, handleStartListening]
  );

  useWakeWord({
    isEnabled: isWakeWordEnabled,
    isListening,
    isProcessing,
    isSpeaking,
    onWakeWordDetected: handleWakeWordDetected,
    onLog: addLog,
  });

  // Keyboard Shortcuts (Space for mic, Escape to stop)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (document.activeElement.tagName === 'INPUT') return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleCoreClick();
      } else if (e.key === 'Escape') {
        cancelSpeech();
        sfx.stopProcessingHum();
        sfx.playDeactivate();
        resetState();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCoreClick, cancelSpeech, resetState]);

  return (
    <div className="relative w-screen h-screen flex flex-col justify-between overflow-hidden bg-[#000208] text-slate-100 scanlines vignette font-mono">
      {/* Background Holographic Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] bg-cyan-950/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Bar */}
      <TopBar
        isConnected={true}
        isBackendOnline={isBackendOnline}
        deviceConnectionState={deviceConnectionState}
        deviceDetails={deviceDetails}
        isSfxMuted={isSfxMuted}
        onToggleSfx={handleToggleSfx}
        isWakeWordEnabled={isWakeWordEnabled}
        onToggleWakeWord={handleToggleWakeWord}
        activePersonaId={activePersonaId}
        onSelectPersona={handleSelectPersona}
        isMemoryOpen={isMemoryOpen}
        onToggleMemory={() => setIsMemoryOpen((prev) => !prev)}
        historyCount={interactionHistory.length}
        onRetryConnection={startConnectionCheck}
        onToggleDebug={() => setIsDebugOpen((prev) => !prev)}
        isDebugOpen={isDebugOpen}
      />

      {/* Hero Central Stage (Spacious, Minimalist, 80% Visual Focus) */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 z-20 w-full overflow-y-auto">
        <CentralConsole
          visualState={visualState}
          statusText={statusText}
          audioData={audioData}
          persona={activePersona}
          isListening={isListening}
          isProcessing={isProcessing}
          isSpeaking={isSpeaking}
          errorMessage={errorMessage || permissionError}
          transcription={transcription}
          answer={answer}
          commandData={activeCommand}
          deviceResponse={deviceResponse}
          deviceDetails={deviceDetails}
          deviceConnectionState={deviceConnectionState}
          isBackendOnline={isBackendOnline}
          onMicClick={handleCoreClick}
          onTextSubmit={handleTextQuerySubmit}
          onReplayAudio={() => answer && speakText(answer, { rate: activePersona?.voice?.rate || 1.05, pitch: activePersona?.voice?.pitch || 1.0 })}
          onStopAudio={cancelSpeech}
          onDismissResponse={() => {
            setTranscription('');
            setAnswer('');
            setActiveCommand(null);
            setDeviceResponse(null);
          }}
        />
      </main>

      {/* Slide-Over Diagnostics & Event Log Drawer */}
      <DebugDrawer
        isOpen={isDebugOpen}
        onClose={() => setIsDebugOpen(false)}
        statusText={statusText}
        speechRecognitionState={permissionError ? 'OFFLINE' : 'ACTIVE'}
        naturalLanguageState={isBackendOnline ? 'ACTIVE' : 'OFFLINE'}
        voiceSynthesisState="ACTIVE"
        hasMicPermission={!permissionError}
        isBackendOnline={isBackendOnline}
        deviceConnectionState={deviceConnectionState}
        deviceDetails={deviceDetails}
        logs={systemLogs}
        onRetryConnection={startConnectionCheck}
      />

      {/* Slide-Over Conversation Memory & Interaction Timeline Drawer */}
      <ConversationMemoryDrawer
        isOpen={isMemoryOpen}
        onClose={() => setIsMemoryOpen(false)}
        interactions={interactionHistory}
        onReplayAudio={(text) => speakText(text, { rate: activePersona?.voice?.rate || 1.05, pitch: activePersona?.voice?.pitch || 1.0 })}
        onSelectQuery={(q) => handleTextQuerySubmit(q)}
        onClearHistory={handleClearHistory}
        activePersona={activePersona}
      />
    </div>
  );
}

