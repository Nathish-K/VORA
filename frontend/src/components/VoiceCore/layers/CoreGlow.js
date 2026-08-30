import * as THREE from 'three';

/**
 * CoreGlow Layer
 * Renders the central luminous core with a bright warm-white center
 * surrounded by an intense gold/orange energy aura.
 */
export class CoreGlow {
  constructor(config = {}) {
    this.config = {
      coreScale: config.coreScale || 1.0,
      coreIntensity: config.coreIntensity || 1.0,
      ...config,
    };

    this.group = new THREE.Group();
    this.init();
  }

  init() {
    // Core plane sprite geometry (scaled down to be compact & bright)
    const geometry = new THREE.PlaneGeometry(0.55, 0.55);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uVolume: { value: 0 },
        uScale: { value: this.config.coreScale },
        uIntensity: { value: this.config.coreIntensity },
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
        uniform float uVolume;
        uniform float uScale;
        uniform float uIntensity;
        varying vec2 vUv;

        void main() {
          float dist = distance(vUv, vec2(0.5));
          if (dist > 0.5) discard;

          // Radial falloff exponential profile
          float coreFactor = pow(smoothstep(0.5, 0.0, dist), 3.0);

          // Color palette: Pure White core -> Electric Cyan -> Deep Blue
          vec3 colWhite = vec3(1.0, 1.0, 1.0);
          vec3 colCyan  = vec3(0.0, 0.94, 1.0);
          vec3 colBlue  = vec3(0.0, 0.45, 1.0);
          vec3 colDark  = vec3(0.0, 0.15, 0.5);

          vec3 color = mix(colDark, colBlue, clamp((0.5 - dist) * 2.2, 0.0, 1.0));
          if (dist < 0.22) {
            color = mix(colBlue, colCyan, (0.22 - dist) / 0.22);
          }
          if (dist < 0.08) {
            color = mix(colCyan, colWhite, (0.08 - dist) / 0.08);
          }

          // Gentle breathing pulse in idle mode
          float pulse = 0.90 + 0.10 * sin(uTime * 3.0) + uVolume * 0.35;
          float alpha = coreFactor * pulse * uIntensity;

          gl_FragColor = vec4(color * alpha * 1.3, alpha * 0.95);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.group.add(this.mesh);
  }

  update(time, delta, audioData = {}, state = 'IDLE', config = {}) {
    const volume = audioData.volume || 0;
    const coreScale = config.coreScale || this.config.coreScale;
    const coreIntensity = config.coreIntensity || this.config.coreIntensity;

    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uVolume.value = volume;
    this.material.uniforms.uScale.value = coreScale;
    this.material.uniforms.uIntensity.value = coreIntensity;

    // State-based dynamic scale multiplier
    let stateScale = 1.0;
    if (state === 'LISTENING') stateScale = 1.15;
    else if (state === 'PROCESSING') stateScale = 0.95 + Math.sin(time * 8.0) * 0.05;
    else if (state === 'RESPONDING') stateScale = 1.25 + Math.sin(time * 4.0) * 0.1;

    const finalScale = coreScale * stateScale * (1.0 + volume * 0.3);
    this.mesh.scale.set(finalScale, finalScale, 1.0);
  }

  getObject() {
    return this.group;
  }

  dispose() {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
  }
}
