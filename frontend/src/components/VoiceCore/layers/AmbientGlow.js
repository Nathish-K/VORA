import * as THREE from 'three';

/**
 * AmbientGlow Layer
 * Renders a subtle atmospheric backdrop glow plane behind the energy core system
 * without obscuring individual particle and orbital line sharpness.
 */
export class AmbientGlow {
  constructor(config = {}) {
    this.group = new THREE.Group();
    this.init();
  }

  init() {
    const geometry = new THREE.PlaneGeometry(5.2, 5.2);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uVolume: { value: 0 },
        uGlowIntensity: { value: 0.35 },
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
        uniform float uGlowIntensity;
        varying vec2 vUv;

        void main() {
          float dist = distance(vUv, vec2(0.5));
          if (dist > 0.5) discard;

          // Soft smooth gradient falloff
          float glowFactor = pow(smoothstep(0.5, 0.0, dist), 2.2);

          vec3 colCyan = vec3(0.0, 0.94, 1.0);
          vec3 colNavy = vec3(0.0, 0.15, 0.45);

          float pulse = 0.85 + 0.15 * sin(uTime * 1.8) + uVolume * 0.25;
          vec3 color = mix(colNavy, colCyan, glowFactor);

          float alpha = glowFactor * 0.20 * pulse * uGlowIntensity;
          gl_FragColor = vec4(color * alpha, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    // Position slightly behind the origin (z = -0.5)
    this.mesh.position.z = -0.5;
    this.group.add(this.mesh);
  }

  update(time, delta, audioData = {}, state = 'IDLE', config = {}) {
    const volume = audioData.volume || 0;
    const glowIntensity = config.glowIntensity || 0.35;

    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uVolume.value = volume;
    this.material.uniforms.uGlowIntensity.value = glowIntensity;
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
