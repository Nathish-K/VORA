import * as THREE from 'three';

/**
 * ParticleField Layer
 * Renders 5,000 crisp point-like 3D particles with radial density falloff
 * and depth attenuation matching the golden/orange energy core reference.
 */
export class ParticleField {
  constructor(config = {}) {
    this.particleCount = config.particleCount || 10000;
    this.group = new THREE.Group();
    this.init();
  }

  init() {
    const count = this.particleCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const randoms = new Float32Array(count);

    const colWhite = new THREE.Color('#FFFFFF');
    const colCyanBright = new THREE.Color('#00F0FF');
    const colCyanMid = new THREE.Color('#00A3FF');
    const colBlueDeep = new THREE.Color('#0055FF');
    const colBlueDark = new THREE.Color('#001555');

    for (let i = 0; i < count; i++) {
      // Radial distribution: dense inner core, medium shell, outer halo
      const rPower = Math.pow(Math.random(), 1.8);
      const radius = 0.30 + rPower * 1.85;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3 + 0] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const randSize = Math.random();
      if (randSize < 0.80) {
        sizes[i] = 0.6 + Math.random() * 0.6; // Tiny crisp dots
      } else if (randSize < 0.95) {
        sizes[i] = 1.2 + Math.random() * 0.6; // Medium dots
      } else {
        sizes[i] = 1.9 + Math.random() * 0.8; // Bright dots
      }

      randoms[i] = Math.random();

      // Color mapping: inner white/cyan bright -> mid cyan -> outer deep blue
      const normRadius = (radius - 0.30) / 1.85;
      const pColor = new THREE.Color();

      if (normRadius < 0.15) {
        pColor.copy(Math.random() < 0.08 ? colWhite : colCyanBright);
      } else if (normRadius < 0.55) {
        pColor.lerpColors(colCyanBright, colCyanMid, Math.random());
      } else if (normRadius < 0.85) {
        pColor.lerpColors(colCyanMid, colBlueDeep, Math.random());
      } else {
        pColor.lerpColors(colBlueDeep, colBlueDark, Math.random());
      }

      colors[i * 3 + 0] = pColor.r;
      colors[i * 3 + 1] = pColor.g;
      colors[i * 3 + 2] = pColor.b;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uVolume: { value: 0 },
        uMid: { value: 0 },
        uSizeMult: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uVolume;
        uniform float uMid;
        uniform float uSizeMult;

        attribute float aSize;
        attribute vec3 aColor;
        attribute float aRandom;

        varying vec3 vColor;
        varying float vDepthFactor;

        void main() {
          vColor = aColor;
          vec3 pos = position;

          // Organic 3D circulation around Y-axis with sinusoidal turbulence
          float speed = 0.08 + aRandom * 0.22;
          float angle = uTime * speed;
          float cosA = cos(angle);
          float sinA = sin(angle);

          vec3 rotPos = vec3(
            pos.x * cosA - pos.z * sinA,
            pos.y + sin(uTime * 1.5 + aRandom * 6.28) * (0.02 + uMid * 0.08),
            pos.x * sinA + pos.z * cosA
          );

          // Audio-reactive expansion
          float expand = 1.0 + uVolume * (0.15 + aRandom * 0.20);
          rotPos *= expand;

          vec4 mvPosition = modelViewMatrix * vec4(rotPos, 1.0);
          vDepthFactor = clamp((rotPos.z + 1.8) / 3.6, 0.0, 1.0);

          // Depth-based size attenuation (front particles crisp & larger, back smaller)
          float depth = max(-mvPosition.z, 0.1);
          float sizeCalculated = aSize * (140.0 / depth) * uSizeMult * mix(0.65, 1.25, vDepthFactor) * (1.0 + uVolume * 0.25);
          gl_PointSize = clamp(sizeCalculated, 0.5, 14.0);

          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uVolume;
        varying vec3 vColor;
        varying float vDepthFactor;

        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;

          // Crisp center dot with subtle glow halo
          float core = smoothstep(0.18, 0.0, dist);
          float halo = smoothstep(0.5, 0.0, dist);
          float baseAlpha = core * 1.4 + halo * 0.35;

          // 3D Depth attenuation alpha
          float depthMult = mix(0.3, 1.0, vDepthFactor);
          float alpha = baseAlpha * depthMult;

          vec3 finalColor = vColor * (0.95 + uVolume * 0.35) * depthMult;

          gl_FragColor = vec4(finalColor * alpha, alpha * 0.85);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.group.add(this.points);
  }

  update(time, delta, audioData = {}, state = 'IDLE', config = {}) {
    const volume = audioData.volume || 0;
    const mid = audioData.mid || 0;

    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uVolume.value = volume;
    this.material.uniforms.uMid.value = mid;
    this.material.uniforms.uSizeMult.value = config.particleSize || 1.0;

    // Slow global rotation around Y axis
    let speedMult = 1.0;
    if (state === 'LISTENING') speedMult = 1.4;
    else if (state === 'PROCESSING') speedMult = 2.0;
    else if (state === 'RESPONDING') speedMult = 1.6;

    this.points.rotation.y = time * 0.06 * speedMult;
  }

  getObject() {
    return this.group;
  }

  dispose() {
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
  }
}
