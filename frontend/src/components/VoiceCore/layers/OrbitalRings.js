import * as THREE from 'three';

/**
 * OrbitalRings Layer
 * Renders 6 thin 3D orbital curves tilted in space with glowing orange/gold nodes
 * matching the atomic-like energy orbital loops in the visual reference image.
 */
export class OrbitalRings {
  constructor(config = {}) {
    this.ringCount = config.ringCount || 6;
    this.group = new THREE.Group();
    this.rings = [];
    this.init();
  }

  init() {
    // 6 distinct 3D orbital plane tilt configurations (matching reference image)
    const ringConfigs = [
      { radiusX: 1.60, radiusY: 1.05, rotX: 0.55, rotY: 0.25, rotZ: 0.15, speed: 0.25, points: 160 },
      { radiusX: 1.75, radiusY: 1.15, rotX: -0.75, rotY: 0.65, rotZ: -0.30, speed: -0.20, points: 160 },
      { radiusX: 1.45, radiusY: 1.30, rotX: 0.20, rotY: -0.85, rotZ: 0.45, speed: 0.30, points: 160 },
      { radiusX: 1.85, radiusY: 0.95, rotX: 0.90, rotY: 0.10, rotZ: -0.60, speed: -0.22, points: 160 },
      { radiusX: 1.55, radiusY: 1.40, rotX: -0.35, rotY: -0.45, rotZ: 0.80, speed: 0.18, points: 160 },
      { radiusX: 1.95, radiusY: 1.20, rotX: 0.40, rotY: 0.95, rotZ: -0.10, speed: -0.28, points: 160 },
    ];

    const colGold = new THREE.Color('#FFD700');
    const colOrange = new THREE.Color('#FF7700');

    ringConfigs.slice(0, this.ringCount).forEach((cfg, index) => {
      const ringSubGroup = new THREE.Group();

      // 1. Continuous smooth glowing line curve
      const linePoints = [];
      const segmentCount = cfg.points;
      for (let i = 0; i <= segmentCount; i++) {
        const theta = (i / segmentCount) * Math.PI * 2;
        const x = cfg.radiusX * Math.cos(theta);
        const y = cfg.radiusY * Math.sin(theta);
        linePoints.push(new THREE.Vector3(x, y, 0));
      }

      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);

      const lineMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBass: { value: 0 },
          uIndex: { value: index },
        },
        vertexShader: `
          varying vec2 vUv;
          varying float vDepthFactor;
          void main() {
            vUv = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vDepthFactor = clamp((position.z + 1.5) / 3.0, 0.0, 1.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBass;
          uniform float uIndex;
          varying float vDepthFactor;

          void main() {
            vec3 colCyan = vec3(0.0, 0.94, 1.0);
            vec3 colBlue = vec3(0.0, 0.45, 1.0);

            float depthMult = mix(0.35, 1.0, vDepthFactor);
            float pulse = 0.70 + 0.30 * sin(uTime * 2.5 + uIndex * 1.2) + uBass * 0.4;
            vec3 color = mix(colBlue, colCyan, 0.6 + 0.4 * sin(uTime + uIndex));

            float alpha = 0.50 * depthMult * pulse;
            gl_FragColor = vec4(color * alpha * 1.4, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const lineMesh = new THREE.LineLoop(lineGeo, lineMat);
      ringSubGroup.add(lineMesh);

      // 2. Glowing bead particles along the orbital curve
      const particlePositions = new Float32Array(segmentCount * 3);
      const particleSizes = new Float32Array(segmentCount);

      for (let i = 0; i < segmentCount; i++) {
        const theta = (i / segmentCount) * Math.PI * 2;
        particlePositions[i * 3 + 0] = cfg.radiusX * Math.cos(theta);
        particlePositions[i * 3 + 1] = cfg.radiusY * Math.sin(theta);
        particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

        // Occasional bright node/bead
        particleSizes[i] = Math.random() < 0.12 ? 1.8 + Math.random() * 1.2 : 0.6 + Math.random() * 0.5;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
      pGeo.setAttribute('aSize', new THREE.BufferAttribute(particleSizes, 1));

      const pMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBass: { value: 0 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uBass;
          attribute float aSize;
          varying float vDepth;

          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float depth = max(-mvPosition.z, 0.1);
            vDepth = clamp((position.z + 1.5) / 3.0, 0.0, 1.0);

            float sizeCalc = aSize * (125.0 / depth) * (1.0 + uBass * 0.3);
            gl_PointSize = clamp(sizeCalc, 0.5, 12.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float uBass;
          varying float vDepth;

          void main() {
            vec2 coord = gl_PointCoord - vec2(0.5);
            float dist = length(coord);
            if (dist > 0.5) discard;

            float alpha = smoothstep(0.5, 0.0, dist);
            vec3 colCyan = vec3(0.0, 0.94, 1.0);
            float depthMult = mix(0.3, 1.0, vDepth);

            gl_FragColor = vec4(colCyan * alpha * (0.85 + uBass * 0.5) * depthMult, alpha * 0.6 * depthMult);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const pMesh = new THREE.Points(pGeo, pMat);
      ringSubGroup.add(pMesh);

      // Apply initial 3D rotation angles
      ringSubGroup.rotation.x = cfg.rotX;
      ringSubGroup.rotation.y = cfg.rotY;
      ringSubGroup.rotation.z = cfg.rotZ;

      this.group.add(ringSubGroup);

      this.rings.push({
        subGroup: ringSubGroup,
        speed: cfg.speed,
        lineMat,
        pMat,
      });
    });
  }

  update(time, delta, audioData = {}, state = 'IDLE', config = {}) {
    const bass = audioData.bass || 0;
    const orbitalSpeedMult = config.orbitalSpeed || 1.0;

    let stateSpeedMult = 1.0;
    if (state === 'LISTENING') stateSpeedMult = 1.35;
    else if (state === 'PROCESSING') stateSpeedMult = 1.8;
    else if (state === 'RESPONDING') stateSpeedMult = 1.5;

    this.rings.forEach((r) => {
      // Rotation around Z axis of each ring sub-group
      const effectiveSpeed = r.speed * (1.0 + bass * 0.8) * orbitalSpeedMult * stateSpeedMult;
      r.subGroup.rotation.z += delta * effectiveSpeed;

      r.lineMat.uniforms.uTime.value = time;
      r.lineMat.uniforms.uBass.value = bass;

      r.pMat.uniforms.uTime.value = time;
      r.pMat.uniforms.uBass.value = bass;
    });
  }

  getObject() {
    return this.group;
  }

  dispose() {
    this.rings.forEach((r) => {
      r.subGroup.children.forEach((child) => {
        child.geometry.dispose();
        child.material.dispose();
      });
    });
  }
}
