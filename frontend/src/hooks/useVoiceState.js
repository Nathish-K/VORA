import { useState, useCallback, useRef } from 'react';

/**
 * Valid UI States in Voice For All
 * IDLE -> LISTENING -> PROCESSING -> TRANSCRIBING -> ANSWERING -> SPEAKING -> COMPLETE -> ERROR
 */
export const VOICE_STATES = {
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  TRANSCRIBING: 'TRANSCRIBING',
  ANSWERING: 'ANSWERING',
  SPEAKING: 'SPEAKING',
  COMPLETE: 'COMPLETE',
  ERROR: 'ERROR',
};

export function useVoiceState() {
  const [state, setState] = useState(VOICE_STATES.IDLE);
  const [transcription, setTranscription] = useState('');
  const [answer, setAnswer] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [processingStage, setProcessingStage] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);

  const setVoiceState = useCallback((newState) => {
    setState(newState);
  }, []);

  const resetState = useCallback(() => {
    setState(VOICE_STATES.IDLE);
    setTranscription('');
    setAnswer('');
    setErrorMessage('');
    setProcessingStage('');
  }, []);

  const addHistoryItem = useCallback((item) => {
    setHistory((prev) => [
      {
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        question: item.question,
        answer: item.answer,
        metrics: item.metrics,
      },
      ...prev.slice(0, 19), // Keep latest 20 items
    ]);
  }, []);

  return {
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
    isIdle: state === VOICE_STATES.IDLE,
    isListening: state === VOICE_STATES.LISTENING,
    isProcessing: state === VOICE_STATES.PROCESSING || state === VOICE_STATES.TRANSCRIBING,
    isAnswering: state === VOICE_STATES.ANSWERING || state === VOICE_STATES.SPEAKING,
    isSpeaking: state === VOICE_STATES.SPEAKING,
    isComplete: state === VOICE_STATES.COMPLETE,
    isError: state === VOICE_STATES.ERROR,
  };
}
