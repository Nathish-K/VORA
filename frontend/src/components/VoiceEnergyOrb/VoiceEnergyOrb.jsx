import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { VOICE_STATES } from '../../hooks/useVoiceState';
import './VoiceEnergyOrb.css';

export function VoiceEnergyOrb({ state = VOICE_STATES.IDLE, amplitude = 0 }) {
  const mountRef = useRef(null);

  // Refs for tracking target and smoothed values without triggering re-renders
  const stateRef = useRef(state);
  const amplitudeRef = useRef(amplitude);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    amplitudeRef.current = amplitude;
  }, [amplitude]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Safely evaluate dimensions with container fallback
    let width = container.clientWidth || 360;
    let height = container.clientHeight || 360;
    if (width < 50) width = 360;
    if (height < 50) height = 360;

    // Mobile/Desktop performance tiering
    const isMobile = window.innerWidth < 768 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const particleCount = isMobile ? 2800 : 5000;
    const ringParticleCount = isMobile ? 140 : 220;
    const spikeCount = 8;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.6;

    // 2. WebGL Renderer with Alpha Transparency
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0.0); // 100% Transparent background

    const canvas = renderer.domElement;
    const handleContextLost = (e) => {
      e.preventDefault();
      console.warn('WebGL context lost - preventing crash');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(canvas);
    canvas.className = 'voice-energy-orb-canvas';

    // -------------------------------------------------------------
    // 3. CONTROLLED COMPACT WHITE-HOT PLASMA CORE (12% Diameter)
    // -------------------------------------------------------------
    const coreGeometry = new THREE.PlaneGeometry(0.32, 0.32);
    const coreMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAmplitude;
        varying vec2 vUv;

        void main() {
          float dist = distance(vUv, vec2(0.5));
          if (dist > 0.5) discard;

          float intensity = pow(smoothstep(0.5, 0.0, dist), 2.4);

          vec3 colWhite = vec3(1.0, 1.0, 1.0);
          vec3 colGold  = vec3(1.0, 0.85, 0.1);
          vec3 colOrange = vec3(1.0, 0.45, 0.0);

          vec3 color = mix(colOrange, colGold, clamp((0.5 - dist) * 2.5, 0.0, 1.0));
          if (dist < 0.10) color = mix(colGold, colWhite, clamp((0.10 - dist) / 0.10, 0.0, 1.0));

          float pulse = 0.88 + 0.12 * sin(uTime * 3.5) + uAmplitude * 0.25;
          float alpha = intensity * pulse;

          gl_FragColor = vec4(color * alpha * 1.15, alpha * 0.9);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    scene.add(coreMesh);

    // -------------------------------------------------------------
    // 4. 3D PARTICLE SPHERE (HOLLOW CENTER & 3D DEPTH ATTENUATION)
    // -------------------------------------------------------------
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const colors = new Float32Array(particleCount * 3);
    const randoms = new Float32Array(particleCount);

    const colorWhite = new THREE.Color('#FFFFFF');
    const colorGold = new THREE.Color('#FFD700');
    const colorAmber = new THREE.Color('#FFB000');
    const colorOrange = new THREE.Color('#FF8C00');
    const colorRedOrange = new THREE.Color('#FF4500');

    for (let i = 0; i < particleCount; i++) {
      // Hollow center density profile: radius between 0.82 and 1.47 (leaves mic button region clear & dark)
      const radius = 0.82 + Math.pow(Math.random(), 1.6) * 0.65;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3 + 0] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      // Particle size distribution: 78% tiny, 18% medium, 4% bright
      const sizeRand = Math.random();
      if (sizeRand < 0.78) {
        sizes[i] = 0.55 + Math.random() * 0.55; // Tiny (0.55 - 1.1)
      } else if (sizeRand < 0.96) {
        sizes[i] = 1.15 + Math.random() * 0.65; // Medium (1.15 - 1.8)
      } else {
        sizes[i] = 1.9 + Math.random() * 0.8;  // Bright (1.9 - 2.7)
      }

      randoms[i] = Math.random();

      // Per-layer plasma color palette (White is rare: <4%)
      let pColor = new THREE.Color();
      const normRadius = (radius - 0.82) / 0.65;

      if (normRadius < 0.15) {
        pColor.copy(Math.random() < 0.04 ? colorWhite : colorGold);
      } else if (normRadius < 0.60) {
        pColor.lerpColors(colorGold, colorAmber, Math.random());
      } else if (normRadius < 0.88) {
        pColor.lerpColors(colorAmber, colorOrange, Math.random());
      } else {
        pColor.lerpColors(colorOrange, colorRedOrange, Math.random());
      }

      colors[i * 3 + 0] = pColor.r;
      colors[i * 3 + 1] = pColor.g;
      colors[i * 3 + 2] = pColor.b;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    particleGeometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    particleGeometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: 0 },
        uSpeedMult: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uAmplitude;
        uniform float uSpeedMult;
        attribute float aSize;
        attribute vec3 aColor;
        attribute float aRandom;

        varying vec3 vColor;
        varying float vDepthFactor;

        void main() {
          vColor = aColor;
          vec3 pos = position;

          // Organic plasma circulation around Y axis + sinusoidal wobble
          float speed = (0.12 + aRandom * 0.28) * uSpeedMult;
          float angle = uTime * speed;
          float cosA = cos(angle);
          float sinA = sin(angle);

          vec3 rotPos = vec3(
            pos.x * cosA - pos.z * sinA,
            pos.y + sin(uTime * 1.8 + aRandom * 6.28) * (0.025 + uAmplitude * 0.08),
            pos.x * sinA + pos.z * cosA
          );

          // Audio-reactive smooth expansion
          float expand = 1.0 + uAmplitude * (0.18 + aRandom * 0.22);
          rotPos *= expand;

          vec4 mvPosition = modelViewMatrix * vec4(rotPos, 1.0);

          // Calculate 3D depth factor (-1.5 back to +1.5 front)
          vDepthFactor = clamp((rotPos.z + 1.4) / 2.8, 0.0, 1.0);

          // Depth-based size scaling (front particles larger, back particles smaller)
          float depth = max(-mvPosition.z, 0.1);
          float sizeCalculated = aSize * (135.0 / depth) * mix(0.7, 1.25, vDepthFactor) * (1.0 + uAmplitude * 0.25);
          gl_PointSize = clamp(sizeCalculated, 0.4, 15.0);

          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uAmplitude;
        varying vec3 vColor;
        varying float vDepthFactor;

        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;

          float core = smoothstep(0.18, 0.0, dist);
          float halo = smoothstep(0.5, 0.0, dist);
          float baseAlpha = core * 1.5 + halo * 0.4;

          // 3D Depth attenuation: front particles brighter/sharper, back particles dimmer/transparent
          float depthMultiplier = mix(0.35, 1.0, vDepthFactor);
          float alpha = baseAlpha * depthMultiplier;

          vec3 finalColor = vColor * (0.95 + uAmplitude * 0.35) * depthMultiplier;

          gl_FragColor = vec4(finalColor * alpha, alpha * 0.80);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particlePoints = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particlePoints);

    // -------------------------------------------------------------
    // 5. SHARP, SUBTLE SOLAR FLARE RAYS (8 Thin Rays)
    // -------------------------------------------------------------
    const spikeGroup = new THREE.Group();
    const spikeMeshes = [];

    for (let i = 0; i < spikeCount; i++) {
      const angle = (i / spikeCount) * Math.PI * 2 + (Math.random() * 0.2 - 0.1);
      const length = 1.1 + Math.random() * 0.5;

      const spikeGeo = new THREE.PlaneGeometry(0.025, length); // Very thin, sharp ray
      spikeGeo.translate(0, length / 2 + 0.35, 0);

      const spikeMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uAmplitude: { value: 0 },
          uIndex: { value: i },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uAmplitude;
          uniform float uIndex;
          varying vec2 vUv;

          void main() {
            float fadeY = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.60, 1.0, vUv.y));
            float fadeX = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.5);
            float alpha = fadeY * fadeX;

            float flicker = 0.75 + 0.3 * sin(uTime * 9.0 + uIndex * 2.3);
            vec3 colGold = vec3(1.0, 0.8, 0.1);
            vec3 colOrange = vec3(1.0, 0.4, 0.0);

            vec3 color = mix(colGold, colOrange, clamp(vUv.y, 0.0, 1.0));

            gl_FragColor = vec4(color * (1.1 + uAmplitude * 0.6) * flicker * alpha, alpha * (0.45 + uAmplitude * 0.35));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const spikeMesh = new THREE.Mesh(spikeGeo, spikeMat);
      spikeMesh.rotation.z = angle;
      spikeMesh.rotation.x = (Math.random() - 0.5) * 0.35;
      spikeGroup.add(spikeMesh);
      spikeMeshes.push({ mesh: spikeMesh });
    }
    scene.add(spikeGroup);

    // -------------------------------------------------------------
    // 6. ELEGANT, SUBTLE ORBITAL PARTICLE RINGS (3 Particle Paths)
    // -------------------------------------------------------------
    const ringGroup = new THREE.Group();
    const ringConfigs = [
      { radiusX: 1.65, radiusY: 1.00, tiltX: 0.4, tiltY: 0.2, speed: 0.22 },
      { radiusX: 1.85, radiusY: 1.10, tiltX: -0.7, tiltY: 0.7, speed: -0.18 },
      { radiusX: 1.50, radiusY: 1.25, tiltX: 0.1, tiltY: -0.5, speed: 0.28 },
    ];

    ringConfigs.forEach((cfg) => {
      const ringPositions = new Float32Array(ringParticleCount * 3);
      const ringSizes = new Float32Array(ringParticleCount);

      for (let i = 0; i < ringParticleCount; i++) {
        const theta = (i / ringParticleCount) * Math.PI * 2;
        const noise = (Math.random() - 0.5) * 0.03;

        ringPositions[i * 3 + 0] = (cfg.radiusX + noise) * Math.cos(theta);
        ringPositions[i * 3 + 1] = (cfg.radiusY + noise) * Math.sin(theta);
        ringPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.04;

        ringSizes[i] = 0.7 + Math.random() * 1.0;
      }

      const ringGeo = new THREE.BufferGeometry();
      ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPositions, 3));
      ringGeo.setAttribute('aSize', new THREE.BufferAttribute(ringSizes, 1));

      const ringMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uAmplitude: { value: 0 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uAmplitude;
          attribute float aSize;
          varying float vRingDepthFactor;

          void main() {
            vec3 pos = position;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            vRingDepthFactor = clamp((pos.z + 1.2) / 2.4, 0.0, 1.0);

            float depth = max(-mvPosition.z, 0.1);
            float sizeCalculated = aSize * (120.0 / depth) * (1.0 + uAmplitude * 0.2);
            gl_PointSize = clamp(sizeCalculated, 0.4, 10.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float uAmplitude;
          varying float vRingDepthFactor;

          void main() {
            vec2 coord = gl_PointCoord - vec2(0.5);
            float dist = length(coord);
            if (dist > 0.5) discard;

            float alpha = smoothstep(0.5, 0.0, dist);
            vec3 colGold = vec3(1.0, 0.82, 0.2);

            float depthMult = mix(0.25, 0.85, vRingDepthFactor);
            gl_FragColor = vec4(colGold * alpha * (0.9 + uAmplitude * 0.4) * depthMult, alpha * 0.45 * depthMult);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ringPoints = new THREE.Points(ringGeo, ringMat);
      ringPoints.rotation.x = cfg.tiltX;
      ringPoints.rotation.y = cfg.tiltY;
      ringPoints.userData = { speed: cfg.speed };

      ringGroup.add(ringPoints);
    });

    scene.add(ringGroup);

    // -------------------------------------------------------------
    // 7. FAINT DISTANT AMBIENT STARS
    // -------------------------------------------------------------
    const bgStarCount = 180;
    const bgStarPositions = new Float32Array(bgStarCount * 3);
    for (let i = 0; i < bgStarCount; i++) {
      bgStarPositions[i * 3 + 0] = (Math.random() - 0.5) * 16;
      bgStarPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      bgStarPositions[i * 3 + 2] = -4.0 - Math.random() * 8;
    }
    const bgStarGeo = new THREE.BufferGeometry();
    bgStarGeo.setAttribute('position', new THREE.BufferAttribute(bgStarPositions, 3));
    const bgStarMat = new THREE.PointsMaterial({
      color: 0xffb000,
      size: 0.03,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
    });
    const bgStars = new THREE.Points(bgStarGeo, bgStarMat);
    scene.add(bgStars);

    // -------------------------------------------------------------
    // 8. ANIMATION LOOP & SMOOTH DAMPED STATE ENGINE
    // -------------------------------------------------------------
    let animationFrameId = null;
    const clock = new THREE.Clock();

    let smoothedAmplitude = 0;
    let speedMultiplier = 1.0;
    let targetSpeedMultiplier = 1.0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      const currentRawState = stateRef.current;
      const currentRawAmp = amplitudeRef.current;

      smoothedAmplitude += (currentRawAmp - smoothedAmplitude) * 0.12;

      const isListening = currentRawState === VOICE_STATES.LISTENING;
      const isProcessing =
        currentRawState === VOICE_STATES.PROCESSING || currentRawState === VOICE_STATES.TRANSCRIBING;
      const isSpeaking =
        currentRawState === VOICE_STATES.SPEAKING || currentRawState === VOICE_STATES.ANSWERING;

      if (isProcessing) {
        targetSpeedMultiplier = 2.2;
      } else if (isSpeaking) {
        targetSpeedMultiplier = 1.45;
      } else if (isListening) {
        targetSpeedMultiplier = 1.15;
      } else {
        targetSpeedMultiplier = 0.75;
      }

      speedMultiplier += (targetSpeedMultiplier - speedMultiplier) * 0.04;

      coreMaterial.uniforms.uTime.value = elapsedTime;
      coreMaterial.uniforms.uAmplitude.value = smoothedAmplitude;

      particleMaterial.uniforms.uTime.value = elapsedTime;
      particleMaterial.uniforms.uAmplitude.value = smoothedAmplitude;
      particleMaterial.uniforms.uSpeedMult.value = speedMultiplier;

      spikeMeshes.forEach((spk) => {
        spk.mesh.material.uniforms.uTime.value = elapsedTime;
        spk.mesh.material.uniforms.uAmplitude.value = smoothedAmplitude;
        const scaleMult = 1.0 + smoothedAmplitude * 0.4 + (isProcessing ? 0.2 : 0);
        spk.mesh.scale.set(1.0, scaleMult, 1.0);
      });

      spikeGroup.rotation.z = elapsedTime * 0.07 * speedMultiplier;

      ringGroup.children.forEach((rg) => {
        rg.rotation.z += 0.0035 * rg.userData.speed * speedMultiplier;
        if (rg.material && rg.material.uniforms) {
          rg.material.uniforms.uTime.value = elapsedTime;
          rg.material.uniforms.uAmplitude.value = smoothedAmplitude;
        }
      });

      particlePoints.rotation.y = elapsedTime * 0.05 * speedMultiplier;
      bgStars.rotation.z = elapsedTime * 0.006;

      renderer.render(scene, camera);
    };

    animate();

    // -------------------------------------------------------------
    // 9. RESIZE HANDLER
    // -------------------------------------------------------------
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

    // -------------------------------------------------------------
    // 10. CLEANUP ON UNMOUNT
    // -------------------------------------------------------------
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      coreGeometry.dispose();
      coreMaterial.dispose();

      particleGeometry.dispose();
      particleMaterial.dispose();

      spikeMeshes.forEach((spk) => {
        spk.mesh.geometry.dispose();
        spk.mesh.material.dispose();
      });

      ringGroup.children.forEach((rg) => {
        rg.geometry.dispose();
        rg.material.dispose();
      });

      bgStarGeo.dispose();
      bgStarMat.dispose();

      renderer.dispose();

      if (container && canvas && container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return <div ref={mountRef} className="voice-energy-orb-container" aria-hidden="true" />;
}
