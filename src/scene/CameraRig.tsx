import { useLayoutEffect, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { projectConfig } from '../config/projectConfig';
import { ExteriorPreset, useAppStore } from '../store/useAppStore';
import { getParsedApartment, canStand, safeSpot, roomRoute } from '../utils/planGeometry';
import {useHall} from './useHall';

const EXTERIOR_PRESETS: Record<ExteriorPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  OVERVIEW: { pos: [54, 34, 72], target: [0, 22, 0] },
  STREET: { pos: [34, 7.5, 42], target: [0, 18, 0] },
  COURTYARD: { pos: [-26, 20, -62], target: [0, 14, -14] },
  AERIAL: { pos: [82, 74, 96], target: [0, 10, -18] },
};

const FLOOR_DOLLHOUSE_POS = new THREE.Vector3(0, 26, 19);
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

  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const walkthroughProgress = useAppStore((s) => s.walkthroughProgress);
  const walkTargetRequest = useAppStore((s) => s.walkTargetRequest);
  const resetViewTick = useAppStore((s) => s.resetViewTick);
  const isDebugMode = useAppStore((s) => s.isDebugMode);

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
  const lobbyLandmarks=useHall();
  const parsedApt=useMemo(()=>({...getParsedApartment(selectedDesign),hallContains:lobbyLandmarks.contains}),[selectedDesign,lobbyLandmarks]);
  const scroll=useRef(new THREE.Vector2());
  const route=useRef<gsap.core.Timeline|null>(null);
  const held=useRef(0);
  const entering=useAppStore(s=>s.entering);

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
    let pointer = -1, lastX = 0, lastY = 0, downX=0, downY=0;
    const onMove = (e: PointerEvent) => {
      if (isDraggingRef.current && pointer !== e.pointerId) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);

      if (isDraggingRef.current && stage === 'WALKTHROUGH' && walkMode === 'FREE' && !isDebugMode) {
        if(performance.now()-held.current<340&&Math.hypot(e.clientX-downX,e.clientY-downY)>6)held.current=0;
        route.current?.kill();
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
        downX=e.clientX; downY=e.clientY;
        held.current=performance.now();
        mouseRef.current.x=2*e.clientX/window.innerWidth-1;
        pointer = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        isDraggingRef.current = true;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      held.current=0;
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

    const clearKeys = () => { keysRef.current = {}; held.current=0; isDraggingRef.current=false; scroll.current.set(0,0); };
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
        const scale=e.deltaMode===1?.095:e.deltaMode===2?.65:.005;
        scroll.current.x+=e.deltaX*scale;
        scroll.current.y-=e.deltaY*scale;
        scroll.current.clampLength(0,1.25);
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
    route.current?.kill();
    scroll.current.set(0,0);
    if (!walkTargetRequest || stage !== 'WALKTHROUGH' || isDebugMode) return;
    const { x, z, lookX, lookZ } = walkTargetRequest;
    const pos = camera.position;
    gsap.killTweensOf(pos);
    isTransitioningRef.current = false;
    if (lookX !== undefined && lookZ !== undefined) {
      const [px, pz] = safeSpot(parsedApt, x, z);
      const path=roomRoute(parsedApt,[pos.x,pos.z],[px,pz]);
      if(!path.length)return;
      const timeline=gsap.timeline();
      route.current=timeline;
      const face=(dx:number,dz:number)=>{
        const angle=Math.atan2(-dx,-dz)-targetEulerRef.current.y;
        targetEulerRef.current.y+=Math.atan2(Math.sin(angle),Math.cos(angle));
        targetEulerRef.current.x=-.1;
      };
      let sx=pos.x,sz=pos.z;
      for(const [tx,tz] of path){
        const dx=tx-sx,dz=tz-sz,len=Math.hypot(dx,dz);
        timeline.to(pos,{x:tx,z:tz,duration:len/2.7,ease:'none',onStart:()=>{if(len>.7)face(dx,dz)}});
        sx=tx;sz=tz;
      }
      timeline.call(()=>face(lookX-px,lookZ-pz));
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

  useLayoutEffect(() => {
    if (isDebugMode) return;
    if (controlsRef.current) gsap.killTweensOf(controlsRef.current.target);
    route.current?.kill();
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookAtProxyRef.current);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = stage === 'WALKTHROUGH' ? 67 : 42;
      camera.near = stage === 'WALKTHROUGH' ? .045 : .2;
      camera.updateProjectionMatrix();
    }
    if (stage === 'HERO') {
      const preset = EXTERIOR_PRESETS[exteriorPreset];
      camera.position.set(...preset.pos);
      camera.lookAt(...preset.target);
      if (controlsRef.current) {
        controlsRef.current.target.set(...preset.target);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    } else if (stage === 'DOLLHOUSE') {
      const targetPos = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_POS : APT_DOLLHOUSE_POS;
      const targetLook = dollhouseMode === 'FLOOR' ? FLOOR_DOLLHOUSE_TARGET : APT_DOLLHOUSE_TARGET;
      camera.position.copy(targetPos);
      camera.lookAt(targetLook);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLook);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    } else if (stage === 'WALKTHROUGH') {
      isTransitioningRef.current = true;
      const startT = useAppStore.getState().walkthroughProgress;
      smoothedProgressRef.current = startT;
      targetProgressRef.current = startT;

      if (walkMode === 'FREE') {
        const state = useAppStore.getState();
        const stop = aptConfig.stops[state.activeStopIndex];
        const [x,z] = entering ? safeSpot(parsedApt,...lobbyLandmarks.insideHall) : state.startInLobby ? lobbyLandmarks.lobbyCenter :
          safeSpot(parsedApt, stop.position[0], stop.position[2], stop.roomId);
        camera.position.set(x, EYE_HEIGHT, z);
        if(entering){
          const ent=parsedApt.entrance;
          camera.lookAt(x-ent.outX,1.45,z-ent.outZ);
          camera.position.set(ent.cx+ent.outX*.42,EYE_HEIGHT,ent.cz+ent.outZ*.42);
          gsap.to(camera.position,{x,z,duration:.58,ease:'power1.out'});
        }else if(state.startInLobby){
          const [tx,tz]=lobbyLandmarks.world(0,0);
          camera.lookAt(tx,1.45,tz);
        }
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
  }, [stage, entering, dollhouseMode, isDebugMode, camera, posCurve, targetCurve, lobbyLandmarks, parsedApt.entrance]);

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

    if (stage === 'WALKTHROUGH') {
      if (isTransitioningRef.current) {
        if (walkMode === 'GUIDED') {
          camera.lookAt(lookAtProxyRef.current);
        } else {
          camera.quaternion.setFromEuler(freeEulerRef.current);
        }
      } else if (walkMode === 'FREE') {
        // --- TRUE FIRST-PERSON FREE WALK ENGINE (Smooth Damped Mouse Look) ---
        const lookLerp = 1-Math.exp(-8*delta);
        freeEulerRef.current.y = THREE.MathUtils.lerp(freeEulerRef.current.y, targetEulerRef.current.y, lookLerp);
        freeEulerRef.current.x = THREE.MathUtils.lerp(freeEulerRef.current.x, targetEulerRef.current.x, lookLerp);
        camera.quaternion.setFromEuler(freeEulerRef.current);

        const dpad = useAppStore.getState().dpadInput;
        const speed = (keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight'] ? 3.8 : 1.85) * Math.min(delta, .1);
        const yaw=freeEulerRef.current.y;
        tempDir.set(-Math.sin(yaw),0,-Math.cos(yaw));
        tempRight.set(-tempDir.z,0,tempDir.x);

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

        if(held.current&&performance.now()-held.current>340&&isDraggingRef.current){
          tempPos.addScaledVector(tempDir,speed);
          tempPos.addScaledVector(tempRight,mouseRef.current.x*speed*.85);
        }
        tempPos.clampLength(0,speed);
        if(scroll.current.lengthSq()>.000001){
          const amount=1-Math.exp(-10*Math.min(.06,delta));
          tempPos.addScaledVector(tempRight,scroll.current.x*amount);
          tempPos.addScaledVector(tempDir,scroll.current.y*amount);
          scroll.current.multiplyScalar(1-amount);
        }
        if (tempPos.lengthSq()) {
          const pos = camera.position;
          if (route.current) {
            route.current.kill();
            route.current=null;
          }
          if (gsap.isTweening(pos)) gsap.killTweensOf(pos);
          const steps = Math.ceil(tempPos.length() / .06);
          tempPos.divideScalar(steps);
          for (let i = 0; i < steps; i++) {
            if (canStand(parsedApt, pos.x + tempPos.x, pos.z)) pos.x += tempPos.x;
            if (canStand(parsedApt, pos.x, pos.z + tempPos.z)) pos.z += tempPos.z;
          }
        }

        // Compute stair elevation smoothly if walking on the Lobby Staircase!
        const ent = parsedApt.entrance;
        const dx = camera.position.x - ent.cx;
        const dz = camera.position.z - ent.cz;
        const [hx,hz]=lobbyLandmarks.local(camera.position.x,camera.position.z);
        const lx=lobbyLandmarks.core-hx;
        const targetEyeY=EYE_HEIGHT+(lx>1.3&&lx<3.1&&hz>-5.6?THREE.MathUtils.clamp((-hz-1.32)/3.36,0,1)*1.92:0);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetEyeY, Math.min(1, delta * 9));

        // Automatically open the apartment's walnut entrance door when you approach within 1.9m!
        const distToDoor = Math.hypot(dx, dz);
        const isOpen = useAppStore.getState().frontDoorOpen;
        if(distToDoor>2.35&&isOpen)setFrontDoorOpen(false);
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
        const forward = tempDir.set(0,0,-1).applyQuaternion(camera.quaternion);
        const yaw = Math.atan2(forward.x, forward.z);
        const prev=useAppStore.getState().cameraTelemetry;
        if(Math.abs(prev.x-camera.position.x)+Math.abs(prev.z-camera.position.z)+Math.abs(prev.yaw-yaw)>.001)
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
