import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import gsap from 'gsap';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export type PanoramaRoomId = 'lobby' | 'living' | 'kitchen' | 'bedroom' | 'loggia' | 'bathroom';

export interface PanoramaHotspot {
  id: string;
  label: string;
  /** Direction in spherical angles: yawDeg (0..360), pitchDeg (-40..10) */
  yawDeg: number;
  pitchDeg: number;
  targetRoom?: PanoramaRoomId;
  action?: 'OPEN_ELEVATOR' | 'STAIRS_UP' | 'STAIRS_DOWN';
}

export interface PanoramaRoomConfig {
  id: PanoramaRoomId;
  name: string;
  title: string;
  description: string;
  tags: string[];
  url: string;
  initialYawDeg: number;
  hotspots: PanoramaHotspot[];
}

export const PANORAMA_ROOMS: Record<PanoramaRoomId, PanoramaRoomConfig> = {
  lobby: {
    id: 'lobby',
    name: 'Lift & Pilləkən Hollu',
    title: 'Mərmər hol, liftlər və pilləkən',
    description:
      'Paslanmayan polad lift qapıları, iki marşlı daş pilləkən və qoz rəngli mənzil giriş qapısı.',
    tags: ['2 Lift', 'İki Marşlı Pilləkən', 'Təbii Mərmər'],
    url: './panoramas/lobby.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'to-living', label: 'Mənzilə Gir (Qapı)', yawDeg: 18, pitchDeg: -14, targetRoom: 'living' },
      { id: 'use-elevator', label: 'Liftə Min (Mərtəbə Seç)', yawDeg: -42, pitchDeg: -8, action: 'OPEN_ELEVATOR' },
      { id: 'stairs-up', label: '↑ Pilləkənlə Qalx', yawDeg: 85, pitchDeg: -10, action: 'STAIRS_UP' },
      { id: 'stairs-down', label: '↓ Pilləkənlə En', yawDeg: 112, pitchDeg: -16, action: 'STAIRS_DOWN' },
    ],
  },
  living: {
    id: 'living',
    name: 'Studiya · Qonaq Otağı',
    title: 'Palıd, bukle və gün işığı',
    description:
      'Bal rəngli palıd parket, yumşaq bukle divan, zeytun-yaşıl aksentlər və geniş pəncərələrdən süzülən təbii işıq.',
    tags: ['Bal Palıd', 'Bukle Parça', 'Qoz Mebel'],
    url: './panoramas/living.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'to-kitchen', label: 'Mətbəx & Yemək', yawDeg: -58, pitchDeg: -15, targetRoom: 'kitchen' },
      { id: 'to-loggia', label: 'Lociya & Balkon', yawDeg: 16, pitchDeg: -12, targetRoom: 'loggia' },
      { id: 'to-bedroom', label: 'Yataq Otağı', yawDeg: 115, pitchDeg: -15, targetRoom: 'bedroom' },
      { id: 'to-bathroom', label: 'Hamam (S/q)', yawDeg: 165, pitchDeg: -16, targetRoom: 'bathroom' },
      { id: 'to-lobby', label: 'Çıxış · Lift & Pilləkən', yawDeg: -148, pitchDeg: -15, targetRoom: 'lobby' },
    ],
  },
  kitchen: {
    id: 'kitchen',
    name: 'Mətbəx & Yemək Zonası',
    title: 'Ağ mat fasadlar və qoz rəflər',
    description:
      'LED işıqlı ağ mat mətbəx xətti, təbii daş stolüstü, quraşdırılmış soba və 4 nəfərlik palıd yemək masası.',
    tags: ['Ağ Mat Lak', 'LED İşıqlandırma', 'Palıd Masa'],
    url: './panoramas/kitchen.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'k-to-living', label: 'Qonaq Otağı', yawDeg: 145, pitchDeg: -15, targetRoom: 'living' },
      { id: 'k-to-loggia', label: 'Lociya', yawDeg: -22, pitchDeg: -14, targetRoom: 'loggia' },
      { id: 'k-to-bedroom', label: 'Yataq Otağı', yawDeg: -130, pitchDeg: -15, targetRoom: 'bedroom' },
    ],
  },
  loggia: {
    id: 'loggia',
    name: 'Açıq Lociya',
    title: 'Səhər günəşi və açıq hava',
    description:
      'Şüşə və tünd bürünc məhəccərli, açıq çöl keramoqranit döşəməli və rahat istirahət kreslolu şəxsi lociya.',
    tags: ['Açıq Lociya', 'Şüşə Məhəccər', 'Səhər İşığı'],
    url: './panoramas/loggia.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'l-to-living', label: 'Studiyaya Qayıt', yawDeg: 165, pitchDeg: -15, targetRoom: 'living' },
      { id: 'l-to-bedroom', label: 'Yataq Otağına Keç', yawDeg: -120, pitchDeg: -15, targetRoom: 'bedroom' },
    ],
  },
  bedroom: {
    id: 'bedroom',
    name: 'Yataq Otağı',
    title: 'Sakitlik və təbii materiallar',
    description:
      'Kətan örtüklü geniş çarpayı, zeytun-yaşıl pled, qoz tumbalar, tavana qədər minimalist qarderob və işıqlı pəncərə.',
    tags: ['Təbii Kətan', 'Tam Qarderob', 'Sakit Zona'],
    url: './panoramas/bedroom.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'b-to-living', label: 'Studiyaya Qayıt', yawDeg: -155, pitchDeg: -15, targetRoom: 'living' },
      { id: 'b-to-bathroom', label: 'Hamam (S/q)', yawDeg: 135, pitchDeg: -16, targetRoom: 'bathroom' },
      { id: 'b-to-loggia', label: 'Lociyaya Çıx', yawDeg: 20, pitchDeg: -14, targetRoom: 'loggia' },
    ],
  },
  bathroom: {
    id: 'bathroom',
    name: 'Hamam (S/q)',
    title: 'Travertin daş, işıq və su',
    description:
      'İsti boz travertin plitələr, arxa işıqlı güzgü, qoz moydadır, vanna və şüşə duş kabinası.',
    tags: ['Travertin Plitə', 'Arxa İşıqlı Güzgü', 'Duş & Vanna'],
    url: './panoramas/bathroom.jpg',
    initialYawDeg: 0,
    hotspots: [
      { id: 'ba-to-living', label: 'Studiyaya Qayıt', yawDeg: 170, pitchDeg: -15, targetRoom: 'living' },
      { id: 'ba-to-bedroom', label: 'Yataq Otağı', yawDeg: -125, pitchDeg: -15, targetRoom: 'bedroom' },
      { id: 'ba-to-lobby', label: 'Çıxış · Lift & Pilləkən', yawDeg: 115, pitchDeg: -15, targetRoom: 'lobby' },
    ],
  },
};

function sphericalToCartesian(yawDeg: number, pitchDeg: number, radius: number): [number, number, number] {
  const yaw = THREE.MathUtils.degToRad(yawDeg);
  const pitch = THREE.MathUtils.degToRad(pitchDeg);
  const x = radius * Math.cos(pitch) * Math.sin(yaw);
  const y = radius * Math.sin(pitch);
  const z = -radius * Math.cos(pitch) * Math.cos(yaw);
  return [x, y, z];
}

/**
 * TRUE 360° Photorealistic Interactive Matterport Sphere Engine
 * Full 360° horizontal + vertical smooth mouse drag, smooth scroll zoom,
 * and Matterport dolly-zoom transitions between photorealistic 360° rooms!
 */
export function PanoramaWalkthrough() {
  const { camera, gl } = useThree();
  const activePanoramaRoom = useAppStore((s) => s.activePanoramaRoom);
  const setActivePanoramaRoom = useAppStore((s) => s.setActivePanoramaRoom);
  const setElevatorPanelOpen = useAppStore((s) => s.setElevatorPanelOpen);
  const stepStairsFloor = useAppStore((s) => s.stepStairsFloor);
  const updateCameraTelemetry = useAppStore((s) => s.updateCameraTelemetry);

  const room = PANORAMA_ROOMS[activePanoramaRoom];
  const [displayedRoom, setDisplayedRoom] = useState<PanoramaRoomId>(activePanoramaRoom);

  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const targetEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const targetFovRef = useRef(68);
  const draggingRef = useRef(false);
  const telemetryClockRef = useRef(0);

  // Preload all 6 360° equirectangular panorama textures for instant zero-lag room transitions
  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const map: Partial<Record<PanoramaRoomId, THREE.Texture>> = {};
    (Object.keys(PANORAMA_ROOMS) as PanoramaRoomId[]).forEach((id) => {
      const tex = loader.load(PANORAMA_ROOMS[id].url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      map[id] = tex;
    });
    return map;
  }, []);

  // Place camera cleanly at sphere center [0, 0, 0] & animate Matterport dolly-zoom transition on room switch
  useEffect(() => {
    camera.position.set(0, 0, 0);
    if (displayedRoom === activePanoramaRoom) return;

    // Matterport-style forward zoom-in -> swap panorama -> settle smoothly!
    const tl = gsap.timeline();
    tl.to(targetFovRef, {
      current: 44,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        setDisplayedRoom(activePanoramaRoom);
        const initYaw = THREE.MathUtils.degToRad(PANORAMA_ROOMS[activePanoramaRoom].initialYawDeg);
        eulerRef.current.set(0, initYaw, 0, 'YXZ');
        targetEulerRef.current.set(0, initYaw, 0, 'YXZ');
      },
    });
    tl.to(targetFovRef, {
      current: 68,
      duration: 0.45,
      ease: 'power2.out',
    });
    return () => {
      tl.kill();
    };
  }, [activePanoramaRoom, displayedRoom, camera]);

  // Smooth 360° Mouse Drag Look & Wheel Zoom (Matterport feel)
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) draggingRef.current = true;
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      targetEulerRef.current.y += e.movementX * 0.0042;
      targetEulerRef.current.x = THREE.MathUtils.clamp(
        targetEulerRef.current.x + e.movementY * 0.0038,
        -Math.PI / 2.35,
        Math.PI / 2.35
      );
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetFovRef.current = THREE.MathUtils.clamp(targetFovRef.current + e.deltaY * 0.035, 36, 84);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl.domElement]);

  // Smoothly interpolate camera rotation & FOV every frame at 60fps
  useFrame((_, delta) => {
    camera.position.set(0, 0, 0);
    const lerpF = Math.min(1, delta * 10);
    eulerRef.current.y = THREE.MathUtils.lerp(eulerRef.current.y, targetEulerRef.current.y, lerpF);
    eulerRef.current.x = THREE.MathUtils.lerp(eulerRef.current.x, targetEulerRef.current.x, lerpF);
    camera.quaternion.setFromEuler(eulerRef.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - targetFovRef.current) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFovRef.current, lerpF);
        camera.updateProjectionMatrix();
      }
    }

    // Sync yaw rotation with 2D SVG Mini-Map FOV cone
    telemetryClockRef.current += delta;
    if (telemetryClockRef.current > 0.05) {
      telemetryClockRef.current = 0;
      const roomMiniCoords: Record<PanoramaRoomId, [number, number]> = {
        lobby: [-3.2, 4.1],
        living: [1.5, -1.6],
        kitchen: [1.8, 0.7],
        loggia: [-2.2, -4.1],
        bedroom: [1.4, 3.4],
        bathroom: [-2.8, 1.5],
      };
      const [mx, mz] = roomMiniCoords[displayedRoom];
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const yaw = Math.atan2(forward.x, forward.z);
      updateCameraTelemetry(mx, mz, yaw);
    }
  });

  const currentTex = textures[displayedRoom];
  const currentConfig = PANORAMA_ROOMS[displayedRoom];

  const handleHotspot = (hs: PanoramaHotspot) => {
    if (hs.targetRoom) {
      setActivePanoramaRoom(hs.targetRoom);
    } else if (hs.action === 'OPEN_ELEVATOR') {
      setElevatorPanelOpen(true);
    } else if (hs.action === 'STAIRS_UP') {
      stepStairsFloor(1);
    } else if (hs.action === 'STAIRS_DOWN') {
      stepStairsFloor(-1);
    }
  };

  return (
    <group>
      {/* 360° Equirectangular Photorealistic Panorama Sphere */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[45, 64, 48]} />
        <meshBasicMaterial
          ref={matRef}
          map={currentTex}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>

      {/* 3D Matterport Portal Rings floating at real spatial directions inside the 360° sphere */}
      {currentConfig.hotspots.map((hs) => {
        const pos = sphericalToCartesian(hs.yawDeg, hs.pitchDeg, 12);
        return (
          <Html key={hs.id} position={pos} center zIndexRange={[10, 0]}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleHotspot(hs);
              }}
              className="group flex items-center gap-2 whitespace-nowrap rounded-full bg-white/92 hover:bg-[#1F1F22] text-[#1F1F22] hover:text-white border border-black/15 px-3.5 py-2 text-xs font-semibold shadow-2xl backdrop-blur-md transition-all hover:scale-105 cursor-pointer"
            >
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="hotspot-ring absolute inline-flex h-full w-full rounded-full bg-[#BD8E45]/75" />
                <Sparkles className="relative w-3 h-3 text-[#BD8E45]" />
              </span>
              <span>{hs.label}</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </Html>
        );
      })}
    </group>
  );
}
