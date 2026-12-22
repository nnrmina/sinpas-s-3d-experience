import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { projectConfig } from '../config/projectConfig';
import { ExteriorPreset, useAppStore } from '../store/useAppStore';
import { getParsedApartment, canStand, safeSpot } from '../utils/planGeometry';
import { getLobbyLandmarks } from './LobbyAndStairs';

const EXTERIOR_PRESETS: Record<ExteriorPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  OVERVIEW: { pos: [54, 34, 72], target: [0, 22, 0] },
  STREET: { pos: [34, 7.5, 42], target: [0, 18, 0] },
  COURTYARD: { pos: [-26, 20, -62], target: [0, 14, -14] },
  AERIAL: { pos: [82, 74, 96], target: [0, 10, -18] },
};

const FLOOR_DOLLHOUSE_POS = new THREE.Vector3(0, 34, 34);
const FLOOR_DOLLHOUSE_TARGET = new THREE.Vector3(0, 0.5, 0);

const APT_DOLLHOUSE_POS = new THREE.Vector3(10.2, 10.4, 11.4);
const APT_DOLLHOUSE_TARGET = new THREE.Vector3(0, 0.3, 0);

const EYE_HEIGHT = 1.55;

export function CameraRig() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const stage = useAppStore((s) => s.stage);
  const dollhouseMode = useAppStore((s) => s.dollhouseMode);
  const walkMode = useAppStore((s) => s.walkMode);
  const exteriorPreset = useAppStore((s) => s.exteriorPreset);
  const exteriorPresetTick = useAppStore((s) => s.exteriorPresetTick);
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const walkthroughProgress = useAppStore((s) => s.walkthroughProgress);
  const walkTargetRequest = useAppStore((s) => s.walkTargetRequest);
  const resetViewTick = useAppStore((s) => s.resetViewTick);
  const isDebugMode = useAppStore((s) => s.isDebugMode);
  const setStage = useAppStore((s) => s.setStage);
  const setWalkthroughProgress = useAppStore((s) => s.setWalkthroughProgress);
  const setFrontDoorOpen = useAppStore((s) => s.setFrontDoorOpen);
  const updateCameraTelemetry = useAppStore((s) => s.updateCameraTelemetry);

  const mouseRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const isDraggingRef = useRef(false);
  const freeEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const targetEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  const smoothedProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const lookAtProxyRef = useRef(new THREE.Vector3(...EXTERIOR_PRESETS.OVERVIEW.target));
  const telemetryClockRef = useRef(0);

  const aptConfig = projectConfig.apartments[selectedDesign];
  const parsedApt = useMemo(() => getParsedApartment(selectedDesign), [selectedDesign]);
  const lobbyLandmarks = useMemo(() => getLobbyLandmarks(parsedApt.entrance), [parsedApt]);

  const { posCurve, targetCurve } = useMemo(() => {
    const posPts = aptConfig.splinePositions.map((p) => new THREE.Vector3(...p));
    const tgtPts = aptConfig.splineTargets.map((p) => new THREE.Vector3(...p));
    return {
      posCurve: new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.35),
      targetCurve: new THREE.CatmullRomCurve3(tgtPts, false, 'catmullrom', 0.35),
    };
  }, [aptConfig]);

  // Track mouse movement for Guided free-look AND Free-Walk 360° click-drag look
  useEffect(() => {
    let pointer = -1, lastX = 0, lastY = 0;
    const onMove = (e: PointerEvent) => {
      if (isDraggingRef.current && pointer !== e.pointerId) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);

      if (isDraggingRef.current && stage === 'WALKTHROUGH' && walkMode === 'FREE' && !isDebugMode) {
        // Natural Matterport / Street-View drag direction with smooth inertia damping
        targetEulerRef.current.y += dx * 0.0042;
        targetEulerRef.current.x = THREE.MathUtils.clamp(
          targetEulerRef.current.x + dy * 0.0036,
          -Math.PI / 2.8,
          Math.PI / 2.8
        );
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 && stage === 'WALKTHROUGH' && walkMode === 'FREE' && !isDebugMode) {
        pointer = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        isDraggingRef.current = true;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      isDraggingRef.current = false;
    };

    const dom = gl.domElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [stage, walkMode, isDebugMode, gl.domElement]);

  // Keyboard WASD + Arrow keys for Free Walk OR Guided Tour
  useEffect(() => {
    if (stage !== 'WALKTHROUGH' || isDebugMode) return;

    const clearKeys = () => { keysRef.current = {}; };
    window.addEventListener("blur", clearKeys);
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (walkMode === 'GUIDED') {
        const store = useAppStore.getState();
        const stopsLen = projectConfig.apartments[store.selectedDesign].stops.length;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          store.jumpToStop(Math.min(stopsLen - 1, store.activeStopIndex + 1));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          store.jumpToStop(Math.max(0, store.activeStopIndex - 1));
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (walkMode === 'GUIDED') {
        gsap.killTweensOf(targetProgressRef);
        const delta = e.deltaY * 0.00045;
        const next = THREE.MathUtils.clamp(targetProgressRef.current + delta, 0, 1);
        targetProgressRef.current = next;
        setWalkthroughProgress(next);
      } else {
        const yaw = freeEulerRef.current.y;
        const step = THREE.MathUtils.clamp(e.deltaY * .0045, -.45, .45);
        const pos = camera.position;
        useAppStore.getState().requestWalkTo(pos.x + Math.sin(yaw)*step, pos.z + Math.cos(yaw)*step);
      }
    };
    const dom = gl.domElement;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      clearKeys();
      window.removeEventListener('blur', clearKeys);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [stage, walkMode, isDebugMode, gl.domElement, setWalkthroughProgress]);

  useEffect(() => {
    if (stage === 'WALKTHROUGH' && walkMode === 'GUIDED' &&
        Math.abs(targetProgressRef.current - walkthroughProgress) > .004) {
      gsap.to(targetProgressRef, { current: walkthroughProgress, duration: 1.05, ease: 'power2.inOut', overwrite: 'auto' });
    }
  }, [walkthroughProgress, stage, walkMode]);

  useEffect(() => {
    if (!walkTargetRequest || stage !== 'WALKTHROUGH' || isDebugMode) return;
    const { x, z, lookX, lookZ } = walkTargetRequest;
    const pos = camera.position;
    gsap.killTweensOf(pos);
    isTransitioningRef.current = false;
    if (lookX !== undefined && lookZ !== undefined) {
      const [px, pz] = safeSpot(parsedApt, x, z);
      pos.set(px, EYE_HEIGHT, pz);
      camera.lookAt(lookX, 1.3, lookZ);
      freeEulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');
      targetEulerRef.current.copy(freeEulerRef.current);
      return;
    }
    const distance = Math.hypot(x - pos.x, z - pos.z);
    const steps = Math.ceil(distance / .06);
    let t = 0;
    while (t < steps && canStand(parsedApt, pos.x + (x-pos.x)*(t+1)/steps,
      pos.z + (z-pos.z)*(t+1)/steps)) t++;
    if (t) gsap.to(pos, {
      x: pos.x + (x-pos.x)*t/steps, z: pos.z + (z-pos.z)*t/steps,
      duration: distance*t/steps/2.5, ease: 'power1.inOut'
    });
  }, [walkTargetRequest, stage, isDebugMode, camera, parsedApt]);

  useEffect(() => {
    if (stage !== 'HERO' || exteriorPresetTick === 0 || isDebugMode) return;
    const preset = EXTERIOR_PRESETS[exteriorPreset];
    const controls = controlsRef.current;
    gsap.to(camera.position, { x: preset.pos[0], y: preset.pos[1], z: preset.pos[2], duration: 1.25, ease: 'power3.inOut' });
    if (controls) gsap.to(controls.target, {
      x: preset.target[0], y: preset.target[1], z: preset.target[2],
      duration: 1.25, ease: 'power3.inOut', onUpdate: () => { controls.update(); }
    });
  }, [exteriorPresetTick, exteriorPreset, stage, isDebugMode, camera]);

  useEffect(() => {
    if (isDebugMode) return;
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookAtProxyRef.current);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = stage === 'WALKTHROUGH' ? 67 : 42;
      camera.near = stage === 'WALKTHROUGH' ? .045 : .2;
      camera.updateProjectionMatrix();
    }
    if (stage === 'HERO') {
      const preset = EXTERIOR_PRESETS[exteriorPreset];
      isTransitioningRef.current = true;
      gsap.to(camera.position, {
        x: preset.pos[0], y: preset.pos[1], z: preset.pos[2],
        duration: 1.15, ease: 'power3.out',
        onComplete: () => {
          if (controlsRef.current) {
            controlsRef.current.target.set(...preset.target);
            controlsRef.current.update();
          }
          isTransitioningRef.current = false;
        },
      });
      if (controlsRef.current) {
        gsap.to(controlsRef.current.target, {
          x: preset.target[0],
          y: preset.target[1],
          z: preset.target[2],
          duration: 1.15,
          ease: 'power3.out',
          onUpdate: () => controlsRef.current?.update(),
        });
      }
    } else if (stage === 'ZOOM_TO_FLOOR') {
      isTransitioningRef.current = true;
      const floor = projectConfig.floors[selectedFloorIndex];
      const targetDhPos = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_POS : APT_DOLLHOUSE_POS;
      const targetDhLook = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_TARGET : APT_DOLLHOUSE_TARGET;

      if (controlsRef.current) {
        lookAtProxyRef.current.copy(controlsRef.current.target);
      }

      const tl = gsap.timeline({
        onComplete: () => {
          camera.position.copy(targetDhPos);
          lookAtProxyRef.current.copy(targetDhLook);
          camera.lookAt(targetDhLook);
          if (controlsRef.current) {
            controlsRef.current.target.copy(targetDhLook);
            controlsRef.current.update();
          }
          isTransitioningRef.current = false;
          setStage('DOLLHOUSE');
        },
      });

      tl.to(
        camera.position,
        {
          x: 8,
          y: floor.elevationY + 0.8,
          z: 18,
          duration: 1.45,
          ease: 'power3.inOut',
        },
        0.15
      );
      tl.to(
        lookAtProxyRef.current,
        {
          x: 0,
          y: floor.elevationY,
          z: 0,
          duration: 1.45,
          ease: 'power3.inOut',
        },
        0.15
      );
      return () => {
        tl.kill();
      };
    } else if (stage === 'DOLLHOUSE') {
      const targetPos = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_POS : APT_DOLLHOUSE_POS;
      const targetLook = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_TARGET : APT_DOLLHOUSE_TARGET;
      isTransitioningRef.current = true;
      gsap.to(camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 1.1,
        ease: 'power3.inOut',
        onComplete: () => {
          if (controlsRef.current) {
            controlsRef.current.target.copy(targetLook);
            controlsRef.current.update();
          }
          isTransitioningRef.current = false;
        },
      });
      if (controlsRef.current) {
        gsap.to(controlsRef.current.target, {
          x: targetLook.x,
          y: targetLook.y,
          z: targetLook.z,
          duration: 1.1,
          ease: 'power3.inOut',
          onUpdate: () => controlsRef.current?.update(),
        });
      }
    } else if (stage === 'WALKTHROUGH') {
      isTransitioningRef.current = true;
      const startT = useAppStore.getState().walkthroughProgress;
      smoothedProgressRef.current = startT;
      targetProgressRef.current = startT;

      if (walkMode === 'FREE') {
        const state = useAppStore.getState();
        const stop = aptConfig.stops[state.activeStopIndex];
        const [x,z] = state.startInLobby ? lobbyLandmarks.lobbyCenter :
          safeSpot(parsedApt, stop.position[0], stop.position[2], stop.roomId);
        camera.position.set(x, EYE_HEIGHT, z);
        if (state.startInLobby) camera.lookAt(parsedApt.entrance.cx, 1.45, parsedApt.entrance.cz);
        else camera.lookAt(...stop.target);
        freeEulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');
        targetEulerRef.current.copy(freeEulerRef.current);
        isTransitioningRef.current = false;
        return;
      }
      const entryPos = posCurve.getPoint(startT);
      const entryTgt = targetCurve.getPoint(startT);

      if (controlsRef.current) {
        lookAtProxyRef.current.copy(controlsRef.current.target);
      }

      gsap.to(camera.position, {
        x: entryPos.x,
        y: entryPos.y,
        z: entryPos.z,
        duration: 1.3,
        ease: 'power3.inOut',
        onComplete: () => {
          camera.lookAt(entryTgt);
          freeEulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');
          targetEulerRef.current.copy(freeEulerRef.current);
          isTransitioningRef.current = false;
        },
      });
      gsap.to(lookAtProxyRef.current, {
        x: entryTgt.x,
        y: entryTgt.y,
        z: entryTgt.z,
        duration: 1.3,
        ease: 'power3.inOut',
      });
    }
  }, [stage, dollhouseMode, selectedFloorIndex, isDebugMode, camera, posCurve, targetCurve, lobbyLandmarks, parsedApt.entrance, setStage]);

  // Reset View in Dollhouse
  useEffect(() => {
    if (resetViewTick === 0 || stage !== 'DOLLHOUSE') return;
    const targetPos = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_POS : APT_DOLLHOUSE_POS;
    const targetLook = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_TARGET : APT_DOLLHOUSE_TARGET;
    gsap.to(camera.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration: 0.9,
      ease: 'power2.out',
    });
    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: targetLook.x,
        y: targetLook.y,
        z: targetLook.z,
        duration: 0.9,
        ease: 'power2.out',
        onUpdate: () => controlsRef.current?.update(),
      });
    }
  }, [resetViewTick, stage, dollhouseMode, camera]);

  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tempTgt = useMemo(() => new THREE.Vector3(), []);
  const tempDir = useMemo(() => new THREE.Vector3(), []);
  const tempRight = useMemo(() => new THREE.Vector3(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame((_, delta) => {
    if (isDebugMode) return;

    if (stage === 'ZOOM_TO_FLOOR') {
      camera.lookAt(lookAtProxyRef.current);
      return;
    }

    if (stage === 'WALKTHROUGH') {
      if (isTransitioningRef.current) {
        if (walkMode === 'GUIDED') {
          camera.lookAt(lookAtProxyRef.current);
        } else {
          camera.quaternion.setFromEuler(freeEulerRef.current);
        }
      } else if (walkMode === 'FREE') {
        // --- TRUE FIRST-PERSON FREE WALK ENGINE (Smooth Damped Mouse Look) ---
        const lookLerp = Math.min(1, delta * 12);
        freeEulerRef.current.y = THREE.MathUtils.lerp(freeEulerRef.current.y, targetEulerRef.current.y, lookLerp);
        freeEulerRef.current.x = THREE.MathUtils.lerp(freeEulerRef.current.x, targetEulerRef.current.x, lookLerp);
        camera.quaternion.setFromEuler(freeEulerRef.current);

        const dpad = useAppStore.getState().dpadInput;
        const speed = (keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight'] ? 3.8 : 1.85) * Math.min(delta, .1);
        const yawEuler = new THREE.Euler(0, freeEulerRef.current.y, 0, 'YXZ');
        tempDir.set(0, 0, -1).applyEuler(yawEuler);
        tempRight.set(1, 0, 0).applyEuler(yawEuler);

        tempPos.set(0,0,0);
        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp'] || dpad.forward) {
          tempPos.addScaledVector(tempDir, speed);
        }
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown'] || dpad.backward) {
          tempPos.addScaledVector(tempDir, -speed);
        }
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight'] || dpad.right) {
          tempPos.addScaledVector(tempRight, speed);
        }
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft'] || dpad.left) {
          tempPos.addScaledVector(tempRight, -speed);
        }

        if (tempPos.lengthSq()) {
          const pos = camera.position;
          gsap.killTweensOf(pos);
          const steps = Math.ceil(speed / .06);
          tempPos.setLength(speed / steps);
          for (let i = 0; i < steps; i++) {
            if (canStand(parsedApt, pos.x + tempPos.x, pos.z)) pos.x += tempPos.x;
            if (canStand(parsedApt, pos.x, pos.z + tempPos.z)) pos.z += tempPos.z;
          }
        }

        // Compute stair elevation smoothly if walking on the Lobby Staircase!
        const ent = parsedApt.entrance;
        const dx = camera.position.x - ent.cx;
        const dz = camera.position.z - ent.cz;
        const cosR = Math.cos(-ent.lobbyRotY);
        const sinR = Math.sin(-ent.lobbyRotY);
        const lx = dx * cosR + dz * sinR;
        const lz = -dx * sinR + dz * cosR;

        let targetEyeY = EYE_HEIGHT;
        const sb = lobbyLandmarks.stairsLocalBox;
        if (lx >= sb.minX && lx <= sb.maxX && lz >= sb.minZ && lz <= sb.maxZ + 1.2) {
          const tStair = THREE.MathUtils.clamp((lz - sb.minZ) / (sb.maxZ - sb.minZ), 0, 1);
          targetEyeY = EYE_HEIGHT + tStair * 1.92;
        }
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetEyeY, Math.min(1, delta * 9));

        // Automatically open the apartment's walnut entrance door when you approach within 1.9m!
        const distToDoor = Math.hypot(dx, dz);
        const isOpen = useAppStore.getState().frontDoorOpen;
        if (distToDoor < 1.9 && !isOpen) {
          setFrontDoorOpen(true);
        }
      } else {
        // --- GUIDED TOUR SPLINE ENGINE ---
        const frameFactor = 1 - Math.pow(1 - 0.06, delta * 60);
        smoothedProgressRef.current = THREE.MathUtils.lerp(
          smoothedProgressRef.current,
          targetProgressRef.current,
          frameFactor
        );
        const t = THREE.MathUtils.clamp(smoothedProgressRef.current, 0, 1);

        posCurve.getPoint(t, tempPos);
        targetCurve.getPoint(t, tempTgt);
        camera.position.copy(tempPos);

        tempDir.subVectors(tempTgt, tempPos);
        const dist = tempDir.length();
        tempDir.normalize();
        tempRight.crossVectors(tempDir, worldUp).normalize();

        const maxOffsetRad = THREE.MathUtils.degToRad(4);
        tempDir.addScaledVector(tempRight, Math.sin(mouseRef.current.x * maxOffsetRad));
        tempDir.y += Math.sin(mouseRef.current.y * maxOffsetRad * 0.65);
        tempDir.normalize();

        lookAtProxyRef.current.copy(tempPos).addScaledVector(tempDir, dist);
        camera.lookAt(lookAtProxyRef.current);
      }

      // Live Mini-Map telemetry at ~20Hz
      telemetryClockRef.current += delta;
      if (telemetryClockRef.current > 0.05) {
        telemetryClockRef.current = 0;
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const yaw = Math.atan2(forward.x, forward.z);
        updateCameraTelemetry(camera.position.x, camera.position.z, yaw);
      }
    }
  });

  const orbitEnabled = (stage === 'HERO' || stage === 'DOLLHOUSE') && !isDebugMode;
  const minDist = stage === 'HERO' ? 18 : dollhouseMode === 'FLOOR' ? 12 : 5.5;
  const maxDist = stage === 'HERO' ? 185 : dollhouseMode === 'FLOOR' ? 75 : 22;
  const maxPolar = stage === 'HERO' ? Math.PI / 2.04 : Math.PI / 2.22;

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.06}
      minPolarAngle={0.18}
      maxPolarAngle={maxPolar}
      minDistance={minDist}
      maxDistance={maxDist}
      enablePan={true}
      panSpeed={0.8}
      rotateSpeed={0.75}
    />
  );
}
