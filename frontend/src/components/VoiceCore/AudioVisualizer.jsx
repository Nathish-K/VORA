import React, { useEffect, useRef } from 'react';
import { VOICE_STATES } from '../../hooks/useVoiceState';

export function AudioVisualizer({ state, frequencyData, amplitude, compact = false }) {
  const canvasRef = useRef(null);
  const isListening = state === VOICE_STATES.LISTENING;
  const isSpeaking = state === VOICE_STATES.SPEAKING;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let rotation = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const baseRadius = compact ? 32 : 54;
      const numBars = 36;
      rotation += isListening ? 0.008 : 0.002;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotation);

      for (let i = 0; i < numBars; i++) {
        const angle = (i / numBars) * Math.PI * 2;
        let barHeight = 3;

        if (isListening && frequencyData && frequencyData.length > 0) {
          const freqIndex = i % frequencyData.length;
          const val = frequencyData[freqIndex] / 255.0;
          barHeight = 3 + val * (compact ? 18 : 32) + amplitude * (compact ? 12 : 20);
        } else if (isSpeaking) {
          const wave = Math.sin(Date.now() * 0.008 + i * 0.4);
          barHeight = 3 + Math.max(0, wave) * (compact ? 10 : 16);
        } else {
          const idleWave = Math.sin(Date.now() * 0.002 + i * 0.2);
          barHeight = 2 + Math.max(0, idleWave) * (compact ? 3 : 5);
        }

        const x1 = Math.cos(angle) * baseRadius;
        const y1 = Math.sin(angle) * baseRadius;
        const x2 = Math.cos(angle) * (baseRadius + barHeight);
        const y2 = Math.sin(angle) * (baseRadius + barHeight);

        const alpha = isListening ? 0.7 + (barHeight / 50) * 0.3 : isSpeaking ? 0.6 : 0.25;
        ctx.strokeStyle = isListening
          ? `rgba(0, 242, 254, ${alpha})`
          : isSpeaking
          ? `rgba(79, 172, 254, ${alpha})`
          : `rgba(4, 217, 255, ${alpha})`;
        ctx.lineWidth = isListening ? 2 : 1.2;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        if (barHeight > (compact ? 10 : 14)) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x2, y2, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isListening, isSpeaking, frequencyData, amplitude, compact]);

  return (
    <canvas
      ref={canvasRef}
      width={compact ? 180 : 280}
      height={compact ? 180 : 280}
      className="absolute inset-0 m-auto pointer-events-none w-full h-full"
    />
  );
}
