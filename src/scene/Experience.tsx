import { Component, ReactNode, Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, N8AO } from '@react-three/postprocessing';
import { useAppStore } from '../store/useAppStore';
import { BuildingExterior } from './BuildingExterior';
import { ApartmentCutaway } from './ApartmentCutaway';
import { FullFloorCutaway } from './FullFloorCutaway';
import { PanoramaWalkthrough } from './PanoramaWalkthrough';
import { CameraRig } from './CameraRig';
import { DebugCalibratorScene } from './DebugCalibrator';

import { SumqayitView } from './SumqayitView';

function DynamicSceneBackground() {
  const stage = useAppStore((s) => s.stage);
  const bgColorRef = useRef(new THREE.Color('#e8e6e1'));

  useFrame(({ scene }, delta) => {
    if (stage === 'DOLLHOUSE') {
      bgColorRef.current.lerp(new THREE.Color('#e8e6e1'), Math.min(1, delta * 4));
      scene.background = bgColorRef.current;
    }
  });

  return null;
}

function SceneContent() {
  const stage = useAppStore((s) => s.stage);
  const dollhouseMode = useAppStore((s) => s.dollhouseMode);
  const walkMode = useAppStore((s) => s.walkMode);
  const isDebugMode = useAppStore((s) => s.isDebugMode);

  const showBuilding = stage === 'HERO' || stage === 'ZOOM_TO_FLOOR';
  const showFullFloor = stage === 'DOLLHOUSE' && dollhouseMode === 'FLOOR';
  const showPanorama = stage === 'WALKTHROUGH' && walkMode === 'PANORAMA';
  const showApartment =
    (stage === 'DOLLHOUSE' && dollhouseMode === 'APARTMENT') ||
    (stage === 'WALKTHROUGH' && walkMode !== 'PANORAMA');
  const useSkyBackground = showBuilding || (stage === 'WALKTHROUGH' && !showPanorama);

  return (
    <>
      <DynamicSceneBackground />

      {/* REAL 360° Local Poly Haven Partly-Cloudy Sky HDRI (Zero CDN, instant photorealistic clouds & IBL!) */}
      <Environment
        files="./hdri/sky.hdr"
        background={useSkyBackground}
        backgroundBlurriness={stage === 'WALKTHROUGH' ? 0.02 : 0}
        environmentIntensity={showBuilding ? 0.85 : stage === 'WALKTHROUGH' ? 0.52 : 0.6}
      />

      {/* STAGE 1 & 2: SUNLIT EXTERIOR COMPLEX + CITY + CASPIAN SEA */}
      {showBuilding && (
        <>
          <fog attach="fog" args={['#DCE7F2', 155, 360]} />
          <ambientLight intensity={0.38} color="#F2F7FF" />
          <hemisphereLight args={['#C4DDF7', '#8E8577', 0.65]} />
          <directionalLight
            position={[78, 96, 68]}
            intensity={2.65}
            color="#FFF5E6"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-95}
            shadow-camera-right={95}
            shadow-camera-top={95}
            shadow-camera-bottom={-35}
            shadow-camera-far={280}
            shadow-bias={-0.0003}
          />
          <BuildingExterior />
        </>
      )}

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
            shadow-mapSize={[2048, 2048]}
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
          {/* Warm golden-hour sunlight streaming through windows for Architectural Digest contrast */}
          <directionalLight
            position={[11, 14, -9]}
            intensity={stage === 'DOLLHOUSE' ? 1.95 : 1.04}
            color="#FFE2BA"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-11}
            shadow-camera-right={11}
            shadow-camera-top={11}
            shadow-camera-bottom={-11}
            shadow-bias={-0.00025}
          />
          <directionalLight position={[-8, 9, 8]} intensity={0.32} color="#C4D9F2" />

          <ApartmentCutaway />

          {stage === 'DOLLHOUSE' && (
            <ContactShadows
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

      {showBuilding && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.18} intensity={0.34} radius={0.58} />
        </EffectComposer>
      )}

      {/* Real-time N8AO Architectural Shadows + Warm Subtle Bloom on Concealed LED Coves & Lamps! */}
      {showApartment && (
        <EffectComposer multisampling={2}>
          <N8AO aoRadius={0.48} intensity={3.2} distanceFalloff={1.1} quality="medium" />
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

export function LoadingScreen() {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#12141A] transition-opacity duration-500">
      <svg width="44" height="76" viewBox="2 3 122 212" className="mb-6 opacity-90" aria-label="SİNPAŞ S">
        <path
          fill="#D4A95E"
          d="M4 52 L122 5 L122 59 L46 90 L122 112 L122 166 L4 213 L4 159 L78 129 L14 119 Q3 116 4 103 Z"
        />
      </svg>
      <p className="font-brand text-xs tracking-[0.35em] text-white/80 uppercase mb-5">
        SİNPAŞ S
      </p>
      <div className="w-48 h-[1px] bg-white/15 overflow-hidden">
        <div
          className="h-full bg-[#D4A95E] transition-all duration-300"
          style={{ width: `${Math.max(12, Math.round(progress))}%` }}
        />
      </div>
      <p className="mt-3 text-[10px] tracking-[0.2em] text-white/45 uppercase">
        Loading 3D Experience · {Math.round(progress)}%
      </p>
    </div>
  );
}

export function Experience() {
  const photos = useAppStore(s => s.stage === 'WALKTHROUGH' && s.walkthroughPhotoMode);
  if (photos) return null;
  return (
    <div className="fixed inset-0 w-full h-full">
      <CanvasErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ fov: 42, near: 0.2, far: 600, position: [54, 34, 72] }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <SceneContent />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
      <LoadingScreen />
    </div>
  );
}
