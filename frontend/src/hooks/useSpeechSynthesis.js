import { useState, useEffect, useRef, useCallback } from 'react';

export function useSpeechSynthesis({ onStart, onEnd, onError } = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [speechAmplitude, setSpeechAmplitude] = useState(0);

  const animFrameRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available && available.length > 0) {
        setVoices(available);
        // Find preferred futuristic / clear English voice
        const preferred =
          available.find((v) => v.name.includes('Google') && v.lang.startsWith('en')) ||
          available.find((v) => v.name.includes('Natural') && v.lang.startsWith('en')) ||
          available.find((v) => v.lang.startsWith('en-US')) ||
          available.find((v) => v.lang.startsWith('en')) ||
          available[0];
        setSelectedVoice(preferred);
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Simulate speaking amplitude rhythm for HUD core
  const startSpeechPulse = useCallback(() => {
    let step = 0;
    const pulseLoop = () => {
      step += 0.12;
      // Speech modulation rhythm with pauses
      const base = 0.35 + Math.sin(step) * 0.25 + Math.cos(step * 2.3) * 0.15;
      const clamped = Math.max(0.15, Math.min(0.85, base));
      setSpeechAmplitude(clamped);
      animFrameRef.current = requestAnimationFrame(pulseLoop);
    };
    pulseLoop();
  }, []);

  const stopSpeechPulse = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setSpeechAmplitude(0);
  }, []);

  const speakText = useCallback(
    (text, { rate = 1.05, pitch = 1.0, onStart: customOnStart, onEnd: customOnEnd } = {}) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (customOnStart) customOnStart();
        if (onStart) onStart();
        setTimeout(() => {
          if (customOnEnd) customOnEnd();
          if (onEnd) onEnd();
        }, 2500);
        return;
      }

      window.speechSynthesis.cancel();

      if (!text || !text.trim()) {
        if (customOnEnd) customOnEnd();
        if (onEnd) onEnd();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      utterance.rate = rate;
      utterance.pitch = pitch;

      utterance.onstart = () => {
        setIsSpeaking(true);
        startSpeechPulse();
        if (customOnStart) {
          customOnStart();
        } else if (onStart) {
          onStart();
        }
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        stopSpeechPulse();
        if (customOnEnd) {
          customOnEnd();
        } else if (onEnd) {
          onEnd();
        }
      };

      utterance.onerror = (event) => {
        console.warn('SpeechSynthesis error:', event);
        setIsSpeaking(false);
        stopSpeechPulse();
        if (onError) onError(event);
        if (customOnEnd) {
          customOnEnd();
        } else if (onEnd) {
          onEnd();
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [selectedVoice, onStart, onEnd, onError, startSpeechPulse, stopSpeechPulse]
  );

  const cancelSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    stopSpeechPulse();
  }, [stopSpeechPulse]);

  return {
    isSpeaking,
    speechAmplitude,
    speakText,
    cancelSpeech,
    voices,
    selectedVoice,
    setSelectedVoice,
  };
}
