import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useVoiceState, VOICE_STATES } from '../hooks/useVoiceState';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { defaultVoiceService } from '../services/voiceService';

import { TopBar } from '../components/Console/TopBar';
import { StatusPanel } from '../components/Console/StatusPanel';
import { AudioLevelPanel } from '../components/Console/AudioLevelPanel';
import { VoiceAnalysisPanel } from '../components/Console/VoiceAnalysisPanel';
import { SystemLogPanel } from '../components/Console/SystemLogPanel';
import { ResponsePanel } from '../components/Console/ResponsePanel';
import { CentralConsole } from '../components/Console/CentralConsole';

import { extractAudioMetrics, createDefaultAudioData } from '../utils/AudioAnalyzer';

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

  // Active command & device response tracking
  const [activeCommand, setActiveCommand] = useState(null);
  const [deviceResponse, setDeviceResponse] = useState(null);

  // System status checks
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [isAndroidConnected, setIsAndroidConnected] = useState(false);
  const [deviceConnectionState, setDeviceConnectionState] = useState('CHECKING'); // 'CHECKING', 'CONNECTED', 'FAILED'
  const [deviceDetails, setDeviceDetails] = useState({
    device: 'Redmi K50i',
    ip: '10.170.111.133',
    port: 8080,
    message: 'Connecting to device...',
  });

  // Dynamic Event Log History
  const [systemLogs, setSystemLogs] = useState([
    { message: 'Initializing VoiceForAll Assistant...', status: 'OK' },
    { message: 'Connecting to Audio Input...', status: 'OK' },
    { message: 'Speech Recognition Engine...', status: 'OK' },
    { message: 'Natural Language Processing...', status: 'OK' },
    { message: 'Response Generation...', status: 'READY' },
    { message: 'Voice Synthesis...', status: 'READY' },
  ]);

  const addLog = useCallback((message, status = 'OK') => {
    setSystemLogs((prev) => [...prev.slice(-30), { message, status }]);
  }, []);

  // 15-Second Device Connection Window Logic
  const startConnectionCheck = useCallback(() => {
    setDeviceConnectionState('CHECKING');
    addLog('Initiating 15-second Android device connection check...', 'ACTIVE');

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
            ip: res.ip || '10.170.111.133',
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
        addLog('Connection window expired (15s): Android server unreachable.', 'FAILED');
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
      addLog('Synthesizing audio output...', 'ACTIVE');
    },
    onEnd: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
      addLog('Voice synthesis finished.', 'READY');
    },
    onError: () => {
      setVoiceState(VOICE_STATES.COMPLETE);
    },
  });

  // Combine live mic amplitude or speech amplitude
  const effectiveAmplitude = isListening ? amplitude : isSpeaking ? speechAmplitude : 0;
  const audioDataRef = useRef(createDefaultAudioData());
  const audioData = extractAudioMetrics(frequencyData, effectiveAmplitude, audioDataRef);

  // Voice state visual string for VoiceCore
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
    ? `PROCESSING... (${processingStage || 'pipeline'})`
    : isSpeaking
    ? 'RESPONDING...'
    : 'READY TO LISTEN';

  // Handle Voice Recording Toggle Cycle
  const handleStartListening = useCallback(() => {
    cancelSpeech();
    setErrorMessage('');
    setActiveCommand(null);
    setDeviceResponse(null);
    setVoiceState(VOICE_STATES.LISTENING);
    addLog('Microphone input activated.', 'ACTIVE');

    const recordTimer = setTimeout(async () => {
      setVoiceState(VOICE_STATES.PROCESSING);
      setProcessingStage('recording');
      addLog('Audio capture complete. Processing pipeline...', 'OK');

      try {
        const audioBlob = await stopAndGetAudioBlob();

        const result = await defaultVoiceService.processVoiceQuery({
          audioBlob,
          onStageUpdate: (stage, msg) => {
            setProcessingStage(stage);
            if (msg) addLog(msg, 'OK');
          },
        });

        if (result.success) {
          setTranscription(result.transcription);
          setAnswer(result.answer || '');
          if (result.command) {
            setActiveCommand(result.command);
            addLog(`Command interpreted: ${result.command.action}`, 'EXECUTED');
          }
          if (result.device_response) {
            setDeviceResponse(result.device_response);
          }

          setVoiceState(VOICE_STATES.ANSWERING);
          if (result.answer) {
            speakText(result.answer, { rate: 1.05 });
          }
        } else {
          setErrorMessage(result.error || 'Speech processing failed.');
          addLog(`Pipeline error: ${result.error}`, 'FAILED');
          setVoiceState(VOICE_STATES.ERROR);
        }
      } catch (err) {
        setErrorMessage(err.message || 'Pipeline error.');
        addLog(`Unexpected error: ${err.message}`, 'FAILED');
        setVoiceState(VOICE_STATES.ERROR);
      }
    }, 4500);

    return () => clearTimeout(recordTimer);
  }, [cancelSpeech, setVoiceState, addLog, setProcessingStage, stopAndGetAudioBlob, setTranscription, setAnswer, setErrorMessage, speakText]);

  // Handle Core Click Action
  const handleCoreClick = useCallback(() => {
    if (isListening) {
      setVoiceState(VOICE_STATES.PROCESSING);
      addLog('Manual stop requested.', 'OK');
    } else if (isSpeaking) {
      cancelSpeech();
      setVoiceState(VOICE_STATES.COMPLETE);
    } else if (isIdle || state === VOICE_STATES.COMPLETE) {
      handleStartListening();
    } else {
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
    addLog(`Text query submitted: "${customText}"`, 'OK');

    try {
      const result = await defaultVoiceService.processVoiceQuery({
        customText,
        onStageUpdate: (stage, msg) => {
          setProcessingStage(stage);
          if (msg) addLog(msg, 'OK');
        },
      });

      if (result.success) {
        setTranscription(result.transcription);
        setAnswer(result.answer || '');
        if (result.command) {
          setActiveCommand(result.command);
          addLog(`Command executed: ${result.command.action}`, 'EXECUTED');
        }
        if (result.device_response) {
          setDeviceResponse(result.device_response);
        }

        setVoiceState(VOICE_STATES.ANSWERING);
        if (result.answer) {
          speakText(result.answer, { rate: 1.05 });
        }
      } else {
        setErrorMessage(result.error || 'Failed to process text query.');
        addLog(`Query error: ${result.error}`, 'FAILED');
        setVoiceState(VOICE_STATES.ERROR);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Pipeline processing failed.');
      addLog(`Execution error: ${err.message}`, 'FAILED');
      setVoiceState(VOICE_STATES.ERROR);
    }
  }, [cancelSpeech, resetState, setVoiceState, setProcessingStage, addLog, setTranscription, setAnswer, setErrorMessage, speakText]);

  // Keyboard Shortcuts (Space for mic, Escape to stop)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (document.activeElement.tagName === 'INPUT') return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleCoreClick();
      } else if (e.key === 'Escape') {
        cancelSpeech();
        resetState();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCoreClick, cancelSpeech, resetState]);

  return (
    <div className="relative w-screen h-screen flex flex-col justify-between overflow-hidden bg-[#02060e] text-slate-100 scanlines vignette font-mono">
      {/* Background Holographic Ambient Glow */}
      <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-cyan-950/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] bg-blue-950/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Bar */}
      <TopBar
        isConnected={true}
        isBackendOnline={isBackendOnline}
        deviceConnectionState={deviceConnectionState}
        deviceDetails={deviceDetails}
        onRetryConnection={startConnectionCheck}
      />

      {/* Main Responsive Grid Layout */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 overflow-hidden z-20 items-stretch max-w-[1700px] w-full mx-auto">
        {/* Left Information Column (3 cols on desktop) */}
        <div className="hidden lg:flex lg:col-span-3 flex-col justify-between gap-3 overflow-hidden">
          <StatusPanel
            statusText={statusText}
            speechRecognitionState={permissionError ? 'OFFLINE' : 'ACTIVE'}
            naturalLanguageState={isBackendOnline ? 'ACTIVE' : 'OFFLINE'}
            voiceSynthesisState="ACTIVE"
            systemHealthState={isAndroidConnected ? 'OPTIMAL' : 'DEGRADED'}
            hasMicPermission={!permissionError}
            isBackendOnline={isBackendOnline}
            isAndroidConnected={isAndroidConnected}
            deviceConnectionState={deviceConnectionState}
            deviceDetails={deviceDetails}
            onRetryConnection={startConnectionCheck}
          />
          <AudioLevelPanel frequencyData={frequencyData} isListening={isListening} />
        </div>

        {/* Central Console Stage (6 cols on desktop) */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center h-full">
          <CentralConsole
            visualState={visualState}
            statusText={statusText}
            audioData={audioData}
            isListening={isListening}
            isProcessing={isProcessing}
            isSpeaking={isSpeaking}
            errorMessage={errorMessage || permissionError}
            onMicClick={handleCoreClick}
            onTextSubmit={handleTextQuerySubmit}
          />
        </div>

        {/* Right Side Column (3 cols on desktop) */}
        <div className="hidden lg:flex lg:col-span-3 flex-col justify-between gap-3 overflow-hidden">
          <VoiceAnalysisPanel audioData={audioData} isListening={isListening} />
          <SystemLogPanel logs={systemLogs} />
          <ResponsePanel
            transcription={transcription}
            answer={answer}
            commandData={activeCommand}
            deviceResponse={deviceResponse}
            isSpeaking={isSpeaking}
            onReplayAudio={() => answer && speakText(answer)}
            onStopAudio={cancelSpeech}
          />
        </div>
      </main>

      {/* Mobile/Tablet Collapsible Bottom Drawer for Panels */}
      <div className="lg:hidden p-3 border-t border-cyan-500/20 bg-[#030a16]/90 backdrop-blur-md z-30">
        <ResponsePanel
          transcription={transcription}
          answer={answer}
          commandData={activeCommand}
          deviceResponse={deviceResponse}
          isSpeaking={isSpeaking}
          onReplayAudio={() => answer && speakText(answer)}
          onStopAudio={cancelSpeech}
        />
      </div>
    </div>
  );
}
