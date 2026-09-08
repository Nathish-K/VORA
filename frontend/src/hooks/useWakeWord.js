import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useWakeWord Hook
 * Robust, continuous, low-overhead in-browser wake word listener using Web Speech API.
 * Detects "Hey Jarvis", "Jarvis", "Hey Vora", "Vora", etc.
 */

const WAKE_WORDS = [
  'hey jarvis',
  'hi jarvis',
  'ok jarvis',
  'hello jarvis',
  'jarvis',
  'javis',
  'hey javis',
  'jarves',
  'jarvez',
  'javas',
  'travis',
  'hey travis',
  'service',
  'hey service',
  'hey vora',
  'hi vora',
  'ok vora',
  'hello vora',
  'vora',
  'flora',
  'laura',
  'bora',
  'voice for all',
  'voice overall',
  'voice of all',
];

export function useWakeWord({
  isEnabled = true,
  isListening = false,
  isProcessing = false,
  isSpeaking = false,
  onWakeWordDetected,
  onLog,
} = {}) {
  const [isWakeWordActive, setIsWakeWordActive] = useState(isEnabled);
  const [isSupported, setIsSupported] = useState(true);
  const [lastHeard, setLastHeard] = useState('');

  const recognitionRef = useRef(null);
  const isRunningRef = useRef(false);
  const isEnabledRef = useRef(isEnabled);
  const isBusyRef = useRef(isListening || isProcessing || isSpeaking);
  const restartTimerRef = useRef(null);

  useEffect(() => {
    isEnabledRef.current = isEnabled;
    setIsWakeWordActive(isEnabled);
  }, [isEnabled]);

  useEffect(() => {
    isBusyRef.current = isListening || isProcessing || isSpeaking;
  }, [isListening, isProcessing, isSpeaking]);

  const handleResult = useCallback(
    (event) => {
      if (isBusyRef.current || !isEnabledRef.current) return;

      const results = event.results;
      const heardTranscripts = [];

      for (let i = event.resultIndex; i < results.length; i++) {
        const item = results[i];
        if (!item) continue;
        for (let j = 0; j < item.length; j++) {
          if (item[j]?.transcript) {
            heardTranscripts.push(item[j].transcript.trim().toLowerCase());
          }
        }
      }

      if (heardTranscripts.length === 0) return;

      const primaryText = heardTranscripts[0];
      setLastHeard(primaryText);
      console.log('[WakeWord Heard]:', primaryText, heardTranscripts);

      // Check all heard transcripts / alternatives for wake words
      for (const rawText of heardTranscripts) {
        const cleanText = rawText.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ' ').replace(/\s+/g, ' ').trim();
        
        for (const wake of WAKE_WORDS) {
          const idx = cleanText.indexOf(wake);
          if (idx !== -1) {
            console.log(`[WakeWord MATCHED]: "${wake}" in text "${rawText}"`);
            if (onLog) onLog(`Wake phrase detected: "${wake}"`, 'ACTIVE');

            // Extract any immediate trailing command (e.g. "hey jarvis turn on flashlight" -> "turn on flashlight")
            const afterWake = cleanText.substring(idx + wake.length).trim();
            const immediateCommand = afterWake.length > 2 ? afterWake : null;

            if (onWakeWordDetected) {
              onWakeWordDetected({
                wakeWord: wake,
                fullTranscript: rawText,
                immediateCommand,
              });
            }
            return;
          }
        }
      }
    },
    [onWakeWordDetected, onLog]
  );

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      console.warn('[WakeWord] SpeechRecognition not supported in this browser.');
      return;
    }

    if (isRunningRef.current || isBusyRef.current || !isEnabledRef.current) {
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) { }
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';
      recognition.maxAlternatives = 5;

      recognition.onstart = () => {
        isRunningRef.current = true;
        console.log('[WakeWord] Continuous wake-word listener is ACTIVE.');
      };

      recognition.onresult = handleResult;

      recognition.onerror = (e) => {
        if (e.error === 'not-allowed') {
          console.warn('[WakeWord] Microphone permission denied or blocked.');
          if (onLog) onLog('Microphone permission needed for Wake Word.', 'FAILED');
        } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
          console.warn('[WakeWord] Recognition status:', e.error);
        }
      };

      recognition.onend = () => {
        isRunningRef.current = false;
        // Auto-restart loop if still enabled and not busy
        if (isEnabledRef.current && !isBusyRef.current) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (isEnabledRef.current && !isBusyRef.current && !isRunningRef.current) {
              startListening();
            }
          }, 300);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      isRunningRef.current = false;
      console.warn('[WakeWord] Could not initialize speech recognition:', err);
    }
  }, [handleResult, onLog]);

  const stopListening = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) { }
      recognitionRef.current = null;
    }
    isRunningRef.current = false;
  }, []);

  // Manage listening lifecycle based on active assistant states
  useEffect(() => {
    const isBusy = isListening || isProcessing || isSpeaking;
    if (!isEnabled || isBusy) {
      stopListening();
    } else {
      startListening();
    }

    return () => stopListening();
  }, [isEnabled, isListening, isProcessing, isSpeaking, startListening, stopListening]);

  return {
    isSupported,
    isWakeWordActive,
    lastHeard,
    startListening,
    stopListening,
  };
}
