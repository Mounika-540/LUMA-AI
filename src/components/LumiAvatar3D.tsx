import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AvatarState, ModeId, ThemeMode } from '../types.ts';
import { MODES } from '../lib/modes.ts';

interface LumiAvatar3DProps {
  state?: AvatarState;
  mode?: ModeId;
  theme?: ThemeMode;
  size?: 'hero' | 'stage' | 'compact' | 'auth';
  particleDensity?: 'low' | 'normal' | 'high';
  reducedMotion?: boolean;
  onOrbClick?: () => void;
  className?: string;
}

const FALLBACK_IMAGE_URL = '/src/assets/images/lumi_orb_fallback_1797912941154.jpg';

const _targetColorA = new THREE.Color();
const _targetColorB = new THREE.Color();
const _targetRim = new THREE.Color();
const _vec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(220,235,255,0.85)');
    grad.addColorStop(0.55, 'rgba(139,92,246,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadowPlaneTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
    grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.14)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SIZE_CLASSES: Record<NonNullable<LumiAvatar3DProps['size']>, string> = {
  hero: 'w-full h-[360px] sm:h-[420px] lg:h-[500px]',
  auth: 'w-full h-[320px] lg:h-[480px]',
  stage: 'w-full h-[210px] sm:h-[240px]',
  compact: 'w-full h-[140px] sm:h-[160px]',
};

export function LumiAvatar3D({
  state = 'idle',
  mode = 'general',
  theme = 'dark',
  size = 'stage',
  particleDensity = 'normal',
  reducedMotion = false,
  onOrbClick,
  className = '',
}: LumiAvatar3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<AvatarState>(state);
  const modeRef = useRef<ModeId>(mode);
  const themeRef = useRef<ThemeMode>(theme);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const pulseBoostRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [fallbackActive, setFallbackActive] = useState(false);

  stateRef.current = state;
  modeRef.current = mode;
  themeRef.current = theme;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    if (state === 'reacting') {
      pulseBoostRef.current = 1.0;
    }
  }, [state]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const systemReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (systemReduced && reducedMotionRef.current) {
      setFallbackActive(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(container.clientWidth, 160);
    const height = Math.max(container.clientHeight, 140);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    const onContextRestored = () => {
      setFallbackActive(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 5.2);

    // 3-Point + Hemisphere Studio Rig
    const hemiLight = new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0e7ff, 1.8);
    keyLight.position.set(4.5, 5.2, 5.0);
    scene.add(keyLight);

    const purpleLight = new THREE.PointLight(0x8b5cf6, 12, 18, 1.6);
    purpleLight.position.set(-3.2, 2.0, 2.6);
    scene.add(purpleLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 12, 18, 1.6);
    cyanLight.position.set(3.2, -1.6, 2.8);
    scene.add(cyanLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(0, 3.0, -4.5);
    scene.add(rimLight);

    // Composite Multi-Part LUMI Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Inner Faceted Radiant Nucleus
    const nucleusGeo = new THREE.IcosahedronGeometry(0.46, 1);
    const nucleusMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
      roughness: 0.15,
      metalness: 0.2,
    });
    const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat);
    rootGroup.add(nucleusMesh);

    // 2. Sculptural Liquid-Crystal Morphing Core (with onBeforeCompile organic vertex wave)
    const coreUniforms = {
      uTime: { value: 0 },
      uAmp: { value: 0.06 },
      uSpeed: { value: 1.0 },
    };
    const coreGeo = new THREE.IcosahedronGeometry(0.92, isSoftwareGl ? 3 : 5);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.9,
      roughness: 0.16,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.85,
      iridescenceIOR: 1.35,
      transparent: true,
      opacity: 0.86,
    });
    coreMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = coreUniforms.uTime;
      shader.uniforms.uAmp = coreUniforms.uAmp;
      shader.uniforms.uSpeed = coreUniforms.uSpeed;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uTime;
          uniform float uAmp;
          uniform float uSpeed;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float t = uTime * uSpeed;
          float wave = sin(transformed.x * 3.8 + t * 1.6)
                     * cos(transformed.y * 3.4 - t * 1.2)
                     + 0.5 * sin(transformed.z * 4.5 + t * 2.1);
          transformed += normal * wave * uAmp;
          `
        );
    };
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 2;
    rootGroup.add(coreMesh);

    // 3. Outer Delicate Glass Envelope
    const shellGeo = new THREE.SphereGeometry(1.14, 48, 48);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      envMapIntensity: 1.4,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 4;
    rootGroup.add(shellMesh);

    // 4. Precision Brushed-Titanium Gyroscopic Orbital Rings
    const outerRingGeo = new THREE.TorusGeometry(1.52, 0.028, 20, 96);
    const outerRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.92,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.28,
      clearcoat: 0.6,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(Math.PI * 0.36, 0.25, 0);
    rootGroup.add(outerRing);

    const midRingGeo = new THREE.TorusGeometry(1.36, 0.022, 18, 84);
    const midRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5b4fc,
      roughness: 0.28,
      metalness: 0.88,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.45,
    });
    const midRing = new THREE.Mesh(midRingGeo, midRingMat);
    midRing.rotation.set(-Math.PI * 0.28, -0.45, 0.3);
    rootGroup.add(midRing);

    const innerRingGeo = new THREE.TorusGeometry(1.24, 0.014, 16, 72);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.1,
      roughness: 0.18,
      metalness: 0.75,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.set(Math.PI * 0.5, 0.2, 0.2);
    rootGroup.add(innerRing);

    // 5. Equatorial Articulated Collar Arcs (6 distinct sculptural segments)
    const arcGroup = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(1.66, 0.018, 12, 24, Math.PI * 0.18);
    const arcMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.85,
    });
    for (let i = 0; i < 6; i++) {
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.rotation.z = (i * Math.PI * 2) / 6;
      arcGroup.add(arc);
    }
    arcGroup.rotation.x = Math.PI * 0.44;
    rootGroup.add(arcGroup);

    // 6. Crystalline Satellite Nodes (4 orbiting octahedra)
    const satGroup = new THREE.Group();
    const satGeo = new THREE.OctahedronGeometry(0.085, 0);
    const satMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.25,
      roughness: 0.12,
      metalness: 0.65,
      clearcoat: 1.0,
    });
    const satellites: Array<{ mesh: THREE.Mesh; radius: number; speed: number; phase: number; tilt: number }> = [];
    for (let i = 0; i < 4; i++) {
      const sat = new THREE.Mesh(satGeo, satMat);
      satGroup.add(sat);
      satellites.push({
        mesh: sat,
        radius: 1.62 + (i % 2) * 0.26,
        speed: 0.6 + i * 0.16,
        phase: (i * Math.PI) / 2,
        tilt: (i % 2 === 0 ? 1 : -1) * (0.35 + i * 0.12),
      });
    }
    rootGroup.add(satGroup);

    // 7. Neural Constellation Particles
    const particleCount = particleDensity === 'low' ? 60 : particleDensity === 'high' ? 180 : 115;
    const positions = new Float32Array(particleCount * 3);
    const baseRadii = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const thetas = new Float32Array(particleCount);
    const phis = new Float32Array(particleCount);
    const pColors = new Float32Array(particleCount * 3);
    const palette = [new THREE.Color(0x8b5cf6), new THREE.Color(0x3b82f6), new THREE.Color(0x06b6d4)];

    for (let i = 0; i < particleCount; i++) {
      const r = 1.55 + Math.random() * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      baseRadii[i] = r;
      thetas[i] = theta;
      phis[i] = phi;
      phases[i] = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const glowTex = createGlowTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.14,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 8. Soft Radial Contact Glow Ground Plane
    const shadowTex = createShadowPlaneTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(4.2, 4.2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.78;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1.2, 1.2);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1.2, 1.2);
    };
    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 160);
        const h = Math.max(Math.floor(entry.contentRect.height), 140);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    let elapsed = 0;
    let spinAccum = 0;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.06);
      const motionMul = reducedMotionRef.current ? 0.25 : 1.0;
      elapsed += delta * motionMul;

      const curState = stateRef.current;
      const modeInfo = MODES[modeRef.current] || MODES.general;
      const isDark = themeRef.current === 'dark';

      _targetColorA.set(modeInfo.secondaryHex);
      _targetColorB.set(modeInfo.accentHex);
      _targetRim.set(modeInfo.rimHex);

      // Decay click/reaction pulse
      pulseBoostRef.current = THREE.MathUtils.damp(pulseBoostRef.current, 0, 3.2, delta);
      const boost = pulseBoostRef.current;

      // State-driven energy choreography
      let targetSpeed = 0.85;
      let targetAmp = 0.055;
      let targetRingMul = 1.0;
      let targetScale = 1.0;
      let targetNucleusGlow = 1.85;
      let particleSpread = 1.0;

      if (curState === 'listening') {
        targetSpeed = 2.0;
        targetAmp = 0.115;
        targetRingMul = 1.8;
        targetScale = 1.07 + Math.sin(elapsed * 9) * 0.025;
        targetNucleusGlow = 2.9;
        particleSpread = 0.9;
        _targetColorB.set('#06b6d4');
      } else if (curState === 'thinking') {
        targetSpeed = 3.2;
        targetAmp = 0.13;
        targetRingMul = 3.2;
        targetScale = 0.97 + Math.sin(elapsed * 6.5) * 0.035;
        targetNucleusGlow = 3.1;
        particleSpread = 1.18;
      } else if (curState === 'speaking') {
        const cadence =
          Math.sin(elapsed * 12) * 0.5 + Math.sin(elapsed * 19.3) * 0.3 + Math.cos(elapsed * 7.4) * 0.2;
        targetSpeed = 2.4;
        targetAmp = 0.095 + Math.abs(cadence) * 0.065;
        targetRingMul = 2.1;
        targetScale = 1.04 + Math.max(0, cadence) * 0.045;
        targetNucleusGlow = 2.6 + Math.abs(cadence) * 1.1;
        particleSpread = 1.06 + Math.abs(cadence) * 0.08;
      } else if (curState === 'reacting') {
        targetSpeed = 2.6;
        targetAmp = 0.14;
        targetRingMul = 2.8;
        targetScale = 1.12;
        targetNucleusGlow = 3.4;
        particleSpread = 1.24;
      }

      coreUniforms.uTime.value = elapsed;
      coreUniforms.uSpeed.value = THREE.MathUtils.damp(coreUniforms.uSpeed.value, targetSpeed + boost * 1.5, 4.5, delta);
      coreUniforms.uAmp.value = THREE.MathUtils.damp(coreUniforms.uAmp.value, targetAmp + boost * 0.08, 5.0, delta);

      coreMat.color.lerp(_targetColorA, Math.min(1, delta * 3));
      coreMat.emissive.lerp(_targetColorB, Math.min(1, delta * 3));
      nucleusMat.emissive.lerp(_targetRim, Math.min(1, delta * 4));
      nucleusMat.emissiveIntensity = THREE.MathUtils.damp(
        nucleusMat.emissiveIntensity,
        targetNucleusGlow + boost * 1.5,
        6,
        delta
      );

      innerRingMat.emissive.lerp(_targetColorB, Math.min(1, delta * 3));
      midRingMat.emissive.lerp(_targetColorA, Math.min(1, delta * 3));
      purpleLight.color.lerp(_targetColorA, Math.min(1, delta * 2.5));
      cyanLight.color.lerp(_targetColorB, Math.min(1, delta * 2.5));

      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isDark ? 0.85 : 1.35, 3, delta);
      shadowPlaneMat.opacity = THREE.MathUtils.damp(shadowPlaneMat.opacity, isDark ? 0.72 : 0.45, 3, delta);
      particleMat.blending = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
      particleMat.opacity = isDark ? 0.85 : 0.6;

      // Floating & parallax
      const floatY = Math.sin(elapsed * 1.25) * 0.14;
      rootGroup.position.y = THREE.MathUtils.damp(rootGroup.position.y, floatY, 4, delta);

      const targetRotY = pointerRef.current.x * 0.34;
      const targetRotX = -pointerRef.current.y * 0.24;
      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, targetRotY, 3.6, delta);
      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX, 3.6, delta);

      const s = THREE.MathUtils.damp(rootGroup.scale.x, targetScale + boost * 0.1, 6, delta);
      rootGroup.scale.setScalar(s);

      // Ring & nucleus rotation
      spinAccum += delta * targetRingMul * motionMul;
      nucleusMesh.rotation.y += delta * 0.55 * targetRingMul * motionMul;
      nucleusMesh.rotation.x += delta * 0.28 * targetRingMul * motionMul;

      outerRing.rotation.z = spinAccum * 0.42;
      outerRing.rotation.x = Math.PI * 0.36 + Math.sin(elapsed * 0.6) * 0.12;
      midRing.rotation.z = -spinAccum * 0.64;
      midRing.rotation.y = -0.45 + Math.cos(elapsed * 0.5) * 0.16;
      innerRing.rotation.z = spinAccum * 1.05;
      arcGroup.rotation.z = -spinAccum * 0.24;
      arcGroup.scale.setScalar(1 + boost * 0.08 + (curState === 'thinking' ? 0.05 : 0));

      // Orbit satellites
      for (const sat of satellites) {
        const angle = elapsed * sat.speed * (curState === 'thinking' ? 1.85 : 1) + sat.phase;
        _vec3.set(
          Math.cos(angle) * sat.radius,
          Math.sin(angle * 1.3) * 0.42 * sat.tilt,
          Math.sin(angle) * sat.radius
        );
        sat.mesh.position.copy(_vec3);
        sat.mesh.rotation.y += delta * 1.6;
        sat.mesh.rotation.x += delta * 1.1;
      }

      // Gently animate constellation particles
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const ang = thetas[i] + elapsed * 0.12 * (i % 2 === 0 ? 1 : -1) * (curState === 'thinking' ? 1.9 : 1);
        const r = baseRadii[i] * particleSpread + Math.sin(elapsed * 1.4 + phases[i]) * 0.09;
        const sinPhi = Math.sin(phis[i]);
        posAttr.setXYZ(i, r * sinPhi * Math.cos(ang), r * Math.cos(phis[i]), r * sinPhi * Math.sin(ang));
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
      glowTex.dispose();
      shadowTex.dispose();
      envTarget.texture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [particleDensity]);

  const handleClick = () => {
    pulseBoostRef.current = 1.0;
    onOrbClick?.();
  };

  return (
    <div
      className={`relative select-none ${SIZE_CLASSES[size]} ${className}`}
      role={onOrbClick ? 'button' : 'img'}
      tabIndex={onOrbClick ? 0 : undefined}
      aria-label={`LUMI interactive 3D companion, currently ${state}`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (onOrbClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Subtle radial atmosphere backdrop behind the WebGL orb (no backdrop-filter over canvas) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-60 dark:opacity-75 transition-opacity duration-500"
        style={{
          background:
            mode === 'learning'
              ? 'radial-gradient(circle at 50% 48%, rgba(6,182,212,0.22), rgba(59,130,246,0.08) 45%, transparent 72%)'
              : mode === 'creative'
                ? 'radial-gradient(circle at 50% 48%, rgba(139,92,246,0.26), rgba(99,102,241,0.09) 45%, transparent 72%)'
                : mode === 'focus'
                  ? 'radial-gradient(circle at 50% 48%, rgba(20,184,166,0.22), rgba(14,165,233,0.08) 45%, transparent 72%)'
                  : 'radial-gradient(circle at 50% 48%, rgba(99,102,241,0.24), rgba(6,182,212,0.09) 45%, transparent 72%)',
        }}
      />

      {fallbackActive ? (
        <div className="flex h-full w-full items-center justify-center">
          <img
            src={FALLBACK_IMAGE_URL}
            alt="LUMI luminous glass sphere companion with titanium orbital rings"
            referrerPolicy="no-referrer"
            className="h-4/5 w-auto rounded-full object-contain shadow-2xl shadow-violet-500/20"
          />
        </div>
      ) : (
        <div ref={mountRef} className="relative h-full w-full cursor-pointer" />
      )}
    </div>
  );
}
