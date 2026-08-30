import * as THREE from 'three';

/**
 * OuterParticles Layer
 * Renders a secondary group of sparse particles drifting outside the main energy field,
 * creating dynamic background atmosphere and energy fragment sparks.
 */
export class OuterParticles {
  constructor(config = {}) {
    this.count = config.outerParticleCount || 400;
    this.group = new THREE.Group();
    this.init();
  }

  init() {
    const count = this.count;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const randoms = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 2.2 + Math.random() * 1.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3 + 0] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = 0.5 + Math.random() * 0.7;
      randoms[i] = Math.random();
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uVolume: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uVolume;

        attribute float aSize;
        attribute float aRandom;

        varying float vAlpha;

        void main() {
          vec3 pos = position;

          // Slow outward drift & rotation
          float speed = 0.04 + aRandom * 0.08;
          float angle = uTime * speed;
          float cosA = cos(angle);
          float sinA = sin(angle);

          vec3 rotPos = vec3(
            pos.x * cosA - pos.z * sinA,
            pos.y + sin(uTime * 0.8 + aRandom * 6.28) * 0.08,
            pos.x * sinA + pos.z * cosA
          );

          // Audio pulse expansion
          rotPos *= 1.0 + uVolume * 0.25;

          vec4 mvPosition = modelViewMatrix * vec4(rotPos, 1.0);
          float depth = max(-mvPosition.z, 0.1);

          vAlpha = (0.2 + 0.3 * sin(uTime * 2.0 + aRandom * 6.28)) * (1.0 + uVolume * 0.5);

          gl_PointSize = clamp(aSize * (100.0 / depth), 0.4, 6.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;

        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;

          float alpha = smoothstep(0.5, 0.0, dist) * vAlpha;
          vec3 colCyan = vec3(0.0, 0.94, 1.0);

          gl_FragColor = vec4(colCyan * alpha, alpha * 0.7);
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

    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uVolume.value = volume;

    this.points.rotation.y = time * 0.03;
  }

  getObject() {
    return this.group;
  }

  dispose() {
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
  }
}
