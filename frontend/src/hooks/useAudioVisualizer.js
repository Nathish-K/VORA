import { useState, useEffect, useRef, useCallback } from 'react';
import { encodePCM16WAV, resampleTo16kHz } from '../utils/wavEncoder';

export function useAudioVisualizer(isListening) {
  const [amplitude, setAmplitude] = useState(0);
  const [frequencyData, setFrequencyData] = useState(() => new Uint8Array(32));
  const [hasPermission, setHasPermission] = useState(null);
  const [permissionError, setPermissionError] = useState(null);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const processorRef = useRef(null);
  const streamRef = useRef(null);
  const pcmChunksRef = useRef([]);
  const animFrameRef = useRef(null);

  const cleanupAudio = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAmplitude(0);
  }, []);

  // Initialize Microphone & Web Audio Analyser & Raw PCM Recorder
  const startListening = useCallback(async () => {
    cleanupAudio();
    pcmChunksRef.current = [];

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Web Audio API / getUserMedia is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: false, // Let our backend spectral gating handle noise reduction
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      setHasPermission(true);
      setPermissionError(null);

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Visualizer Analyser Node
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      // Raw PCM Stream Capture for 16kHz WAV Generation
      const bufferSize = 4096;
      const processor = ctx.createScriptProcessor(bufferSize, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        // Copy chunk
        pcmChunksRef.current.push(new Float32Array(inputData));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateMeter = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalizedAmp = Math.min(1.0, avg / 128.0);

        setAmplitude(normalizedAmp);
        setFrequencyData(new Uint8Array(dataArray));

        animFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err) {
      console.warn('Microphone initialization warning:', err.message);
      setHasPermission(false);
      setPermissionError(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access in your browser.'
          : err.message
      );

      // Synthetic pulse fallback
      let step = 0;
      const fallbackLoop = () => {
        step += 0.05;
        const syntheticAmp = 0.2 + Math.abs(Math.sin(step)) * 0.4;
        setAmplitude(syntheticAmp);
        const synthFreq = new Uint8Array(32);
        for (let i = 0; i < 32; i++) {
          synthFreq[i] = Math.floor(Math.abs(Math.sin(step + i * 0.2)) * 180);
        }
        setFrequencyData(synthFreq);
        animFrameRef.current = requestAnimationFrame(fallbackLoop);
      };
      fallbackLoop();
    }
  }, [cleanupAudio]);

  /**
   * Stops recording, stitches PCM chunks, resamples to 16 kHz, and encodes to WAV Blob.
   */
  const stopAndGetAudioBlob = useCallback(() => {
    return new Promise((resolve) => {
      const chunks = pcmChunksRef.current;
      const ctx = audioContextRef.current;
      const sampleRate = ctx ? ctx.sampleRate : 48000;

      if (!chunks || chunks.length === 0) {
        cleanupAudio();
        resolve(null);
        return;
      }

      // Calculate total sample count
      let totalLength = 0;
      for (const c of chunks) {
        totalLength += c.length;
      }

      // Stitch chunks into single Float32Array
      const merged = new Float32Array(totalLength);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }

      // Resample to 16,000 Hz if needed
      const resampled = resampleTo16kHz(merged, sampleRate);

      // Encode into 16-bit PCM RIFF WAV
      const wavBlob = encodePCM16WAV(resampled, 16000);

      cleanupAudio();
      resolve(wavBlob);
    });
  }, [cleanupAudio]);

  useEffect(() => {
    if (isListening) {
      startListening();
    } else {
      cleanupAudio();
    }
    return () => {
      cleanupAudio();
    };
  }, [isListening, startListening, cleanupAudio]);

  return {
    amplitude,
    frequencyData,
    hasPermission,
    permissionError,
    stopAndGetAudioBlob,
  };
}
