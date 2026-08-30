import * as THREE from 'three';

/**
 * RadialEnergy Layer
 * Renders irregular thin solar flare rays extending outward from the core
 * with glowing node tips, matching the reference image's energy bursts.
 */
export class RadialEnergy {
  constructor(config = {}) {
    this.rayCount = config.rayCount || 20;
    this.group = new THREE.Group();
    this.init();
  }

  init() {
    const count = this.rayCount;
    this.rays = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      const length = 1.1 + Math.random() * 0.85;

      // 1. Ray geometry (thin quad / plane strip oriented radially)
      const rayGeo = new THREE.PlaneGeometry(0.022, length);
      rayGeo.translate(0, length / 2 + 0.25, 0);

      const rayMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uTreble: { value: 0 },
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
          uniform float uTreble;
          uniform float uIndex;
          varying vec2 vUv;

          void main() {
            float fadeY = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.70, 1.0, vUv.y));
            float fadeX = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.5);
            float alpha = fadeY * fadeX;

            float flicker = 0.70 + 0.30 * sin(uTime * 8.0 + uIndex * 2.7);
            vec3 colCyan = vec3(0.0, 0.94, 1.0);
            vec3 colBlue = vec3(0.0, 0.45, 1.0);

            vec3 color = mix(colCyan, colBlue, vUv.y);

            gl_FragColor = vec4(color * (1.1 + uTreble * 0.7) * flicker * alpha, alpha * (0.45 + uTreble * 0.4));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const rayMesh = new THREE.Mesh(rayGeo, rayMat);
      rayMesh.rotation.z = angle;
      rayMesh.rotation.x = (Math.random() - 0.5) * 0.35;
      rayMesh.rotation.y = (Math.random() - 0.5) * 0.35;

      this.group.add(rayMesh);

      // 2. Tip node particle at ray extremity
      const tipGeo = new THREE.BufferGeometry();
      const tipPos = new Float32Array([
        Math.cos(angle + Math.PI / 2) * (length + 0.25),
        Math.sin(angle + Math.PI / 2) * (length + 0.25),
        0,
      ]);
      tipGeo.setAttribute('position', new THREE.BufferAttribute(tipPos, 3));

      const tipMat = new THREE.PointsMaterial({
        color: 0x00f0ff,
        size: 0.05,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
      });
      const tipPoints = new THREE.Points(tipGeo, tipMat);
      this.group.add(tipPoints);

      this.rays.push({
        mesh: rayMesh,
        rayMat,
        tipPoints,
        baseLength: length,
        index: i,
      });
    }
  }

  update(time, delta, audioData = {}, state = 'IDLE', config = {}) {
    const treble = audioData.treble || 0;

    let stateScale = 1.0;
    if (state === 'LISTENING') stateScale = 1.2;
    else if (state === 'PROCESSING') stateScale = 1.4;
    else if (state === 'RESPONDING') stateScale = 1.3;

    // Slow global rotation of radial energy flare group
    this.group.rotation.z = time * 0.05;

    this.rays.forEach((r) => {
      r.rayMat.uniforms.uTime.value = time;
      r.rayMat.uniforms.uTreble.value = treble;

      // Pulse length dynamic scaling based on treble audio & state
      const dynamicScaleY = stateScale * (1.0 + treble * 0.45 + Math.sin(time * 6.0 + r.index) * 0.05);
      r.mesh.scale.set(1.0, dynamicScaleY, 1.0);
    });
  }

  getObject() {
    return this.group;
  }

  dispose() {
    this.rays.forEach((r) => {
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
      r.tipPoints.geometry.dispose();
      r.tipPoints.material.dispose();
    });
  }
}
