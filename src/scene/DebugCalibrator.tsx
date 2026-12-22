import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Copy, Check, Compass } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

// Shared live ref between R3F scene and DOM HUD
const debugCameraState = {
  position: [0, 1.55, 0] as [number, number, number],
  target: [0, 1.55, -2] as [number, number, number],
};

/**
 * Inside-Canvas WASD + Mouse Drag Free-Fly Controller for ?debug=true
 */
export function DebugCalibratorScene() {
  const { camera, gl } = useThree();
  const keysRef = useRef<Record<string, boolean>>({});
  const isDraggingRef = useRef(false);
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  useEffect(() => {
    eulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) isDraggingRef.current = true;
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      eulerRef.current.y -= e.movementX * 0.003;
      eulerRef.current.x = THREE.MathUtils.clamp(
        eulerRef.current.x - e.movementY * 0.003,
        -Math.PI / 2.1,
        Math.PI / 2.1
      );
      camera.quaternion.setFromEuler(eulerRef.current);
    };

    const dom = gl.domElement;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [camera, gl.domElement]);

  const fwd = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const speed = (keysRef.current['ShiftLeft'] ? 10 : 3.5) * delta;
    fwd.current.set(0, 0, -1).applyQuaternion(camera.quaternion);
    right.current.set(1, 0, 0).applyQuaternion(camera.quaternion);

    if (keysRef.current['KeyW']) camera.position.addScaledVector(fwd.current, speed);
    if (keysRef.current['KeyS']) camera.position.addScaledVector(fwd.current, -speed);
    if (keysRef.current['KeyD']) camera.position.addScaledVector(right.current, speed);
    if (keysRef.current['KeyA']) camera.position.addScaledVector(right.current, -speed);
    if (keysRef.current['KeyE']) camera.position.y += speed;
    if (keysRef.current['KeyQ']) camera.position.y -= speed;

    const lookAtPt = camera.position.clone().addScaledVector(fwd.current, 3);
    debugCameraState.position = [
      Number(camera.position.x.toFixed(2)),
      Number(camera.position.y.toFixed(2)),
      Number(camera.position.z.toFixed(2)),
    ];
    debugCameraState.target = [
      Number(lookAtPt.x.toFixed(2)),
      Number(lookAtPt.y.toFixed(2)),
      Number(lookAtPt.z.toFixed(2)),
    ];
  });

  return null;
}

/**
 * Floating DOM HUD for ?debug=true — Copy Waypoint JSON straight into projectConfig.ts
 */
export function DebugCalibratorHUD() {
  const isDebugMode = useAppStore((s) => s.isDebugMode);
  const stage = useAppStore((s) => s.stage);
  const [coords, setCoords] = useState(debugCameraState);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isDebugMode) return;
    const id = window.setInterval(() => {
      setCoords({
        position: [...debugCameraState.position] as [number, number, number],
        target: [...debugCameraState.target] as [number, number, number],
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isDebugMode]);

  if (!isDebugMode) return null;

  const handleCopy = () => {
    const snippet = JSON.stringify(
      {
        id: 'custom-stop',
        roomId: 'R1',
        roomName: 'Room Name',
        title: 'Editorial Room Title',
        description: 'Architectural description here.',
        tags: ['Material 1', 'Material 2'],
        t: 0.5,
        tStart: 0.45,
        tEnd: 0.55,
        position: coords.position,
        target: coords.target,
      },
      null,
      2
    );
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed top-20 right-6 z-50 w-72 rounded-xl border border-amber-400/40 bg-black/85 p-4 text-xs text-white backdrop-blur-xl shadow-2xl font-mono">
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/15">
        <span className="flex items-center gap-1.5 text-amber-300 font-semibold tracking-wider uppercase text-[10px]">
          <Compass className="w-3.5 h-3.5" />
          Debug Calibrator
        </span>
        <span className="text-[10px] text-white/50">{stage}</span>
      </div>

      <p className="text-[10px] text-white/60 mb-3 leading-relaxed">
        Hold Left-Click + drag to look. <br />
        WASD to fly · Q/E down/up · Shift boost
      </p>

      <div className="space-y-1.5 bg-white/5 rounded-lg p-2.5 mb-3 text-[11px]">
        <div className="flex justify-between">
          <span className="text-white/50">position:</span>
          <span className="text-emerald-300">[{coords.position.join(', ')}]</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/50">target:</span>
          <span className="text-sky-300">[{coords.target.join(', ')}]</span>
        </div>
      </div>

      <button
        onClick={handleCopy}
        className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-semibold py-2 transition-colors cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copied Waypoint JSON!' : 'Copy Waypoint JSON'}
      </button>
    </div>
  );
}
