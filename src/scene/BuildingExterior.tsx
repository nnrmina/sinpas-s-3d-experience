import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';
import { getRealPBRAssets } from '../utils/pbrAssets';

useGLTF.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

function ExternalBuildingGLB({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/**
 * Generates a realistic sunlit architectural glass + interior depth + window mullion texture
 * matching Sinpaş S exterior renders (hero-1600.jpg, p01, p02, fasad-detal.jpg)
 */
function createFacadeBayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Recessed warm bronze-brown spandrel background (#5B4B3F)
  ctx.fillStyle = '#56473C';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal bronze panel reveal lines
  ctx.fillStyle = '#3E332B';
  ctx.fillRect(0, 248, 512, 16);
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 500, 512, 12);

  // Two tall floor-to-ceiling window panes side by side (upper + lower floor in a 2-storey module)
  const drawWindow = (x: number, y: number, w: number, h: number) => {
    // Dark anthracite outer frame
    ctx.fillStyle = '#1E2126';
    ctx.fillRect(x, y, w, h);

    // Sky-reflecting glass gradient (bright azure-slate top to deeper reflection below)
    const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    grad.addColorStop(0, '#6F88A8');
    grad.addColorStop(0.35, '#4A617E');
    grad.addColorStop(0.7, '#2E3B4E');
    grad.addColorStop(1, '#3C4859');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 7, y + 7, w - 14, h - 14);

    // Subtle interior curtain / room depth reflection
    ctx.fillStyle = 'rgba(235, 224, 208, 0.16)';
    ctx.fillRect(x + 12, y + 12, (w - 24) * 0.28, h - 24);

    // Diagonal sunlight specular reflection streak
    ctx.fillStyle = 'rgba(220, 238, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 10);
    ctx.lineTo(x + w * 0.65, y + 10);
    ctx.lineTo(x + w * 0.22, y + h - 10);
    ctx.lineTo(x + 10, y + h - 10);
    ctx.closePath();
    ctx.fill();

    // Inner vertical transom & horizontal rail
    ctx.fillStyle = '#1C1F24';
    ctx.fillRect(x + w * 0.56, y + 6, 5, h - 12);
    ctx.fillRect(x + 6, y + h * 0.68, w - 12, 4);

    // French balcony dark metal vertical bars at bottom third
    ctx.fillStyle = 'rgba(24, 26, 30, 0.72)';
    ctx.fillRect(x + 6, y + h * 0.68, w - 12, 5);
    for (let bx = x + 16; bx < x + w - 12; bx += 14) {
      ctx.fillRect(bx, y + h * 0.68, 2, h * 0.3);
    }
  };

  // Top floor windows (2 tall windows per module bay)
  drawWindow(28, 22, 206, 214);
  drawWindow(278, 22, 206, 214);
  // Bottom floor windows
  drawWindow(28, 274, 206, 214);
  drawWindow(278, 274, 206, 214);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * High-Detail Sunlit Sinpaş S Complex + Sumqayıt Urban Context + Caspian Sea Horizon
 * Modeled directly from Sinpaş S exterior renders (hero-1600.jpg, p01–p08, p09–p12).
 */
function ProceduralSinpasComplex() {
  const stage = useAppStore((s) => s.stage);
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const selectFloor = useAppStore((s) => s.selectFloor);
  const enterResidence = useAppStore((s) => s.enterResidence);

  const selectedFloor = projectConfig.floors[selectedFloorIndex];
  const highlightRef = useRef<THREE.Group>(null);
  const interiorGlowRef = useRef<THREE.MeshStandardMaterial>(null);

  const { podiumHeight, floorHeight, totalFloors } = projectConfig;
  const resFloors = totalFloors - 1; // 14 residential floors (2..15)
  const totalHeight = podiumHeight + resFloors * floorHeight; // 54.2m

  // Real Sinpaş S footprint: A blok + B blok (~56m wide x 20m deep)
  const blockW = 26;
  const blockD = 18;
  const wingGap = 2.6;

  const facadeTex = useMemo(() => createFacadeBayTexture(), []);
  const pbr = useMemo(() => getRealPBRAssets(), []);

  const mats = useMemo(() => {
    const facadeFront = facadeTex.clone();
    facadeFront.repeat.set(4, resFloors / 2);
    facadeFront.needsUpdate = true;

    const facadeSide = facadeTex.clone();
    facadeSide.repeat.set(3, resFloors / 2);
    facadeSide.needsUpdate = true;

    return {
      ivoryStone: new THREE.MeshStandardMaterial({
        color: '#F2EDE5',
        normalMap: pbr.plaster.normalMap,
        normalScale: new THREE.Vector2(0.25, 0.25),
        roughnessMap: pbr.plaster.roughnessMap,
        roughness: 0.62,
        metalness: 0.04,
      }),
      podiumStone: new THREE.MeshStandardMaterial({
        color: '#F6F1E9',
        normalMap: pbr.patioTiles.normalMap,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughness: 0.54,
        metalness: 0.05,
      }),
      facadeFrontMat: new THREE.MeshStandardMaterial({
        map: facadeFront,
        roughness: 0.25,
        metalness: 0.22,
      }),
      facadeSideMat: new THREE.MeshStandardMaterial({
        map: facadeSide,
        roughness: 0.25,
        metalness: 0.22,
      }),
      bronzePanel: new THREE.MeshStandardMaterial({
        color: '#54453B',
        roughness: 0.48,
        metalness: 0.2,
      }),
      storefrontGlass: new THREE.MeshPhysicalMaterial({
        color: '#2B3948',
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
        reflectivity: 0.9,
      }),
      darkCanopy: new THREE.MeshStandardMaterial({
        color: '#1E2024',
        roughness: 0.38,
        metalness: 0.65,
      }),
      roofMembrane: new THREE.MeshStandardMaterial({
        color: '#8C8881',
        roughness: 0.9,
      }),
      // Ground & Landscaping (matching p01, p02, p07, p08) with real Poly Haven patio stone PBR
      stonePlaza: new THREE.MeshStandardMaterial({
        color: '#E5E1D8',
        map: pbr.patioTiles.map,
        normalMap: pbr.patioTiles.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: pbr.patioTiles.roughnessMap,
        roughness: 0.8,
      }),
      sidewalk: new THREE.MeshStandardMaterial({ color: '#CECAC2', roughness: 0.88 }),
      asphalt: new THREE.MeshStandardMaterial({ color: '#3E4147', roughness: 0.9 }),
      roadLine: new THREE.MeshStandardMaterial({ color: '#EDEBE6', roughness: 0.7 }),
      grass: new THREE.MeshStandardMaterial({ color: '#5A7B48', roughness: 0.92 }),
      treeGreen: new THREE.MeshStandardMaterial({ color: '#466939', roughness: 0.86 }),
      treeLightGreen: new THREE.MeshStandardMaterial({ color: '#61844B', roughness: 0.86 }),
      treePinkBlossom: new THREE.MeshStandardMaterial({ color: '#D98C9B', roughness: 0.82 }),
      trunk: new THREE.MeshStandardMaterial({ color: '#5A4636', roughness: 0.9 }),
      playgroundRubber: new THREE.MeshStandardMaterial({ color: '#D4B66A', roughness: 0.85 }),
      sportCourt: new THREE.MeshStandardMaterial({ color: '#9E4B3E', roughness: 0.85 }),
      woodCube: new THREE.MeshStandardMaterial({ color: '#B07D4B', roughness: 0.7 }),
      // Neighboring Sumqayıt city buildings
      neighborWarm: new THREE.MeshStandardMaterial({ color: '#D7CFC4', roughness: 0.78 }),
      neighborLight: new THREE.MeshStandardMaterial({ color: '#E2DDD5', roughness: 0.8 }),
      neighborTerracotta: new THREE.MeshStandardMaterial({ color: '#C29A82', roughness: 0.82 }),
      neighborRoof: new THREE.MeshStandardMaterial({ color: '#7D6A5E', roughness: 0.85 }),
      neighborGlass: new THREE.MeshStandardMaterial({ color: '#54687D', roughness: 0.3, metalness: 0.3 }),
      // Caspian Sea on distant horizon
      caspianSea: new THREE.MeshPhysicalMaterial({
        color: '#3B6F99',
        roughness: 0.18,
        metalness: 0.15,
        reflectivity: 0.85,
      }),
      // Stylized street cars
      carWhite: new THREE.MeshStandardMaterial({ color: '#F2F2F0', roughness: 0.25, metalness: 0.4 }),
      carBlue: new THREE.MeshStandardMaterial({ color: '#3A6B9C', roughness: 0.25, metalness: 0.45 }),
      carRed: new THREE.MeshStandardMaterial({ color: '#A33E4A', roughness: 0.25, metalness: 0.45 }),
      carDark: new THREE.MeshStandardMaterial({ color: '#282C34', roughness: 0.25, metalness: 0.5 }),
    };
  }, [facadeTex, resFloors, pbr]);

  // Precompute monumental 2-storey GRC stone grid ribs for each block
  const grid = useMemo(() => {
    const baysX = 4; // 4 wide 2-window bays across 26m
    const baysZ = 3; // 3 bays across 18m
    const colsX: number[] = [];
    for (let i = 0; i <= baysX; i++) colsX.push(-blockW / 2 + (i * blockW) / baysX);

    const colsZ: number[] = [];
    for (let i = 0; i <= baysZ; i++) colsZ.push(-blockD / 2 + (i * blockD) / baysZ);

    const bandsY: number[] = [podiumHeight];
    for (let f = 2; f <= resFloors; f += 2) {
      bandsY.push(podiumHeight + f * floorHeight);
    }

    return { colsX, colsZ, bandsY };
  }, [podiumHeight, floorHeight, resFloors]);

  // Smoothly slide golden floor highlight band
  useFrame((_, delta) => {
    if (highlightRef.current) {
      highlightRef.current.position.y = THREE.MathUtils.lerp(
        highlightRef.current.position.y,
        selectedFloor.elevationY,
        Math.min(1, delta * 7.5)
      );
    }
    if (interiorGlowRef.current) {
      const targetIntensity = stage === 'ZOOM_TO_FLOOR' ? 2.2 : 1.35;
      interiorGlowRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        interiorGlowRef.current.emissiveIntensity,
        targetIntensity,
        Math.min(1, delta * 5)
      );
    }
  });

  const renderResidentialBlock = (offsetX: number, keyPrefix: string, hasRoofPortal = false) => (
    <group key={keyPrefix} position={[offsetX, 0, 0]}>
      {/* 1. Podium Storefront Core (Dark reflective glass) */}
      <mesh position={[0, podiumHeight / 2, 0]} material={mats.storefrontGlass} castShadow receiveShadow>
        <boxGeometry args={[blockW - 1.2, podiumHeight, blockD - 1.2]} />
      </mesh>
      {/* Flat black metal storefront canopy (kozırek) */}
      <mesh position={[0, podiumHeight - 1.0, 0]} material={mats.darkCanopy} castShadow>
        <boxGeometry args={[blockW + 0.9, 0.24, blockD + 0.9]} />
      </mesh>
      {/* Podium Ivory Stone Colonnade Pillars */}
      {grid.colsX.map((cx, i) => (
        <React.Fragment key={`${keyPrefix}-px-${i}`}>
          <mesh position={[cx, podiumHeight / 2, blockD / 2]} material={mats.podiumStone} castShadow receiveShadow>
            <boxGeometry args={[0.85, podiumHeight, 0.85]} />
          </mesh>
          <mesh position={[cx, podiumHeight / 2, -blockD / 2]} material={mats.podiumStone} castShadow receiveShadow>
            <boxGeometry args={[0.85, podiumHeight, 0.85]} />
          </mesh>
        </React.Fragment>
      ))}
      {grid.colsZ.slice(1, -1).map((cz, i) => (
        <React.Fragment key={`${keyPrefix}-pz-${i}`}>
          <mesh position={[blockW / 2, podiumHeight / 2, cz]} material={mats.podiumStone} castShadow receiveShadow>
            <boxGeometry args={[0.85, podiumHeight, 0.85]} />
          </mesh>
          <mesh position={[-blockW / 2, podiumHeight / 2, cz]} material={mats.podiumStone} castShadow receiveShadow>
            <boxGeometry args={[0.85, podiumHeight, 0.85]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* 2. Main Recessed Facade Core (Textured bronze spandrels + sky-reflecting windows) */}
      <mesh
        position={[0, podiumHeight + (resFloors * floorHeight) / 2, 0]}
        castShadow
        receiveShadow
        material={[
          mats.facadeSideMat, // +X
          mats.facadeSideMat, // -X
          mats.roofMembrane, // +Y
          mats.ivoryStone, // -Y
          mats.facadeFrontMat, // +Z
          mats.facadeFrontMat, // -Z
        ]}
      >
        <boxGeometry args={[blockW - 0.5, resFloors * floorHeight, blockD - 0.5]} />
      </mesh>

      {/* 3. Monumental Projecting Ivory Stone Vertical Piers */}
      {grid.colsX.map((cx, i) => (
        <React.Fragment key={`${keyPrefix}-colx-${i}`}>
          <mesh
            position={[cx, podiumHeight + (resFloors * floorHeight) / 2, blockD / 2]}
            material={mats.ivoryStone}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.82, resFloors * floorHeight, 0.72]} />
          </mesh>
          <mesh
            position={[cx, podiumHeight + (resFloors * floorHeight) / 2, -blockD / 2]}
            material={mats.ivoryStone}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.82, resFloors * floorHeight, 0.72]} />
          </mesh>
        </React.Fragment>
      ))}
      {grid.colsZ.slice(1, -1).map((cz, i) => (
        <React.Fragment key={`${keyPrefix}-colz-${i}`}>
          <mesh
            position={[blockW / 2, podiumHeight + (resFloors * floorHeight) / 2, cz]}
            material={mats.ivoryStone}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.72, resFloors * floorHeight, 0.82]} />
          </mesh>
          <mesh
            position={[-blockW / 2, podiumHeight + (resFloors * floorHeight) / 2, cz]}
            material={mats.ivoryStone}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.72, resFloors * floorHeight, 0.82]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* 4. Monumental Projecting 2-Storey Ivory Stone Horizontal Cornice Bands */}
      {grid.bandsY.map((by, i) => (
        <mesh
          key={`${keyPrefix}-band-${i}`}
          position={[0, by, 0]}
          material={mats.ivoryStone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[blockW + 0.72, 0.72, blockD + 0.72]} />
        </mesh>
      ))}

      {/* 5. Flat Roof Parapet + Optional Architectural Rooftop Portal Crown (from p01) */}
      <mesh position={[0, totalHeight + 0.75, 0]} material={mats.ivoryStone} castShadow>
        <boxGeometry args={[blockW + 0.76, 1.5, blockD + 0.76]} />
      </mesh>
      {hasRoofPortal && (
        <group position={[-blockW / 2 + 3.5, totalHeight + 3.2, 0]}>
          <mesh position={[0, 1.6, 0]} material={mats.ivoryStone} castShadow>
            <boxGeometry args={[7.2, 0.65, blockD + 0.6]} />
          </mesh>
          <mesh position={[-3.3, 0, blockD / 2]} material={mats.ivoryStone} castShadow>
            <boxGeometry args={[0.7, 3.2, 0.7]} />
          </mesh>
          <mesh position={[3.3, 0, blockD / 2]} material={mats.ivoryStone} castShadow>
            <boxGeometry args={[0.7, 3.2, 0.7]} />
          </mesh>
          <mesh position={[-3.3, 0, -blockD / 2]} material={mats.ivoryStone} castShadow>
            <boxGeometry args={[0.7, 3.2, 0.7]} />
          </mesh>
          <mesh position={[3.3, 0, -blockD / 2]} material={mats.ivoryStone} castShadow>
            <boxGeometry args={[0.7, 3.2, 0.7]} />
          </mesh>
        </group>
      )}
    </group>
  );

  // Rich landscaped trees (green + pink cherry blossoms matching p01/p02/hero-1600.jpg!)
  const trees: { pos: [number, number, number]; scale: number; pink?: boolean }[] = [
    { pos: [-26, 0, 14.5], scale: 1.15 },
    { pos: [-16, 0, 15.2], scale: 0.95, pink: true },
    { pos: [14, 0, 15.2], scale: 1.0, pink: true },
    { pos: [26, 0, 14.5], scale: 1.25 },
    { pos: [34, 0, 8], scale: 1.3 },
    { pos: [-35, 0, 8], scale: 1.2 },
    { pos: [-32, 0, -14], scale: 1.1 },
    { pos: [32, 0, -15], scale: 1.15 },
    { pos: [-18, 0, -24], scale: 1.05 },
    { pos: [18, 0, -24], scale: 1.1, pink: true },
    { pos: [0, 0, -28], scale: 1.25 },
    { pos: [-45, 0, 26], scale: 1.3 },
    { pos: [45, 0, 26], scale: 1.25 },
  ];

  // Neighboring residential complex wings & surrounding Sumqayıt city blocks (matching p09–p12)
  const cityBuildings: {
    pos: [number, number, number];
    size: [number, number, number];
    mat: 'warm' | 'light' | 'terra';
    isComplexSibling?: boolean;
  }[] = [
    // Sibling residential blocks in the wider complex (p01, p03, p06, p08)
    { pos: [-54, 24, -28], size: [18, 48, 36], mat: 'warm', isComplexSibling: true },
    { pos: [54, 24, -28], size: [18, 48, 36], mat: 'warm', isComplexSibling: true },
    { pos: [0, 20, -68], size: [48, 40, 16], mat: 'warm', isComplexSibling: true },
    // Surrounding Sumqayıt city context (5–14 storey urban fabric)
    { pos: [-92, 11, 22], size: [26, 22, 16], mat: 'light' },
    { pos: [-88, 9, -20], size: [20, 18, 28], mat: 'terra' },
    { pos: [92, 13, 18], size: [24, 26, 18], mat: 'light' },
    { pos: [90, 10, -24], size: [22, 20, 26], mat: 'terra' },
    { pos: [-48, 9, 58], size: [34, 18, 16], mat: 'light' },
    { pos: [46, 11, 62], size: [30, 22, 16], mat: 'warm' },
    { pos: [-6, 8, 66], size: [28, 16, 15], mat: 'terra' },
    { pos: [-96, 14, -76], size: [26, 28, 22], mat: 'light' },
    { pos: [96, 16, -78], size: [26, 32, 22], mat: 'warm' },
    { pos: [-52, 12, -108], size: [36, 24, 18], mat: 'terra' },
    { pos: [54, 15, -110], size: [34, 30, 18], mat: 'light' },
    { pos: [0, 12, -124], size: [44, 24, 18], mat: 'warm' },
  ];

  // Stylized cars along the boulevard (matching hero-1600.jpg & p01)
  const cars: { pos: [number, number, number]; rotY: number; mat: THREE.Material }[] = [
    { pos: [-18, 0.65, 22.5], rotY: Math.PI / 2, mat: mats.carBlue },
    { pos: [4, 0.65, 22.5], rotY: Math.PI / 2, mat: mats.carRed },
    { pos: [19, 0.65, 26.5], rotY: -Math.PI / 2, mat: mats.carWhite },
    { pos: [-8, 0.65, 26.5], rotY: -Math.PI / 2, mat: mats.carDark },
  ];

  return (
    <group>
      {/* MAIN SINPAŞ S TWIN-BLOCK BUILDING (A blok left + B blok right) */}
      {renderResidentialBlock(-(blockW / 2 + wingGap / 2), 'blockA', true)}
      {renderResidentialBlock(blockW / 2 + wingGap / 2, 'blockB', false)}

      {/* Connecting 1-Storey Architectural Stone Portico between A blok & B blok (from p01) */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, podiumHeight - 0.4, 0]} material={mats.podiumStone} castShadow>
          <boxGeometry args={[wingGap + 1.2, 0.85, blockD + 0.6]} />
        </mesh>
        <mesh position={[0, podiumHeight / 2, 0]} material={mats.storefrontGlass}>
          <boxGeometry args={[wingGap + 0.2, podiumHeight - 0.8, blockD - 2.4]} />
        </mesh>
      </group>

      {/* Interactive Glowing Warm Golden Floor-Band Highlight */}
      <group ref={highlightRef} position={[0, selectedFloor.elevationY, 0]}>
        <mesh>
          <boxGeometry args={[blockW * 2 + wingGap + 1.45, floorHeight - 0.2, blockD + 1.45]} />
          <meshStandardMaterial
            ref={interiorGlowRef}
            color="#f5b971"
            emissive="#f5b971"
            emissiveIntensity={1.35}
            transparent
            opacity={stage === 'ZOOM_TO_FLOOR' ? 0.5 : 0.26}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, (floorHeight - 0.2) / 2, 0]}>
          <boxGeometry args={[blockW * 2 + wingGap + 1.6, 0.16, blockD + 1.6]} />
          <meshStandardMaterial color="#ffd89e" emissive="#f5b971" emissiveIntensity={2.0} toneMapped={false} />
        </mesh>
        <mesh position={[0, -(floorHeight - 0.2) / 2, 0]}>
          <boxGeometry args={[blockW * 2 + wingGap + 1.6, 0.16, blockD + 1.6]} />
          <meshStandardMaterial color="#ffd89e" emissive="#f5b971" emissiveIntensity={2.0} toneMapped={false} />
        </mesh>
      </group>

      {/* Clickable Floor Hit Volumes on the 3D Building */}
      {stage === 'HERO' &&
        projectConfig.floors.map((fl, idx) => (
          <mesh
            key={fl.floorNumber}
            position={[0, fl.elevationY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              selectFloor(idx);
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              enterResidence(idx);
            }}
          >
            <boxGeometry args={[blockW * 2 + wingGap + 1.7, floorHeight, blockD + 1.7]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}

      {/* LANDSCAPED SITE, BOULEVARD, COURTYARD & CITY GROUND */}
      {/* Wide ground base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} material={mats.sidewalk} receiveShadow>
        <circleGeometry args={[340, 64]} />
      </mesh>
      {/* Distant Caspian Sea / Xəzər dənizi on the horizon (north/back view like p09-p11) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -260]} material={mats.caspianSea}>
        <planeGeometry args={[900, 260]} />
      </mesh>

      {/* Paved Stone Plaza around Sinpaş S + Architectural Fountain & Lamp Posts (from p01) */}
      <mesh position={[0, 0.04, 2]} material={mats.stonePlaza} receiveShadow>
        <boxGeometry args={[72, 0.1, 34]} />
      </mesh>
      {/* Circular Granite Plaza Fountain */}
      <group position={[0, 0.1, 14.2]}>
        <mesh position={[0, 0.25, 0]} material={mats.podiumStone} castShadow receiveShadow>
          <cylinderGeometry args={[3.4, 3.6, 0.5, 32]} />
        </mesh>
        <mesh position={[0, 0.44, 0]} material={mats.caspianSea}>
          <cylinderGeometry args={[2.9, 2.9, 0.14, 32]} />
        </mesh>
      </group>
      {/* Architectural Street Lamp Posts along the Boulevard */}
      {[-28, -12, 12, 28].map((lx, i) => (
        <group key={`lamp-${i}`} position={[lx, 0, 17.8]}>
          <mesh position={[0, 2.4, 0]} material={mats.darkCanopy} castShadow>
            <cylinderGeometry args={[0.07, 0.11, 4.8, 8]} />
          </mesh>
          <mesh position={[0, 4.85, 0]}>
            <sphereGeometry args={[0.22, 12, 12]} />
            <meshStandardMaterial color="#FFF4DC" emissive="#FFE2B0" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}

      {/* Main Avenue / 20 Yanvar Boulevard in Front (+Z) */}
      <mesh position={[0, 0.02, 24.5]} material={mats.asphalt} receiveShadow>
        <boxGeometry args={[320, 0.06, 11]} />
      </mesh>
      {/* Dashed road lane markings */}
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh key={`lane-${i}`} position={[-115 + i * 10, 0.06, 24.5]} material={mats.roadLine}>
          <boxGeometry args={[4.2, 0.02, 0.24]} />
        </mesh>
      ))}
      {/* Green parkway lawn strips along the street */}
      <mesh position={[0, 0.03, 16.5]} material={mats.grass} receiveShadow>
        <boxGeometry args={[280, 0.06, 4.5]} />
      </mesh>
      <mesh position={[0, 0.03, 33.5]} material={mats.grass} receiveShadow>
        <boxGeometry args={[280, 0.06, 6.5]} />
      </mesh>

      {/* INNER COURTYARD (Həyət — behind the building at -Z, matching p08) */}
      <mesh position={[0, 0.03, -36]} material={mats.grass} receiveShadow>
        <boxGeometry args={[86, 0.06, 44]} />
      </mesh>
      {/* Courtyard curved-feel walkway & playground zone */}
      <mesh position={[0, 0.07, -34]} material={mats.stonePlaza} receiveShadow>
        <boxGeometry args={[4.2, 0.04, 34]} />
      </mesh>
      <mesh position={[-12, 0.07, -34]} material={mats.playgroundRubber} receiveShadow>
        <boxGeometry args={[12, 0.05, 12]} />
      </mesh>
      {/* Wooden climbing cube from p08 */}
      <mesh position={[-12, 1.4, -34]} rotation={[0.4, 0.5, 0.3]} material={mats.woodCube} castShadow>
        <boxGeometry args={[2.2, 2.2, 2.2]} />
      </mesh>
      {/* Courtyard Red Sports Court from p06/p08 */}
      <mesh position={[14, 0.07, -36]} material={mats.sportCourt} receiveShadow>
        <boxGeometry args={[16, 0.05, 12]} />
      </mesh>

      {/* Stylized Boulevard Cars */}
      {cars.map((car, i) => (
        <group key={`car-${i}`} position={car.pos} rotation={[0, car.rotY, 0]}>
          <mesh position={[0, 0, 0]} material={car.mat} castShadow>
            <boxGeometry args={[1.85, 0.65, 4.3]} />
          </mesh>
          <mesh position={[0, 0.5, -0.2]} material={mats.storefrontGlass} castShadow>
            <boxGeometry args={[1.55, 0.52, 2.2]} />
          </mesh>
        </group>
      ))}

      {/* Landscaped Green & Pink Blossoming Trees */}
      {trees.map((t, i) => (
        <group key={`tree-${i}`} position={t.pos} scale={t.scale}>
          <mesh position={[0, 1.5, 0]} material={mats.trunk} castShadow>
            <cylinderGeometry args={[0.16, 0.24, 3.0, 8]} />
          </mesh>
          <mesh
            position={[0, 4.0, 0]}
            material={t.pink ? mats.treePinkBlossom : i % 2 === 0 ? mats.treeGreen : mats.treeLightGreen}
            castShadow
          >
            <dodecahedronGeometry args={[1.95, 1]} />
          </mesh>
          <mesh
            position={[0.9, 3.4, 0.6]}
            material={t.pink ? mats.treePinkBlossom : mats.treeLightGreen}
            castShadow
          >
            <dodecahedronGeometry args={[1.25, 1]} />
          </mesh>
        </group>
      ))}

      {/* Surrounding Sumqayıt City Buildings & Sibling Complex Wings */}
      {cityBuildings.map((b, i) => {
        const bodyMat =
          b.mat === 'warm'
            ? mats.neighborWarm
            : b.mat === 'terra'
              ? mats.neighborTerracotta
              : mats.neighborLight;
        return (
          <group key={`city-${i}`} position={b.pos}>
            <mesh material={b.isComplexSibling ? mats.facadeFrontMat : bodyMat} castShadow receiveShadow>
              <boxGeometry args={b.size} />
            </mesh>
            {/* Roof parapet cap */}
            <mesh position={[0, b.size[1] / 2 + 0.4, 0]} material={b.isComplexSibling ? mats.ivoryStone : mats.neighborRoof}>
              <boxGeometry args={[b.size[0] + 0.4, 0.8, b.size[2] + 0.4]} />
            </mesh>
            {/* Subtle window bands on non-sibling city blocks */}
            {!b.isComplexSibling &&
              Array.from({ length: Math.floor(b.size[1] / 3.8) }).map((_, fl) => (
                <mesh
                  key={fl}
                  position={[0, -b.size[1] / 2 + 2.4 + fl * 3.8, 0]}
                  material={mats.neighborGlass}
                >
                  <boxGeometry args={[b.size[0] + 0.08, 1.35, b.size[2] + 0.08]} />
                </mesh>
              ))}
          </group>
        );
      })}
    </group>
  );
}

export function BuildingExterior() {
  const [hasExternalModel, setHasExternalModel] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(projectConfig.exteriorModelUrl, { method: 'HEAD' })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (active && res.ok && !contentType.includes('text/html')) {
          setHasExternalModel(true);
        }
      })
      .catch(() => {
        if (active) setHasExternalModel(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (hasExternalModel) {
    return <ExternalBuildingGLB url={projectConfig.exteriorModelUrl} />;
  }
  if (projectConfig.exteriorFallback) {
    return <ProceduralSinpasComplex />;
  }
  return null;
}
