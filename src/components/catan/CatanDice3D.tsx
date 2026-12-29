import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CatanRollResult } from '../../../shared/catanTypes';

interface CatanDice3DProps {
  lastRoll: CatanRollResult | null;
  className?: string;
}

/* Standard BoxGeometry material order: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z, 5:-Z
   Map faces so opposite sides always sum to 7:
   +Y = 1, -Y = 6, +X = 3, -X = 4, +Z = 2, -Z = 5 */
const FACE_VALUES = [3, 4, 1, 6, 2, 5];

function getFaceIndexForValue(val: number): number {
  const clamped = Math.max(1, Math.min(6, Math.round(val)));
  const idx = FACE_VALUES.indexOf(clamped);
  return idx >= 0 ? idx : 2;
}

function getTargetQuaternionForFaceIndex(faceIndex: number): THREE.Quaternion {
  const q = new THREE.Quaternion();
  switch (faceIndex) {
    case 0: // +X -> +Y
      q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      break;
    case 1: // -X -> +Y
      q.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
      break;
    case 2: // +Y -> +Y
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      break;
    case 3: // -Y -> +Y
      q.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
      break;
    case 4: // +Z -> +Y
      q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      break;
    case 5: // -Z -> +Y
      q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      break;
  }
  return q;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.27, 0.24],
    [0.73, 0.24],
    [0.27, 0.5],
    [0.73, 0.5],
    [0.27, 0.76],
    [0.73, 0.76],
  ],
};

function drawCatanDieTexture(
  value: number,
  variant: 'ivory' | 'crimson',
  size = 256,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isIvory = variant === 'ivory';
  // Rich wood/resin base gradient
  const grad = ctx.createRadialGradient(
    size * 0.32,
    size * 0.28,
    size * 0.08,
    size * 0.5,
    size * 0.5,
    size * 0.75,
  );
  if (isIvory) {
    grad.addColorStop(0, '#fffdf5');
    grad.addColorStop(0.65, '#f2e4c7');
    grad.addColorStop(1, '#d9c298');
  } else {
    grad.addColorStop(0, '#e35d42');
    grad.addColorStop(0.55, '#b63120');
    grad.addColorStop(1, '#7a190e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle carved inner border bevel
  const pad = size * 0.07;
  const rad = size * 0.14;
  ctx.strokeStyle = isIvory ? 'rgba(138, 102, 52, 0.42)' : 'rgba(255, 224, 150, 0.45)';
  ctx.lineWidth = size * 0.032;
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, rad);
  ctx.stroke();

  // Pips
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const pipR = value === 1 ? size * 0.11 : size * 0.086;
  for (const [px, py] of pips) {
    const cx = px * size;
    const cy = py * size;
    // Slight recessed shadow
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.012, pipR * 1.04, 0, Math.PI * 2);
    ctx.fillStyle = isIvory ? 'rgba(255,255,255,0.65)' : 'rgba(40,0,0,0.45)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, pipR, 0, Math.PI * 2);
    if (isIvory) {
      ctx.fillStyle = value === 1 ? '#b63120' : '#2a1d13';
    } else {
      ctx.fillStyle = '#fdf4d9';
    }
    ctx.fill();
  }

  return canvas;
}

function detectSoftwareWebGL(): boolean {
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

const PipDie2D: React.FC<{
  value: number;
  variant: 'ivory' | 'crimson';
  rolling: boolean;
}> = ({ value, variant, rolling }) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const isIvory = variant === 'ivory';
  return (
    <div
      className={`relative h-12 w-12 rounded-xl border-2 shadow-lg transition-transform duration-300 ${
        isIvory
          ? 'border-[#b99862] bg-gradient-to-br from-[#fffdf4] to-[#e4d0a6]'
          : 'border-[#e8b861]/70 bg-gradient-to-br from-[#d95138] to-[#871f13]'
      } ${rolling ? 'animate-spin' : ''}`}
      style={rolling ? { animationDuration: '0.45s' } : undefined}
    >
      {pips.map(([x, y], idx) => (
        <span
          key={idx}
          style={{
            left: `${x * 100}%`,
            top: `${y * 100}%`,
            backgroundColor: isIvory ? (value === 1 ? '#b63120' : '#2a1d13') : '#fdf4d9',
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
            value === 1 ? 'h-2.5 w-2.5' : 'h-2 w-2'
          }`}
        />
      ))}
    </div>
  );
};

export const CatanDice3D: React.FC<CatanDice3DProps> = ({ lastRoll, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [fallbackRolling, setFallbackRolling] = useState(false);
  const fallbackRollIdRef = useRef<number>(-1);

  const rollRef = useRef<{
    lastRollId: number;
    animStart: number;
    duration: number;
    active: boolean;
    d1StartQ: THREE.Quaternion;
    d1TargetQ: THREE.Quaternion;
    d2StartQ: THREE.Quaternion;
    d2TargetQ: THREE.Quaternion;
    d1Axis: THREE.Vector3;
    d2Axis: THREE.Vector3;
    camYaw: number;
    dragging: boolean;
    dragStartX: number;
    dragStartYaw: number;
  }>({
    lastRollId: -1,
    animStart: 0,
    duration: 1120,
    active: false,
    d1StartQ: new THREE.Quaternion(),
    d1TargetQ: new THREE.Quaternion(),
    d2StartQ: new THREE.Quaternion(),
    d2TargetQ: new THREE.Quaternion(),
    d1Axis: new THREE.Vector3(0.7, 0.5, 0.3).normalize(),
    d2Axis: new THREE.Vector3(-0.5, 0.8, 0.4).normalize(),
    camYaw: 0,
    dragging: false,
    dragStartX: 0,
    dragStartYaw: 0,
  });

  const sceneRef = useRef<{
    die1: THREE.Mesh | null;
    die2: THREE.Mesh | null;
    requestRender: (() => void) | null;
  }>({
    die1: null,
    die2: null,
    requestRender: null,
  });

  // Trigger tumble animation whenever a new server rollId arrives
  useEffect(() => {
    if (!lastRoll) return;

    if (webglFailed) {
      if (lastRoll.rollId !== fallbackRollIdRef.current) {
        const isFresh = fallbackRollIdRef.current !== -1;
        fallbackRollIdRef.current = lastRoll.rollId;
        if (isFresh) {
          setFallbackRolling(true);
          const t = window.setTimeout(() => setFallbackRolling(false), 650);
          return () => window.clearTimeout(t);
        }
      }
      return;
    }

    const refs = sceneRef.current;
    const s = rollRef.current;
    if (!refs.die1 || !refs.die2) return;
    if (lastRoll.rollId === s.lastRollId) return;

    const isInitialSnap = s.lastRollId === -1;
    s.lastRollId = lastRoll.rollId;
    s.d1TargetQ = getTargetQuaternionForFaceIndex(getFaceIndexForValue(lastRoll.die1));
    s.d2TargetQ = getTargetQuaternionForFaceIndex(getFaceIndexForValue(lastRoll.die2));

    if (isInitialSnap) {
      refs.die1.quaternion.copy(s.d1TargetQ);
      refs.die2.quaternion.copy(s.d2TargetQ);
      refs.requestRender?.();
      return;
    }

    s.d1StartQ = refs.die1.quaternion.clone();
    s.d2StartQ = refs.die2.quaternion.clone();
    s.d1Axis = new THREE.Vector3(Math.random() - 0.5, 0.75, Math.random() - 0.5).normalize();
    s.d2Axis = new THREE.Vector3(Math.random() - 0.5, 0.65, Math.random() - 0.5).normalize();
    s.animStart = performance.now();
    s.duration = 1080;
    s.active = true;
    refs.requestRender?.();
  }, [lastRoll, webglFailed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftware = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftware;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 128);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 4.9, 3.6);
    camera.lookAt(0, 0.05, 0);

    const hemi = new THREE.HemisphereLight('#fff5e0', '#0c2338', 1.25);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff2d6', 2.0);
    key.position.set(3.5, 8.0, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 3.5;
    key.shadow.camera.bottom = -3.5;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#7db6e6', 0.4);
    rim.position.set(-4, 3.5, -3);
    scene.add(rim);

    // Naval blue velvet tray + walnut rail
    const feltGeo = new THREE.PlaneGeometry(6.6, 3.6);
    const feltMat = new THREE.MeshStandardMaterial({
      color: '#0e2840',
      roughness: 0.94,
      metalness: 0.03,
    });
    const felt = new THREE.Mesh(feltGeo, feltMat);
    felt.rotation.x = -Math.PI / 2;
    felt.position.y = -0.78;
    felt.receiveShadow = true;
    scene.add(felt);

    const railMat = new THREE.MeshStandardMaterial({
      color: '#52341c',
      roughness: 0.52,
      metalness: 0.08,
    });
    const railH = new THREE.BoxGeometry(7.0, 0.36, 0.26);
    const railV = new THREE.BoxGeometry(0.26, 0.36, 3.86);
    const n = new THREE.Mesh(railH, railMat);
    n.position.set(0, -0.66, -1.85);
    const sRail = new THREE.Mesh(railH, railMat);
    sRail.position.set(0, -0.66, 1.85);
    const w = new THREE.Mesh(railV, railMat);
    w.position.set(-3.38, -0.66, 0);
    const e = new THREE.Mesh(railV, railMat);
    e.position.set(3.38, -0.66, 0);
    [n, sRail, w, e].forEach((r) => {
      r.castShadow = true;
      r.receiveShadow = true;
      scene.add(r);
    });

    // Two classic Catan dice: ivory & crimson
    const dieGeo = new THREE.BoxGeometry(1.26, 1.26, 1.26);
    const ivoryTex: THREE.CanvasTexture[] = [];
    const ivoryMats = FACE_VALUES.map((v) => {
      const tex = new THREE.CanvasTexture(drawCatanDieTexture(v, 'ivory', 256));
      tex.colorSpace = THREE.SRGBColorSpace;
      ivoryTex.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.04 });
    });

    const crimsonTex: THREE.CanvasTexture[] = [];
    const crimsonMats = FACE_VALUES.map((v) => {
      const tex = new THREE.CanvasTexture(drawCatanDieTexture(v, 'crimson', 256));
      tex.colorSpace = THREE.SRGBColorSpace;
      crimsonTex.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.05 });
    });

    const die1 = new THREE.Mesh(dieGeo, ivoryMats);
    die1.castShadow = true;
    die1.receiveShadow = true;
    die1.position.set(-1.12, -0.15, 0);
    die1.quaternion.copy(getTargetQuaternionForFaceIndex(getFaceIndexForValue(lastRoll?.die1 ?? 3)));
    scene.add(die1);

    const die2 = new THREE.Mesh(dieGeo, crimsonMats);
    die2.castShadow = true;
    die2.receiveShadow = true;
    die2.position.set(1.12, -0.15, 0);
    die2.quaternion.copy(getTargetQuaternionForFaceIndex(getFaceIndexForValue(lastRoll?.die2 ?? 4)));
    scene.add(die2);

    if (lastRoll) {
      rollRef.current.lastRollId = lastRoll.rollId;
    }

    let rafId = 0;
    let disposed = false;

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const s = rollRef.current;
      let needsMore = false;

      if (s.active) {
        const elapsed = now - s.animStart;
        const t = Math.min(1, elapsed / s.duration);
        const easeOut = 1 - Math.pow(1 - t, 3);

        // Parabolic multi-bounce height
        const b1 = Math.abs(Math.sin(t * Math.PI * 3.1)) * Math.pow(1 - t, 1.35) * 1.95;
        const b2 =
          Math.abs(Math.sin(Math.max(0, t - 0.06) * Math.PI * 3.0)) *
          Math.pow(1 - t, 1.3) *
          2.1;
        die1.position.y = -0.15 + b1;
        die2.position.y = -0.15 + b2;

        // Lateral toss arc
        const spread = Math.sin(t * Math.PI) * 0.4;
        die1.position.x = -1.12 - spread * 0.5;
        die2.position.x = 1.12 + spread * 0.5;
        die1.position.z = Math.sin(t * Math.PI * 2) * (1 - t) * 0.36;
        die2.position.z = -Math.sin(t * Math.PI * 2) * (1 - t) * 0.32;

        // Smooth spin converging on exact rolled face quaternions
        const spin = (1 - easeOut) * Math.PI * 7.5;
        const qBase1 = new THREE.Quaternion().slerpQuaternions(s.d1StartQ, s.d1TargetQ, easeOut);
        die1.quaternion.copy(
          new THREE.Quaternion().setFromAxisAngle(s.d1Axis, spin).multiply(qBase1),
        );
        const qBase2 = new THREE.Quaternion().slerpQuaternions(s.d2StartQ, s.d2TargetQ, easeOut);
        die2.quaternion.copy(
          new THREE.Quaternion().setFromAxisAngle(s.d2Axis, spin * 1.14).multiply(qBase2),
        );

        if (t >= 1) {
          s.active = false;
          die1.position.set(-1.12, -0.15, 0);
          die2.position.set(1.12, -0.15, 0);
          die1.quaternion.copy(s.d1TargetQ);
          die2.quaternion.copy(s.d2TargetQ);
        } else {
          needsMore = true;
        }
      }

      const yaw = s.camYaw;
      camera.position.set(Math.sin(yaw) * 3.8, 4.9, Math.cos(yaw) * 3.6);
      camera.lookAt(0, 0.02, 0);
      renderer.render(scene, camera);

      if (needsMore) rafId = requestAnimationFrame(renderFrame);
    };

    const requestRender = () => {
      if (!disposed && !rafId) rafId = requestAnimationFrame(renderFrame);
    };

    sceneRef.current = { die1, die2, requestRender };

    const onDown = (ev: PointerEvent) => {
      rollRef.current.dragging = true;
      rollRef.current.dragStartX = ev.clientX;
      rollRef.current.dragStartYaw = rollRef.current.camYaw;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onMove = (ev: PointerEvent) => {
      if (!rollRef.current.dragging) return;
      const dx = ev.clientX - rollRef.current.dragStartX;
      rollRef.current.camYaw = Math.max(
        -0.7,
        Math.min(0.7, rollRef.current.dragStartYaw - dx * 0.008),
      );
      requestRender();
    };
    const onUp = () => {
      rollRef.current.dragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w2 = Math.max(entry.contentRect.width, 180);
        const h2 = Math.max(entry.contentRect.height, 110);
        camera.aspect = w2 / h2;
        camera.updateProjectionMatrix();
        renderer.setSize(w2, h2);
        requestRender();
      }
    });
    ro.observe(container);

    requestRender();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dieGeo.dispose();
      feltGeo.dispose();
      railH.dispose();
      railV.dispose();
      ivoryMats.forEach((m) => m.dispose());
      crimsonMats.forEach((m) => m.dispose());
      ivoryTex.forEach((t) => t.dispose());
      crimsonTex.forEach((t) => t.dispose());
      feltMat.dispose();
      railMat.dispose();
      renderer.dispose();
      sceneRef.current.requestRender = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex items-center justify-center gap-4 rounded-xl border border-[#8fb2d1]/20 bg-[#0c1d2d] p-4 ${className}`}
      >
        <PipDie2D value={lastRoll?.die1 ?? 3} variant="ivory" rolling={fallbackRolling} />
        <PipDie2D value={lastRoll?.die2 ?? 4} variant="crimson" rolling={fallbackRolling} />
      </div>
    );
  }

  return (
    <div className={`relative select-none overflow-hidden rounded-xl border border-[#8fb2d1]/18 bg-[#0b1b2b] ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      <span className="pointer-events-none absolute bottom-1.5 right-2.5 text-[10px] text-[#bfd0e0]/50">
        Przeciągnij kostki 3D
      </span>
    </div>
  );
};
