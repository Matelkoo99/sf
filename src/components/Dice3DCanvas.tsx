import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CREATURE_LABEL,
  GREEN_DIE_FACES,
  RANCHO_K6_FACES,
  RED_DIE_FACES,
  RollResult,
} from '../../shared/gameTypes';
import { drawDieFaceTexture, drawK6FaceTexture } from '../lib/drawAnimalCanvas';
import { AnimalToken } from './AnimalToken';

interface Dice3DCanvasProps {
  lastRoll: RollResult | null;
  showRanchoK6: boolean;
  isRolling: boolean;
  onInspectRoll?: () => void;
  className?: string;
}

interface FaceBasis {
  normal: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
}

function buildD12GeometryAndBases(radius: number): {
  geometry: THREE.BufferGeometry;
  bases: FaceBasis[];
} {
  const raw = new THREE.DodecahedronGeometry(radius, 0);
  const posAttr = raw.getAttribute('position');
  const vertCount = posAttr.count; // 108 (12 faces * 3 tris * 3 verts)
  const faceCount = Math.floor(vertCount / 9);

  const uvArray = new Float32Array(vertCount * 2);
  const bases: FaceBasis[] = [];
  raw.clearGroups();

  const tempA = new THREE.Vector3();
  const tempB = new THREE.Vector3();
  const tempC = new THREE.Vector3();
  const edge1 = new THREE.Vector3();
  const edge2 = new THREE.Vector3();

  for (let f = 0; f < faceCount; f++) {
    const start = f * 9;
    // Compute face normal from first triangle
    tempA.fromBufferAttribute(posAttr, start);
    tempB.fromBufferAttribute(posAttr, start + 1);
    tempC.fromBufferAttribute(posAttr, start + 2);
    edge1.subVectors(tempB, tempA);
    edge2.subVectors(tempC, tempA);
    const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();

    // Compute exact face centroid
    const center = new THREE.Vector3();
    for (let i = 0; i < 9; i++) {
      tempA.fromBufferAttribute(posAttr, start + i);
      center.add(tempA);
    }
    center.divideScalar(9);

    if (normal.dot(center) < 0) normal.negate();

    // Stable orthonormal tangent basis (u = right, v = up in texture)
    const refUp = Math.abs(normal.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(refUp, normal).normalize();
    const v = new THREE.Vector3().crossVectors(normal, u).normalize();

    // Find max distance from center to vertex for snug UV framing
    let maxDist = 0.001;
    for (let i = 0; i < 9; i++) {
      tempA.fromBufferAttribute(posAttr, start + i).sub(center);
      const du = Math.abs(tempA.dot(u));
      const dv = Math.abs(tempA.dot(v));
      maxDist = Math.max(maxDist, Math.hypot(du, dv));
    }

    // Scale slightly larger so medallion fits gracefully inside the pentagon
    const uvScale = maxDist * 1.48;
    for (let i = 0; i < 9; i++) {
      const vi = start + i;
      tempA.fromBufferAttribute(posAttr, vi).sub(center);
      uvArray[vi * 2] = 0.5 + tempA.dot(u) / (2 * uvScale);
      uvArray[vi * 2 + 1] = 0.5 + tempA.dot(v) / (2 * uvScale);
    }

    raw.addGroup(start, 9, f);
    bases.push({ normal, u, v });
  }

  raw.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  raw.computeVertexNormals();
  return { geometry: raw, bases };
}

function getTargetQuaternionForFace(basis: FaceBasis): THREE.Quaternion {
  // Maps basis.u -> +X, basis.normal -> +Y (up), basis.v -> -Z (upright toward camera)
  const negV = basis.v.clone().negate();
  const srcBasis = new THREE.Matrix4().makeBasis(basis.u, basis.normal, negV);
  const inv = srcBasis.clone().invert();
  return new THREE.Quaternion().setFromRotationMatrix(inv);
}

function getK6TargetQuaternion(faceIndex: number): THREE.Quaternion {
  // BoxGeometry material order: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z, 5:-Z
  const q = new THREE.Quaternion();
  switch (faceIndex) {
    case 0:
      q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      break;
    case 1:
      q.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
      break;
    case 2:
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      break;
    case 3:
      q.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
      break;
    case 4:
      q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      break;
    case 5:
      q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      break;
  }
  return q;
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

export const Dice3DCanvas: React.FC<Dice3DCanvasProps> = ({
  lastRoll,
  showRanchoK6,
  isRolling,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const rollStateRef = useRef<{
    lastRollId: number;
    animStart: number;
    duration: number;
    active: boolean;
    greenStartQ: THREE.Quaternion;
    greenTargetQ: THREE.Quaternion;
    redStartQ: THREE.Quaternion;
    redTargetQ: THREE.Quaternion;
    k6StartQ: THREE.Quaternion;
    k6TargetQ: THREE.Quaternion;
    greenSpinAxis: THREE.Vector3;
    redSpinAxis: THREE.Vector3;
    k6SpinAxis: THREE.Vector3;
    greenBaseX: number;
    redBaseX: number;
    k6BaseX: number;
    camYaw: number;
    isDragging: boolean;
    dragStartX: number;
    dragStartYaw: number;
  }>({
    lastRollId: -1,
    animStart: 0,
    duration: 1320,
    active: false,
    greenStartQ: new THREE.Quaternion(),
    greenTargetQ: new THREE.Quaternion(),
    redStartQ: new THREE.Quaternion(),
    redTargetQ: new THREE.Quaternion(),
    k6StartQ: new THREE.Quaternion(),
    k6TargetQ: new THREE.Quaternion(),
    greenSpinAxis: new THREE.Vector3(1, 0.5, 0.3).normalize(),
    redSpinAxis: new THREE.Vector3(-0.6, 0.8, 0.4).normalize(),
    k6SpinAxis: new THREE.Vector3(0.4, 0.7, -0.5).normalize(),
    greenBaseX: showRanchoK6 ? -1.95 : -1.38,
    redBaseX: showRanchoK6 ? 0.0 : 1.38,
    k6BaseX: 1.95,
    camYaw: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartYaw: 0,
  });

  const sceneRefs = useRef<{
    greenMesh: THREE.Mesh | null;
    redMesh: THREE.Mesh | null;
    k6Mesh: THREE.Mesh | null;
    bases: FaceBasis[];
    requestRender: (() => void) | null;
  }>({
    greenMesh: null,
    redMesh: null,
    k6Mesh: null,
    bases: [],
    requestRender: null,
  });

  // Update positions when Rancho K6 toggles
  useEffect(() => {
    const s = rollStateRef.current;
    s.greenBaseX = showRanchoK6 ? -2.05 : -1.42;
    s.redBaseX = showRanchoK6 ? 0.0 : 1.42;
    s.k6BaseX = 2.02;
    if (sceneRefs.current.greenMesh) sceneRefs.current.greenMesh.position.x = s.greenBaseX;
    if (sceneRefs.current.redMesh) sceneRefs.current.redMesh.position.x = s.redBaseX;
    if (sceneRefs.current.k6Mesh) {
      sceneRefs.current.k6Mesh.visible = showRanchoK6;
      sceneRefs.current.k6Mesh.position.x = s.k6BaseX;
    }
    sceneRefs.current.requestRender?.();
  }, [showRanchoK6]);

  // Trigger 3D roll animation when a new server rollId arrives
  useEffect(() => {
    if (!lastRoll) return;
    const refs = sceneRefs.current;
    const s = rollStateRef.current;
    if (!refs.greenMesh || !refs.redMesh || refs.bases.length !== 12) return;
    if (lastRoll.rollId === s.lastRollId) return;

    const isInitialMountSnap = s.lastRollId === -1 && !isRolling;
    s.lastRollId = lastRoll.rollId;
    s.greenTargetQ = getTargetQuaternionForFace(refs.bases[lastRoll.greenIndex]);
    s.redTargetQ = getTargetQuaternionForFace(refs.bases[lastRoll.redIndex]);
    s.k6TargetQ = getK6TargetQuaternion(lastRoll.ranchoK6Index ?? 0);

    if (isInitialMountSnap) {
      refs.greenMesh.quaternion.copy(s.greenTargetQ);
      refs.redMesh.quaternion.copy(s.redTargetQ);
      if (refs.k6Mesh) refs.k6Mesh.quaternion.copy(s.k6TargetQ);
      refs.requestRender?.();
      return;
    }

    s.greenStartQ = refs.greenMesh.quaternion.clone();
    s.redStartQ = refs.redMesh.quaternion.clone();
    s.k6StartQ = refs.k6Mesh ? refs.k6Mesh.quaternion.clone() : new THREE.Quaternion();
    s.greenSpinAxis = new THREE.Vector3(Math.random() - 0.5, 0.7, Math.random() - 0.5).normalize();
    s.redSpinAxis = new THREE.Vector3(Math.random() - 0.5, 0.6, Math.random() - 0.5).normalize();
    s.k6SpinAxis = new THREE.Vector3(Math.random() - 0.5, 0.8, Math.random() - 0.5).normalize();
    s.animStart = performance.now();
    s.duration = 1280;
    s.active = true;
    refs.requestRender?.();
  }, [lastRoll, isRolling]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftwareGl = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 210);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const scene = new THREE.Scene();

    // Studio PBR environment reflection
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 6.4, 4.9);
    camera.lookAt(0, 0.25, 0);

    // Warm tabletop lighting rig
    const hemi = new THREE.HemisphereLight('#fff4de', '#1e4230', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2d6', 1.85);
    keyLight.position.set(4.5, 9.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#a7e0be', 0.55);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    // Soft felt shadow-catcher tray floor
    const trayGroup = new THREE.Group();
    const feltGeo = new THREE.PlaneGeometry(8.6, 4.6);
    const feltMat = new THREE.MeshStandardMaterial({
      color: '#173e2c',
      roughness: 0.95,
      metalness: 0.02,
    });
    const feltFloor = new THREE.Mesh(feltGeo, feltMat);
    feltFloor.rotation.x = -Math.PI / 2;
    feltFloor.position.y = -0.92;
    feltFloor.receiveShadow = true;
    trayGroup.add(feltFloor);

    // Subtle oak inner tray frame
    const railMat = new THREE.MeshStandardMaterial({
      color: '#4c301f',
      roughness: 0.55,
      metalness: 0.06,
    });
    const railGeoH = new THREE.BoxGeometry(9.0, 0.45, 0.34);
    const railGeoV = new THREE.BoxGeometry(0.34, 0.45, 4.94);
    const north = new THREE.Mesh(railGeoH, railMat);
    north.position.set(0, -0.78, -2.35);
    const south = new THREE.Mesh(railGeoH, railMat);
    south.position.set(0, -0.78, 2.35);
    const west = new THREE.Mesh(railGeoV, railMat);
    west.position.set(-4.35, -0.78, 0);
    const east = new THREE.Mesh(railGeoV, railMat);
    east.position.set(4.35, -0.78, 0);
    [north, south, west, east].forEach((r) => {
      r.receiveShadow = true;
      r.castShadow = true;
      trayGroup.add(r);
    });
    scene.add(trayGroup);

    // Build shared D12 dodecahedron geometry + face bases
    const dieRadius = 1.05;
    const { geometry: d12Geo, bases } = buildD12GeometryAndBases(dieRadius);

    // Create crisp 12-face CanvasTextures for Green Die & Red Die
    const greenTextures: THREE.CanvasTexture[] = [];
    const greenMaterials: THREE.MeshStandardMaterial[] = GREEN_DIE_FACES.map((face) => {
      const tex = new THREE.CanvasTexture(drawDieFaceTexture(face, 'green', 384));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      greenTextures.push(tex);
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.36,
        metalness: 0.05,
      });
    });

    const redTextures: THREE.CanvasTexture[] = [];
    const redMaterials: THREE.MeshStandardMaterial[] = RED_DIE_FACES.map((face) => {
      const tex = new THREE.CanvasTexture(drawDieFaceTexture(face, 'red', 384));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      redTextures.push(tex);
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.36,
        metalness: 0.05,
      });
    });

    const edgeGeo = new THREE.EdgesGeometry(d12Geo, 15);
    const greenEdgeMat = new THREE.LineBasicMaterial({ color: '#0f3c24', transparent: true, opacity: 0.55 });
    const redEdgeMat = new THREE.LineBasicMaterial({ color: '#5c180f', transparent: true, opacity: 0.55 });

    const greenMesh = new THREE.Mesh(d12Geo, greenMaterials);
    greenMesh.castShadow = true;
    greenMesh.receiveShadow = true;
    greenMesh.position.set(rollStateRef.current.greenBaseX, 0.05, 0);
    greenMesh.add(new THREE.LineSegments(edgeGeo, greenEdgeMat));
    scene.add(greenMesh);

    const redMesh = new THREE.Mesh(d12Geo, redMaterials);
    redMesh.castShadow = true;
    redMesh.receiveShadow = true;
    redMesh.position.set(rollStateRef.current.redBaseX, 0.05, 0);
    redMesh.add(new THREE.LineSegments(edgeGeo, redEdgeMat));
    scene.add(redMesh);

    // Optional Rancho K6 die (1, 1, 2, 2, 4, 4)
    const k6Geo = new THREE.BoxGeometry(1.18, 1.18, 1.18);
    const k6Textures: THREE.CanvasTexture[] = [];
    const k6Materials: THREE.MeshStandardMaterial[] = RANCHO_K6_FACES.map((val) => {
      const tex = new THREE.CanvasTexture(drawK6FaceTexture(val, 256));
      tex.colorSpace = THREE.SRGBColorSpace;
      k6Textures.push(tex);
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.34,
        metalness: 0.08,
      });
    });
    const k6Mesh = new THREE.Mesh(k6Geo, k6Materials);
    k6Mesh.castShadow = true;
    k6Mesh.receiveShadow = true;
    k6Mesh.position.set(rollStateRef.current.k6BaseX, -0.32, 0);
    k6Mesh.visible = showRanchoK6;
    scene.add(k6Mesh);

    // Apply initial pose (either last roll or inviting rabbit/sheep showcase)
    const initG = lastRoll?.greenIndex ?? 0;
    const initR = lastRoll?.redIndex ?? 6;
    greenMesh.quaternion.copy(getTargetQuaternionForFace(bases[initG]));
    redMesh.quaternion.copy(getTargetQuaternionForFace(bases[initR]));
    k6Mesh.quaternion.copy(getK6TargetQuaternion(lastRoll?.ranchoK6Index ?? 0));

    let rafId = 0;
    let disposed = false;

    const updateCamera = () => {
      const yaw = rollStateRef.current.camYaw;
      const dist = 6.9;
      camera.position.set(Math.sin(yaw) * dist * 0.65, 6.2, Math.cos(yaw) * dist * 0.72);
      camera.lookAt(0, 0.1, 0);
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const s = rollStateRef.current;
      let needsMore = false;

      if (s.active) {
        const elapsed = now - s.animStart;
        const t = Math.min(1, elapsed / s.duration);
        const easeOut = 1 - Math.pow(1 - t, 3);

        // Parabolic multi-bounce height
        const bounce =
          t < 1
            ? Math.abs(Math.sin(t * Math.PI * 3.1)) * Math.pow(1 - t, 1.35) * 2.15
            : 0;
        greenMesh.position.y = 0.05 + bounce;
        redMesh.position.y = 0.05 + Math.abs(Math.sin(Math.max(0, t - 0.06) * Math.PI * 3.0)) * Math.pow(1 - t, 1.3) * 2.25;
        k6Mesh.position.y = -0.32 + Math.abs(Math.sin(Math.max(0, t - 0.12) * Math.PI * 3.2)) * Math.pow(1 - t, 1.3) * 1.9;

        // Lateral toss settle
        const spread = Math.sin(t * Math.PI) * 0.35;
        greenMesh.position.x = s.greenBaseX - spread * 0.45;
        redMesh.position.x = s.redBaseX + (showRanchoK6 ? 0 : spread * 0.45);
        greenMesh.position.z = Math.sin(t * Math.PI * 2) * (1 - t) * 0.42;
        redMesh.position.z = -Math.sin(t * Math.PI * 2) * (1 - t) * 0.36;

        // Tumble smoothly into the exact server-chosen face quaternion
        const spinAmount = (1 - easeOut) * Math.PI * 7.5;
        const qBaseG = new THREE.Quaternion().slerpQuaternions(s.greenStartQ, s.greenTargetQ, easeOut);
        const qSpinG = new THREE.Quaternion().setFromAxisAngle(s.greenSpinAxis, spinAmount);
        greenMesh.quaternion.copy(qSpinG.multiply(qBaseG));

        const qBaseR = new THREE.Quaternion().slerpQuaternions(s.redStartQ, s.redTargetQ, easeOut);
        const qSpinR = new THREE.Quaternion().setFromAxisAngle(s.redSpinAxis, spinAmount * 1.12);
        redMesh.quaternion.copy(qSpinR.multiply(qBaseR));

        if (showRanchoK6) {
          const qBaseK = new THREE.Quaternion().slerpQuaternions(s.k6StartQ, s.k6TargetQ, easeOut);
          const qSpinK = new THREE.Quaternion().setFromAxisAngle(s.k6SpinAxis, spinAmount * 0.95);
          k6Mesh.quaternion.copy(qSpinK.multiply(qBaseK));
        }

        if (t >= 1) {
          s.active = false;
          greenMesh.quaternion.copy(s.greenTargetQ);
          redMesh.quaternion.copy(s.redTargetQ);
          k6Mesh.quaternion.copy(s.k6TargetQ);
          greenMesh.position.set(s.greenBaseX, 0.05, 0);
          redMesh.position.set(s.redBaseX, 0.05, 0);
          k6Mesh.position.set(s.k6BaseX, -0.32, 0);
        } else {
          needsMore = true;
        }
      }

      updateCamera();
      renderer.render(scene, camera);
      if (needsMore) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const requestRender = () => {
      if (!disposed && !rafId) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    sceneRefs.current = {
      greenMesh,
      redMesh,
      k6Mesh,
      bases,
      requestRender,
    };

    // Subtle pointer drag to orbit around the dice tray
    const onPointerDown = (e: PointerEvent) => {
      rollStateRef.current.isDragging = true;
      rollStateRef.current.dragStartX = e.clientX;
      rollStateRef.current.dragStartYaw = rollStateRef.current.camYaw;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!rollStateRef.current.isDragging) return;
      const dx = e.clientX - rollStateRef.current.dragStartX;
      rollStateRef.current.camYaw = Math.max(
        -0.75,
        Math.min(0.75, rollStateRef.current.dragStartYaw - dx * 0.006),
      );
      requestRender();
    };
    const onPointerUp = () => {
      rollStateRef.current.isDragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 180);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    ro.observe(container);

    requestRender();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      d12Geo.dispose();
      edgeGeo.dispose();
      k6Geo.dispose();
      feltGeo.dispose();
      railGeoH.dispose();
      railGeoV.dispose();
      greenMaterials.forEach((m) => m.dispose());
      redMaterials.forEach((m) => m.dispose());
      k6Materials.forEach((m) => m.dispose());
      greenTextures.forEach((t) => t.dispose());
      redTextures.forEach((t) => t.dispose());
      k6Textures.forEach((t) => t.dispose());
      feltMat.dispose();
      railMat.dispose();
      greenEdgeMat.dispose();
      redEdgeMat.dispose();
      envTex.dispose();
      renderer.dispose();
      sceneRefs.current.requestRender = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-4 rounded-xl border border-[#6e4a2f]/50 bg-[#143525] p-6 ${className}`}
      >
        <div className="flex items-center gap-5">
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-2xl border-2 border-[#399968] bg-[#1b643e] p-3 shadow-lg">
              <AnimalToken kind={lastRoll?.greenFace ?? 'rabbit'} size={64} />
            </div>
            <span className="text-xs font-medium text-[#cbe4d5]">
              {CREATURE_LABEL[lastRoll?.greenFace ?? 'rabbit']}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-2xl border-2 border-[#d96753] bg-[#9c3222] p-3 shadow-lg">
              <AnimalToken kind={lastRoll?.redFace ?? 'sheep'} size={64} />
            </div>
            <span className="text-xs font-medium text-[#f4cfc7]">
              {CREATURE_LABEL[lastRoll?.redFace ?? 'sheep']}
            </span>
          </div>
          {showRanchoK6 && (
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-[88px] w-[88px] items-center justify-center rounded-2xl border-2 border-[#9e6919] bg-[#fdf4de] font-display text-4xl font-bold text-[#754709] shadow-lg">
                {lastRoll?.ranchoK6Value ?? 1}
              </div>
              <span className="text-xs font-medium text-[#f2dba6]">Kostka K6</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative select-none overflow-hidden rounded-xl ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-[#e7d9be]/55">
        Przeciągnij, aby obrócić kostki 3D
      </span>
    </div>
  );
};
