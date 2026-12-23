import { Component, ReactNode, Suspense, useLayoutEffect, useState, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, N8AO } from '@react-three/postprocessing';
import { useAppStore } from '../store/useAppStore';
import { ApartmentCutaway } from './ApartmentCutaway';
import { FullFloorCutaway } from './FullFloorCutaway';
import { PanoramaWalkthrough } from './PanoramaWalkthrough';
import { CameraRig } from './CameraRig';
import { DebugCalibratorScene } from './DebugCalibrator';

import { SumqayitView } from './SumqayitView';

const DOLLHOUSE_BG = new THREE.Color('#e8e6e1');

function DynamicSceneBackground() {
  const stage = useAppStore((s) => s.stage);
  const { scene } = useThree();

  useLayoutEffect(() => {
    if (stage === 'DOLLHOUSE') {
      scene.background = DOLLHOUSE_BG;
    }
  }, [stage, scene]);

  return null;
}

// Only the architecture and fixed furniture cast sun shadows in free walk.
// Refresh when the scene changes or async furniture finishes loading.
function ApartmentSun({walk}: {walk:boolean}) {
  const light = useRef<THREE.DirectionalLight>(null);
  const active = useProgress(s => s.active);
  useLayoutEffect(() => {
    if (light.current) light.current.shadow.needsUpdate = true;
  }, [active, walk]);
  return <directionalLight ref={light} position={[11,14,-9]}
    intensity={walk ? 1.04 : 1.95} color="#FFE2BA" castShadow
    shadow-autoUpdate={!walk} shadow-mapSize={[1536,1536]}
    shadow-camera-left={-11} shadow-camera-right={11}
    shadow-camera-top={11} shadow-camera-bottom={-11} shadow-bias={-.00025}
  />;
}

// Downgrade after sustained slow frames, never on a single loading spike.
// Keep the choice for this canvas to avoid reallocating render targets mid-walk.
function useWalkBudget(walking: boolean) {
  const gl = useThree(s => s.gl);
  const { width, height } = useThree(s => s.size);
  const setDpr = useThree(s => s.setDpr);
  const [lean, setLean] = useState(() => {
    const ctx = gl.getContext();
    const info = ctx.getExtension('WEBGL_debug_renderer_info');
    return !!info && /swiftshader|llvmpipe|software rasterizer/i.test(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL));
  });
  const samples = useRef({ frames: 0, slow: 0 });
  useLayoutEffect(() => {
    samples.current = { frames: 0, slow: 0 };
    const budget = walking && lean ? 850000 : 1550000;
    const native = Math.min(window.devicePixelRatio, 1.25);
    setDpr(Math.min(native, Math.max(.55, Math.sqrt(budget / Math.max(1, width * height)))));
  }, [width, height, setDpr, walking, lean]);
  useFrame((_, dt) => {
    if (!walking || lean || document.hidden || dt > .5) return;
    const sample = samples.current;
    if (++sample.frames <= 10) return;
    if (dt > .036) sample.slow++;
    if (sample.frames === 40) {
      if (sample.slow >= 22) setLean(true);
      sample.frames = 10;
      sample.slow = 0;
    }
  });
}

function SceneContent() {
  const stage = useAppStore((s) => s.stage);
  const dollhouseMode = useAppStore((s) => s.dollhouseMode);
  const walkMode = useAppStore((s) => s.walkMode);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const isDebugMode = useAppStore((s) => s.isDebugMode);

  const showFullFloor = stage === 'DOLLHOUSE' && dollhouseMode === 'FLOOR';
  const showPanorama = stage === 'WALKTHROUGH' && walkMode === 'PANORAMA';
  const showApartment =
    (stage === 'DOLLHOUSE' && dollhouseMode === 'APARTMENT') ||
    (stage === 'WALKTHROUGH' && walkMode !== 'PANORAMA');
  useWalkBudget(showApartment && stage === 'WALKTHROUGH');
  const useSkyBackground = (stage === 'WALKTHROUGH' && !showPanorama);

  return (
    <>
      <DynamicSceneBackground />

      {/* REAL 360° Local Poly Haven Partly-Cloudy Sky HDRI (Zero CDN, instant photorealistic clouds & IBL!) */}
      <Environment
        files="./hdri/sky.hdr"
        background={useSkyBackground}
        backgroundBlurriness={stage === 'WALKTHROUGH' ? 0.02 : 0}
        environmentIntensity={stage === 'WALKTHROUGH' ? 0.52 : 0.6}
      />

      {/* STAGE 3A: FULL FLOOR CUTAWAY (A BLOK + B BLOK + 4 ELEVATORS + 2 STAIRCASES) */}
      {showFullFloor && (
        <>
          <ambientLight intensity={0.55} color="#FFFDF9" />
          <hemisphereLight args={['#FFFFFF', '#D8CEC0', 0.75]} />
          <directionalLight
            position={[24, 38, 22]}
            intensity={1.95}
            color="#FFF5E8"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-36}
            shadow-camera-right={36}
            shadow-camera-top={24}
            shadow-camera-bottom={-24}
            shadow-bias={-0.0003}
          />
          <FullFloorCutaway />
          <ContactShadows frames={1} resolution={256}
            position={[0, -0.37, 0]}
            opacity={0.4}
            scale={72}
            blur={2.2}
            far={8}
            color="#3C362E"
          />
        </>
      )}

      {/* STAGE 3B & 4: PHOTOREALISTIC FURNISHED APARTMENT CUTAWAY & FIRST-PERSON WALKTHROUGH */}
      {showApartment && (
        <>
          {stage === 'WALKTHROUGH' && <SumqayitView />}
          <ambientLight intensity={0.36} color="#FFF4E6" />
          <hemisphereLight
            args={['#E8F1FA', '#A89176', stage === 'DOLLHOUSE' ? 0.65 : 0.42]}
          />
          <ApartmentSun key={selectedDesign} walk={stage==='WALKTHROUGH'} />
          <directionalLight position={[-8, 9, 8]} intensity={0.32} color="#C4D9F2" />

          <ApartmentCutaway />

          {stage === 'DOLLHOUSE' && (
            <ContactShadows
              key={selectedDesign}
              frames={1}
              resolution={256}
              position={[0, -0.25, 0]}
              opacity={0.45}
              scale={20}
              blur={2.0}
              far={6}
              color="#3C362E"
            />
          )}
        </>
      )}

      {/* STAGE 4A: TRUE 360° PHOTOREALISTIC INTERACTIVE MATTERPORT PANORAMA SPHERE */}
      {showPanorama && <PanoramaWalkthrough />}

      {!showPanorama && <CameraRig />}
      {isDebugMode && <DebugCalibratorScene />}

      {/* Real-time N8AO Architectural Shadows + Warm Subtle Bloom in Walkthrough (skip heavy N8AO in Dollhouse for instant transitions!) */}
      {showApartment && stage === 'WALKTHROUGH' && (
        <EffectComposer multisampling={0}>
          <N8AO halfRes aoRadius={0.48} intensity={2.8} distanceFalloff={1.1} quality="performance" />
          <Bloom mipmapBlur luminanceThreshold={1.15} intensity={0.13} radius={0.48} />
        </EffectComposer>
      )}
    </>
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'WebGL error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#161618] text-white p-6 text-center">
          <p className="text-sm font-medium text-[#D4A95E] mb-2">3D Renderer Error</p>
          <p className="text-xs text-white/70 max-w-md">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

// The second frame confirms that the renderer has submitted the first scene frame.
function SceneReady({onReady}: {onReady: () => void}) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 2) onReady();
  });
  return null;
}

function LoadingScreen({waiting}: {waiting: boolean}) {
  const active = useProgress(s => s.active);
  // Ignore hover, camera telemetry and continuous movement within a room.
  const sceneKey = useAppStore(s => {
    if (s.stage === 'HERO') return s.stage + s.exteriorPreset;
    if (s.stage === 'DOLLHOUSE') return s.dollhouseMode === 'FLOOR'
      ? 'floor-' + s.block : 'plan-' + s.selectedDesign + s.visualQuality;
    return [s.stage, s.walkMode, s.walkthroughPhotoMode, s.selectedDesign,
      s.selectedFlatLabel, s.walkMode === 'PANORAMA' ? s.activePanoramaRoom : ''].join('/');
  });
  const [visible, setVisible] = useState(true);
  useLayoutEffect(() => {
    setVisible(true);
    if (active || waiting) return;
    let frame = 0;
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setVisible(false));
      });
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [sceneKey, active, waiting]);

  return (
    <div role="status" aria-hidden={!(visible || waiting)}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#191816] text-white motion-reduce:transition-none ${visible || waiting ? 'opacity-100 transition-none' : 'pointer-events-none opacity-0 transition-opacity duration-300'}`}>
      <svg width="44" height="76" viewBox="2 3 122 212" className="mb-6 opacity-90" aria-label="SİNPAŞ S">
        <path
          fill="#D4A95E"
          d="M4 52 L122 5 L122 59 L46 90 L122 112 L122 166 L4 213 L4 159 L78 129 L14 119 Q3 116 4 103 Z"
        />
      </svg>
      <p className="font-brand text-xs tracking-[0.35em] text-white/80 uppercase mb-5">
        SİNPAŞ S
      </p>
      <div className="w-40 h-px bg-white/15 overflow-hidden">
        <div className="scene-loading-bar h-full w-1/2 bg-[#D4A95E]" />
      </div>
      <p className="mt-4 text-xs tracking-widest text-white/75">Yüklənir…</p>
    </div>
  );
}

export function Experience() {
  const covered = useAppStore(s => s.stage === 'HERO' || s.stage === 'ZOOM_TO_FLOOR' ||
    (s.stage === 'DOLLHOUSE' && s.dollhouseMode === 'APARTMENT' && s.visualQuality === 'PHOTOREAL') ||
    (s.stage === 'WALKTHROUGH' && s.walkthroughPhotoMode));
  const plan = useAppStore(s => {
    if (s.stage === 'WALKTHROUGH') return ['walk', s.walkMode, s.block, s.selectedDesign, s.selectedFlatLabel].join('/');
    if (s.stage === 'DOLLHOUSE') return [s.currentFloorNumber, s.block, s.dollhouseMode, s.selectedDesign].join('/');
    return '';
  });
  const [ready, setReady] = useState('');
  useLayoutEffect(() => {
    if (covered || !plan) setReady('');
  }, [covered, plan]);
  const waiting = !covered && !!plan && ready !== plan;
  return <>
    <LoadingScreen waiting={waiting} />
    <div className="fixed inset-0 w-full h-full" style={{visibility: covered || waiting ? 'hidden' : 'visible'}}>
      <CanvasErrorBoundary>
        <Canvas
          frameloop={covered ? 'never' : 'always'}
          shadows
          dpr={1}
          camera={{ fov: 42, near: 0.2, far: 600, position: [54, 34, 72] }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            {/* Never leave a renderable exterior behind the landing photo. */}
            {!covered && <>
              <SceneContent />
              {waiting && <SceneReady key={plan} onReady={() => setReady(plan)} />}
            </>}
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  </>;
}
