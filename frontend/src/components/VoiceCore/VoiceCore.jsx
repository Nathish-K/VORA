import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import { AmbientGlow } from './layers/AmbientGlow';
import { ParticleField } from './layers/ParticleField';
import { CoreGlow } from './layers/CoreGlow';
import { OrbitalRings } from './layers/OrbitalRings';
import { RadialEnergy } from './layers/RadialEnergy';
import { OuterParticles } from './layers/OuterParticles';
import { createDefaultAudioData } from '../../utils/AudioAnalyzer';

/**
 * VoiceCore - Procedural 3D Audio-Reactive Energy Core
 *
 * Responsibilities:
 * - Purely visual renderer & animator for the VoiceForAll holographic energy system.
 * - Orchestrates 6 modular layers: AmbientGlow, ParticleField, CoreGlow, OrbitalRings, RadialEnergy, OuterParticles.
 * - Does NOT own microphone stream capture or mic button action logic.
 */
export function VoiceCore({
  state = 'IDLE',
  audioData = createDefaultAudioData(),
  compact = false,
  showDebug = false,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef(state);
  const audioRef = useRef(audioData);

  // Development debug configuration parameters
  const [config, setConfig] = useState({
    particleCount: 5000,
    particleSize: 1.0,
    particleSpeed: 1.0,
    orbitalSpeed: 1.0,
    coreIntensity: 1.0,
    coreScale: 1.0,
    glowIntensity: 0.35,
    audioSensitivity: 1.0,
  });

  const [isDebugOpen, setIsDebugOpen] = useState(showDebug);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    audioRef.current = audioData || createDefaultAudioData();
  }, [audioData]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 360;
    let height = container.clientHeight || 360;
    if (width < 50) width = 360;
    if (height < 50) height = 360;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.2;

    // 2. WebGL Renderer with Alpha Transparency
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0.0); // Transparent background

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    const handleContextLost = (e) => {
      e.preventDefault();
      console.warn('VoiceCore: WebGL context lost');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(canvas);

    // 3. Initialize Modular Visual Layers (Phase 1)
    const ambientGlowLayer = new AmbientGlow(config);
    const particleFieldLayer = new ParticleField({ particleCount: config.particleCount });
    const coreGlowLayer = new CoreGlow(config);
    const orbitalRingsLayer = new OrbitalRings({ ringCount: 6 });
    const radialEnergyLayer = new RadialEnergy({ rayCount: 20 });
    const outerParticlesLayer = new OuterParticles({ outerParticleCount: 400 });

    const layers = [
      ambientGlowLayer,
      particleFieldLayer,
      coreGlowLayer,
      orbitalRingsLayer,
      radialEnergyLayer,
      outerParticlesLayer,
    ];

    layers.forEach((layer) => {
      scene.add(layer.getObject());
    });

    // 4. Animation Loop
    let animationFrameId = null;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      const delta = clock.getDelta();
      const currentState = stateRef.current;
      const rawAudio = audioRef.current;

      // Apply audio sensitivity multiplier
      const sens = config.audioSensitivity || 1.0;
      const activeAudio = {
        volume: Math.min(1.0, (rawAudio.volume || 0) * sens),
        bass: Math.min(1.0, (rawAudio.bass || 0) * sens),
        mid: Math.min(1.0, (rawAudio.mid || 0) * sens),
        treble: Math.min(1.0, (rawAudio.treble || 0) * sens),
        frequencyAverage: Math.min(1.0, (rawAudio.frequencyAverage || 0) * sens),
        isSpeaking: rawAudio.isSpeaking || false,
      };

      // Update all visual layers independently
      ambientGlowLayer.update(elapsedTime, delta, activeAudio, currentState, config);
      particleFieldLayer.update(elapsedTime, delta, activeAudio, currentState, config);
      coreGlowLayer.update(elapsedTime, delta, activeAudio, currentState, config);
      orbitalRingsLayer.update(elapsedTime, delta, activeAudio, currentState, config);
      radialEnergyLayer.update(elapsedTime, delta, activeAudio, currentState, config);
      outerParticlesLayer.update(elapsedTime, delta, activeAudio, currentState, config);

      renderer.render(scene, camera);
    };

    animate();

    // 5. Resize Listener
    const handleResize = () => {
      if (!container) return;
      let w = container.clientWidth || 360;
      let h = container.clientHeight || 360;
      if (w < 50) w = 360;
      if (h < 50) h = 360;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // 6. Cleanup on Unmount
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      layers.forEach((layer) => {
        scene.remove(layer.getObject());
        layer.dispose();
      });

      renderer.dispose();
      if (container && canvas && container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [config.particleCount]); // Re-initialize if particle count setting changes

  return (
    <div className={`relative flex items-center justify-center select-none ${compact ? 'w-56 h-56' : 'w-72 h-72 sm:w-96 sm:h-96'}`}>
      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />

      {/* Dev Debug Toggle Button */}
      {showDebug && (
        <button
          type="button"
          onClick={() => setIsDebugOpen((prev) => !prev)}
          className="absolute top-2 right-2 z-40 text-xs px-2 py-1 bg-amber-950/70 text-amber-300 border border-amber-500/40 rounded hover:bg-amber-900/90 transition-colors"
        >
          {isDebugOpen ? 'Close Debug' : 'Debug VoiceCore'}
        </button>
      )}

      {/* Development Debug Controls Overlay Panel */}
      {showDebug && isDebugOpen && (
        <div className="absolute top-10 right-2 z-50 p-3 bg-black/90 border border-amber-500/50 rounded-lg text-amber-200 text-xs w-64 space-y-2 backdrop-blur-md shadow-2xl">
          <div className="font-semibold border-b border-amber-500/30 pb-1 text-amber-300">VoiceCore Debug Config</div>

          <div>
            <label className="flex justify-between">
              <span>Particle Count ({config.particleCount})</span>
            </label>
            <input
              type="range"
              min="1000"
              max="15000"
              step="500"
              value={config.particleCount}
              onChange={(e) => setConfig({ ...config, particleCount: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <label className="flex justify-between">
              <span>Particle Size ({config.particleSize.toFixed(1)})</span>
            </label>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={config.particleSize}
              onChange={(e) => setConfig({ ...config, particleSize: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <label className="flex justify-between">
              <span>Orbital Speed ({config.orbitalSpeed.toFixed(1)})</span>
            </label>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={config.orbitalSpeed}
              onChange={(e) => setConfig({ ...config, orbitalSpeed: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <label className="flex justify-between">
              <span>Core Scale ({config.coreScale.toFixed(1)})</span>
            </label>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.1"
              value={config.coreScale}
              onChange={(e) => setConfig({ ...config, coreScale: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <label className="flex justify-between">
              <span>Audio Sensitivity ({config.audioSensitivity.toFixed(1)})</span>
            </label>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={config.audioSensitivity}
              onChange={(e) => setConfig({ ...config, audioSensitivity: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
