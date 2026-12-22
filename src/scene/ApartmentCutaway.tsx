import { useFrame } from '@react-three/fiber';
import { Drapes } from './SoftFurnishings';
import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Html, useGLTF } from '@react-three/drei';
import { projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';
import { getParsedApartment, ParsedFurniture } from '../utils/planGeometry';
import { getRealPBRAssets } from '../utils/pbrAssets';
import { LobbyAndStairs } from './LobbyAndStairs';
import { DesignerFurniturePiece } from './DesignerFurniture';

function ExternalApartmentGLB({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/**
 * Detailed procedural 3D furniture builder matching Sinpaş S isometric catalog palette (README 5.3)
 * Local coordinates: width along X [-w/2, +w/2], depth along Z [-d/2 (back/wall), +d/2 (front)]
 */
function FurniturePiece({
  item,
  mats,
}: {
  item: ParsedFurniture;
  mats: Record<string, THREE.Material>;
}) {
  const { w, d, type } = item;
  const scaleX = item.mirror ? -1 : 1;

  const renderModel = () => {
    switch (type) {
      case 'rug':
        return (
          <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[w, d]} />
            <primitive object={mats.rug} attach="material" />
          </mesh>
        );

      case 'sofa_3':
      case 'sofa_2':
        return (
          <group>
            {/* Base frame with recessed wooden legs */}
            <mesh position={[0, 0.17, 0.03]} material={mats.boucleBeige} castShadow receiveShadow>
              <boxGeometry args={[w, 0.24, d - 0.08]} />
            </mesh>
            {/* Plush segmented seat cushions */}
            <mesh position={[-w * 0.22, 0.35, 0.07]} material={mats.boucleBeige} castShadow receiveShadow>
              <boxGeometry args={[w * 0.42, 0.15, d - 0.24]} />
            </mesh>
            <mesh position={[w * 0.22, 0.35, 0.07]} material={mats.boucleBeige} castShadow receiveShadow>
              <boxGeometry args={[w * 0.42, 0.15, d - 0.24]} />
            </mesh>
            {/* Backrest + plush back cushions */}
            <mesh position={[0, 0.54, -d / 2 + 0.12]} material={mats.boucleBeige} castShadow>
              <boxGeometry args={[w, 0.5, 0.22]} />
            </mesh>
            {/* Wide architectural armrests */}
            <mesh position={[-w / 2 + 0.1, 0.43, 0.02]} material={mats.boucleBeige} castShadow>
              <boxGeometry args={[0.19, 0.36, d - 0.06]} />
            </mesh>
            <mesh position={[w / 2 - 0.1, 0.43, 0.02]} material={mats.boucleBeige} castShadow>
              <boxGeometry args={[0.19, 0.36, d - 0.06]} />
            </mesh>
            {/* Sage-green & warm ochre designer throw pillows (matching AI-3S-studiya.png) */}
            <mesh position={[-w * 0.33, 0.54, -d / 2 + 0.3]} rotation={[0.18, 0.25, 0.08]} material={mats.sageFabric} castShadow>
              <boxGeometry args={[0.4, 0.36, 0.13]} />
            </mesh>
            <mesh position={[w * 0.31, 0.54, -d / 2 + 0.3]} rotation={[0.18, -0.22, -0.06]} material={mats.mustardPillow} castShadow>
              <boxGeometry args={[0.38, 0.35, 0.13]} />
            </mesh>
            <mesh position={[w * 0.14, 0.53, -d / 2 + 0.29]} rotation={[0.16, -0.1, 0]} material={mats.sageFabric} castShadow>
              <boxGeometry args={[0.36, 0.34, 0.12]} />
            </mesh>
            {/* Framed modern abstract art mounted on wall above sofa */}
            <group position={[0, 1.72, -d / 2 - 0.02]}>
              <mesh material={mats.honeyOak} castShadow>
                <boxGeometry args={[0.92, 1.12, 0.035]} />
              </mesh>
              <mesh position={[0, 0, 0.02]} material={mats.wallArt1}>
                <planeGeometry args={[0.84, 1.04]} />
              </mesh>
            </group>
          </group>
        );

      case 'armchair':
      case 'lounge_chair':
        return (
          <group>
            <mesh position={[0, 0.24, 0.04]} material={type === 'lounge_chair' ? mats.darkMetal : mats.velvetCharcoal} castShadow>
              <boxGeometry args={[w * 0.88, 0.28, d * 0.82]} />
            </mesh>
            <mesh position={[0, 0.52, -d * 0.34]} material={type === 'lounge_chair' ? mats.darkMetal : mats.velvetCharcoal} castShadow>
              <boxGeometry args={[w * 0.88, 0.42, 0.18]} />
            </mesh>
            <mesh position={[-w * 0.38, 0.4, 0]} material={type === 'lounge_chair' ? mats.darkMetal : mats.velvetCharcoal} castShadow>
              <boxGeometry args={[0.14, 0.32, d * 0.78]} />
            </mesh>
            <mesh position={[w * 0.38, 0.4, 0]} material={type === 'lounge_chair' ? mats.darkMetal : mats.velvetCharcoal} castShadow>
              <boxGeometry args={[0.14, 0.32, d * 0.78]} />
            </mesh>
          </group>
        );

      case 'coffee_table':
        return (
          <group>
            {/* Sculptural walnut slab top + architectural plinth base (matching AI-3S-studiya.png) */}
            <mesh position={[0, 0.38, 0]} material={mats.walnut} castShadow receiveShadow>
              <boxGeometry args={[w, 0.055, d]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={mats.walnut} castShadow receiveShadow>
              <boxGeometry args={[w * 0.48, 0.34, d * 0.55]} />
            </mesh>
            {/* Styled architectural coffee table books & ceramic bowl */}
            <mesh position={[-w * 0.16, 0.425, 0.04]} rotation={[0, 0.12, 0]} material={mats.linenLight} castShadow>
              <boxGeometry args={[0.26, 0.032, 0.2]} />
            </mesh>
            <mesh position={[-w * 0.16, 0.455, 0.04]} rotation={[0, -0.05, 0]} material={mats.wardrobeTaupe} castShadow>
              <boxGeometry args={[0.23, 0.026, 0.17]} />
            </mesh>
            <mesh position={[w * 0.18, 0.44, -0.04]} material={mats.ceramic} castShadow>
              <cylinderGeometry args={[0.1, 0.06, 0.07, 18]} />
            </mesh>
            <mesh position={[w * 0.18, 0.52, -0.04]} material={mats.plantGreen} castShadow>
              <dodecahedronGeometry args={[0.09, 1]} />
            </mesh>
          </group>
        );

      case 'side_table':
      case 'cafe_table':
        return (
          <group>
            <mesh position={[0, 0.55, 0]} material={type === 'cafe_table' ? mats.darkMetal : mats.walnut} castShadow>
              <cylinderGeometry args={[w * 0.48, w * 0.48, 0.04, 24]} />
            </mesh>
            <mesh position={[0, 0.27, 0]} material={mats.darkMetal} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.54, 12]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[w * 0.28, w * 0.28, 0.03, 16]} />
            </mesh>
          </group>
        );

      case 'tv_unit':
        return (
          <group>
            <mesh position={[0, 0.24, 0]} material={mats.walnut} castShadow receiveShadow>
              <boxGeometry args={[w, 0.42, d]} />
            </mesh>
            {/* Slim TV screen */}
            <mesh position={[0, 0.88, -d * 0.15]} material={mats.darkScreen} castShadow>
              <boxGeometry args={[Math.min(w * 0.78, 1.35), 0.72, 0.04]} />
            </mesh>
          </group>
        );

      case 'dining_4':
      case 'dining_2':
        return (
          <group>
            {/* Honey oak dining table */}
            <mesh position={[0, 0.74, 0]} material={mats.honeyOak} castShadow receiveShadow>
              <boxGeometry args={[w, 0.05, d * 0.52]} />
            </mesh>
            {[
              [-w * 0.42, -d * 0.2],
              [w * 0.42, -d * 0.2],
              [-w * 0.42, d * 0.2],
              [w * 0.42, d * 0.2],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, 0.36, lz]} material={mats.darkWood} castShadow>
                <cylinderGeometry args={[0.028, 0.022, 0.72, 8]} />
              </mesh>
            ))}
            {/* Charcoal chairs */}
            {(type === 'dining_4'
              ? [
                [-w * 0.24, -d * 0.34, 0],
                [w * 0.24, -d * 0.34, 0],
                [-w * 0.24, d * 0.34, Math.PI],
                [w * 0.24, d * 0.34, Math.PI],
              ]
              : [
                [0, -d * 0.34, 0],
                [0, d * 0.34, Math.PI],
              ]
            ).map(([cx, cz, ry], i) => (
              <group key={i} position={[cx, 0, cz]} rotation={[0, ry, 0]}>
                <mesh position={[0, 0.45, 0]} material={mats.chairCharcoal} castShadow>
                  <boxGeometry args={[0.42, 0.06, 0.42]} />
                </mesh>
                <mesh position={[0, 0.68, -0.18]} material={mats.chairCharcoal} castShadow>
                  <boxGeometry args={[0.42, 0.42, 0.05]} />
                </mesh>
                <mesh position={[0, 0.22, 0]} material={mats.darkWood}>
                  <boxGeometry args={[0.36, 0.44, 0.36]} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'kitchen_line':
        return (
          <group>
            {/* White matte lacquer lower cabinets */}
            <mesh position={[0, 0.43, 0]} material={mats.kitchenWhite} castShadow receiveShadow>
              <boxGeometry args={[w, 0.86, d]} />
            </mesh>
            {/* Built-in black glass oven */}
            <mesh position={[-w * 0.22, 0.46, d / 2 + 0.006]} material={mats.darkScreen}>
              <boxGeometry args={[0.58, 0.56, 0.02]} />
            </mesh>
            <mesh position={[-w * 0.22, 0.68, d / 2 + 0.025]} material={mats.chrome}>
              <boxGeometry args={[0.48, 0.02, 0.03]} />
            </mesh>
            {/* Dark charcoal stone countertop */}
            <mesh position={[0, 0.88, 0]} material={mats.darkStone} castShadow receiveShadow>
              <boxGeometry args={[w + 0.02, 0.045, d + 0.02]} />
            </mesh>
            {/* Stone backsplash */}
            <mesh position={[0, 1.18, -d / 2 + 0.015]} material={mats.stoneFloor}>
              <boxGeometry args={[w, 0.58, 0.02]} />
            </mesh>
            {/* Warm under-cabinet LED light strip */}
            <mesh position={[0, 1.45, -d * 0.18]} material={mats.warmLed}>
              <boxGeometry args={[w - 0.1, 0.018, 0.04]} />
            </mesh>
            {/* Induction hob */}
            <mesh position={[-w * 0.22, 0.908, 0]} material={mats.darkScreen}>
              <boxGeometry args={[0.56, 0.012, 0.48]} />
            </mesh>
            {/* Stainless sink + curved faucet */}
            <mesh position={[w * 0.22, 0.906, 0]} material={mats.chrome}>
              <boxGeometry args={[0.5, 0.015, 0.42]} />
            </mesh>
            <mesh position={[w * 0.22, 1.05, -0.18]} material={mats.chrome}>
              <cylinderGeometry args={[0.014, 0.014, 0.28, 10]} />
            </mesh>
            {/* Upper matte white wall cabinets */}
            <mesh position={[0, 1.84, -d * 0.18]} material={mats.kitchenWhite} castShadow>
              <boxGeometry args={[w, 0.76, d * 0.56]} />
            </mesh>
          </group>
        );

      case 'fridge':
        return (
          <mesh position={[0, 0.98, 0]} material={mats.applianceSilver} castShadow receiveShadow>
            <boxGeometry args={[w, 1.96, d]} />
          </mesh>
        );

      case 'bed_double':
      case 'bed_single':
        return (
          <group>
            {/* Soft linen upholstered frame */}
            <mesh position={[0, 0.18, 0]} material={mats.boucleBeige} castShadow receiveShadow>
              <boxGeometry args={[w, 0.32, d]} />
            </mesh>
            {/* Tall upholstered headboard */}
            <mesh position={[0, 0.64, -d / 2 + 0.07]} material={mats.boucleBeige} castShadow>
              <boxGeometry args={[w + 0.06, 1.12, 0.12]} />
            </mesh>
            {/* Crisp ivory linen duvet */}
            <mesh position={[0, 0.44, 0.04]} material={mats.linenLight} castShadow receiveShadow>
              <boxGeometry args={[w - 0.04, 0.22, d - 0.16]} />
            </mesh>
            {/* Folded sage-olive designer throw blanket across foot of bed (matching AI-1S59-yataq.png) */}
            <mesh position={[0, 0.49, d * 0.28]} material={mats.sageFabric} castShadow receiveShadow>
              <boxGeometry args={[w + 0.04, 0.16, d * 0.28]} />
            </mesh>
            {/* Layered pillows: white back + ochre accent front */}
            <mesh position={[-w * 0.23, 0.62, -d / 2 + 0.28]} rotation={[0.25, 0, 0]} material={mats.linenLight} castShadow>
              <boxGeometry args={[w * 0.4, 0.16, 0.36]} />
            </mesh>
            {type === 'bed_double' && (
              <mesh position={[w * 0.23, 0.62, -d / 2 + 0.28]} rotation={[0.25, 0, 0]} material={mats.linenLight} castShadow>
                <boxGeometry args={[w * 0.4, 0.16, 0.36]} />
              </mesh>
            )}
            <mesh position={[0, 0.6, -d / 2 + 0.46]} rotation={[0.22, 0.08, 0]} material={mats.mustardPillow} castShadow>
              <boxGeometry args={[0.42, 0.14, 0.34]} />
            </mesh>
            {/* Framed artwork above bed headboard */}
            <group position={[0, 1.78, -d / 2 - 0.02]}>
              <mesh material={mats.honeyOak} castShadow>
                <boxGeometry args={[0.88, 1.08, 0.035]} />
              </mesh>
              <mesh position={[0, 0, 0.02]} material={mats.wallArt2}>
                <planeGeometry args={[0.8, 1.0]} />
              </mesh>
            </group>
          </group>
        );

      case 'nightstand':
        return (
          <group>
            <mesh position={[0, 0.24, 0]} material={mats.walnut} castShadow receiveShadow>
              <boxGeometry args={[w, 0.48, d]} />
            </mesh>
            <mesh position={[0, 0.62, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.04, 0.06, 0.22, 12]} />
            </mesh>
            <mesh position={[0, 0.78, 0]} material={mats.lampShade}>
              <cylinderGeometry args={[0.1, 0.13, 0.18, 16]} />
            </mesh>
          </group>
        );

      case 'wardrobe':
        return (
          <mesh position={[0, 1.12, 0]} material={mats.wardrobeTaupe} castShadow receiveShadow>
            <boxGeometry args={[w, 2.24, d]} />
          </mesh>
        );

      case 'dresser':
      case 'shoe_cabinet':
      case 'shelves':
        return (
          <mesh position={[0, 0.46, 0]} material={mats.walnut} castShadow receiveShadow>
            <boxGeometry args={[w, type === 'shelves' ? 1.8 : 0.82, d]} />
          </mesh>
        );

      case 'desk':
        return (
          <group>
            <mesh position={[0, 0.74, -d * 0.2]} material={mats.walnut} castShadow>
              <boxGeometry args={[w, 0.05, d * 0.55]} />
            </mesh>
            <mesh position={[-w / 2 + 0.04, 0.37, -d * 0.2]} material={mats.darkWood}>
              <boxGeometry args={[0.05, 0.74, d * 0.52]} />
            </mesh>
            <mesh position={[w / 2 - 0.04, 0.37, -d * 0.2]} material={mats.darkWood}>
              <boxGeometry args={[0.05, 0.74, d * 0.52]} />
            </mesh>
            {/* Desk chair */}
            <mesh position={[0, 0.45, d * 0.24]} material={mats.chairCharcoal} castShadow>
              <boxGeometry args={[0.46, 0.07, 0.44]} />
            </mesh>
            <mesh position={[0, 0.72, d * 0.42]} material={mats.chairCharcoal} castShadow>
              <boxGeometry args={[0.46, 0.46, 0.06]} />
            </mesh>
          </group>
        );

      case 'bath':
        return (
          <group>
            <mesh position={[0, 0.28, 0]} material={mats.ceramic} castShadow receiveShadow>
              <boxGeometry args={[w, 0.56, d]} />
            </mesh>
            <mesh position={[0, 0.57, 0]} material={mats.waterTint}>
              <boxGeometry args={[w - 0.18, 0.02, d - 0.18]} />
            </mesh>
          </group>
        );

      case 'shower':
        return (
          <group>
            <mesh position={[0, 0.06, 0]} material={mats.ceramic} receiveShadow>
              <boxGeometry args={[w, 0.12, d]} />
            </mesh>
            <mesh position={[0, 1.05, d / 2 - 0.02]} material={mats.glassClear}>
              <boxGeometry args={[w, 1.9, 0.025]} />
            </mesh>
          </group>
        );

      case 'wc':
        return (
          <group>
            <mesh position={[0, 0.42, -d * 0.32]} material={mats.ceramic} castShadow>
              <boxGeometry args={[w * 0.9, 0.78, 0.18]} />
            </mesh>
            <mesh position={[0, 0.22, d * 0.08]} material={mats.ceramic} castShadow>
              <cylinderGeometry args={[w * 0.42, w * 0.32, 0.42, 16]} />
            </mesh>
          </group>
        );

      case 'basin':
        return (
          <group>
            <mesh position={[0, 0.42, 0]} material={mats.walnut} castShadow>
              <boxGeometry args={[w, 0.76, d]} />
            </mesh>
            <mesh position={[0, 0.84, 0]} material={mats.ceramic} castShadow>
              <boxGeometry args={[w + 0.02, 0.08, d + 0.02]} />
            </mesh>
            {/* Backlit Mirror */}
            <mesh position={[0, 1.48, -d / 2 + 0.02]} material={mats.mirrorBacklit}>
              <boxGeometry args={[w * 0.9, 0.78, 0.03]} />
            </mesh>
          </group>
        );

      case 'washer':
        return (
          <mesh position={[0, 0.42, 0]} material={mats.applianceSilver} castShadow>
            <boxGeometry args={[w, 0.84, d]} />
          </mesh>
        );

      case 'plant_l':
      case 'plant_m':
      case 'plant_s': {
        const s = type === 'plant_l' ? 1.15 : type === 'plant_m' ? 0.85 : 0.6;
        return (
          <group>
            <mesh position={[0, 0.2 * s, 0]} material={mats.terracottaPot} castShadow>
              <cylinderGeometry args={[0.16 * s, 0.12 * s, 0.4 * s, 14]} />
            </mesh>
            <mesh position={[0, 0.62 * s, 0]} material={mats.plantGreen} castShadow>
              <dodecahedronGeometry args={[0.28 * s, 1]} />
            </mesh>
            <mesh position={[0.12 * s, 0.78 * s, 0.06 * s]} material={mats.plantGreen} castShadow>
              <dodecahedronGeometry args={[0.19 * s, 1]} />
            </mesh>
          </group>
        );
      }

      case 'floor_lamp':
        return (
          <group>
            <mesh position={[0, 0.02, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.16, 0.16, 0.03, 16]} />
            </mesh>
            <mesh position={[0, 0.8, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.015, 0.015, 1.56, 8]} />
            </mesh>
            <mesh position={[0, 1.58, 0]} material={mats.lampShade}>
              <cylinderGeometry args={[0.15, 0.2, 0.28, 16]} />
            </mesh>
          </group>
        );

      default:
        return (
          <mesh position={[0, 0.35, 0]} material={mats.walnut} castShadow>
            <boxGeometry args={[w, 0.7, d]} />
          </mesh>
        );
    }
  };

  return (
    <group position={[item.cx, 0, item.cz]} rotation={[0, item.rotY, 0]} scale={[scaleX, 1, 1]}>
      {renderModel()}
    </group>
  );
}

/**
 * Exact Sinpaş S Millimeter-Accurate 3D Apartment Cutaway
 * - Dollhouse mode: ceiling hidden, walls cleanly cut at 1.28m with crisp white architectural cap
 * - Walkthrough mode: full 3.30m height, ceiling visible, window transoms & glazing active
 */
function ProceduralSinpasApartment() {
  const stage = useAppStore((s) => s.stage);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const startWalkthrough = useAppStore((s) => s.startWalkthrough);
  const requestWalkTo = useAppStore((s) => s.requestWalkTo);

  const isWalkthrough = stage === 'WALKTHROUGH';
  const apartment = useMemo(() => getParsedApartment(selectedDesign), [selectedDesign]);
  const configApt = projectConfig.apartments[selectedDesign];
  const pbr = useMemo(() => getRealPBRAssets(), []);

  const ceiling = React.useRef<THREE.Mesh>(null);
  useFrame(({camera}) => {
    if (ceiling.current) ceiling.current.visible = isWalkthrough && camera.position.y < 3.08;
  });
  const wallH = isWalkthrough ? 3.3 : 1.62;
  const sillH = 0.37;
  const winTopH = 2.7;
  const doorH = 2.1;
  const parapetH = 1.0;

  const mats = useMemo(() => {
    return {
      // Real Poly Haven CC0 PBR Materials (Warm Luxury Wallpaper + Satin 2K Parquet + Neutral Bouclé Fabric!)
      wall: new THREE.MeshStandardMaterial({
        color: '#EFEAE0',
        map: pbr.wallpaper,
        normalMap: pbr.plaster.normalMap,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughnessMap: pbr.plaster.roughnessMap,
        roughness: 0.9,
      }),
      wallCap: new THREE.MeshStandardMaterial({ color: '#F4F0E8', roughness: 0.72 }),
      slab: new THREE.MeshStandardMaterial({ color: '#DFDAD2', roughness: 0.85 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#F5F2EC', roughness: 0.92, side: THREE.DoubleSide }),
      windowFrame: new THREE.MeshStandardMaterial({ color: '#282B30', roughness: 0.32, metalness: 0.68 }),
      glassClear: new THREE.MeshPhysicalMaterial({
        color: '#D8E7F2',
        transparent: true,
        opacity: 0.1, depthWrite: false,
        roughness: 0.4,
        metalness: 0.1,
        reflectivity: 0.95,
      }),
      drape: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: pbr.weave, color: '#ad9071', normalMap: pbr.linen.normalMap, roughness: .94 }),
      curtainSheer: new THREE.MeshStandardMaterial({ map: pbr.weave, 
        color: '#EFE9DE',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        transparent: true,
        opacity: 0.34, depthWrite: false,
        roughness: 0.94,
        side: THREE.DoubleSide,
      }),
      handrail: new THREE.MeshStandardMaterial({ color: '#3B3B3E', roughness: 0.32, metalness: 0.72 }),
      oakFloor: new THREE.MeshStandardMaterial({
        color: '#F2D2A4',
        map: pbr.oakFloor.map,
        normalMap: pbr.oakFloor.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pbr.oakFloor.roughnessMap,
        roughness: 0.44,
        metalness: 0.04,
      }),
      stoneFloor: new THREE.MeshStandardMaterial({
        color: '#F5F0E8',
        map: pbr.marble.map,
        normalMap: pbr.marble.normalMap,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughnessMap: pbr.marble.roughnessMap,
        roughness: 0.38,
      }),
      tileFloor: new THREE.MeshStandardMaterial({
        color: '#EAE2D8',
        map: pbr.greyTiles.map,
        normalMap: pbr.greyTiles.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: pbr.greyTiles.roughnessMap,
        roughness: 0.42,
      }),
      terraceFloor: new THREE.MeshStandardMaterial({
        color: '#E8E3DB',
        map: pbr.patioTiles.map,
        normalMap: pbr.patioTiles.normalMap,
        normalScale: new THREE.Vector2(0.38, 0.38),
        roughnessMap: pbr.patioTiles.roughnessMap,
        roughness: 0.7,
      }),
      rug: new THREE.MeshStandardMaterial({
        map: pbr.weave, color: '#c3ab8e',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.95,
      }),
      // NOTE: Do NOT use pbr.linen.map (it is blue denim!) — use warm neutral colors + linen normalMap for realistic bouclé weave!
      cognac: new THREE.MeshStandardMaterial({ map: pbr.weave, color: '#96664c', normalMap: pbr.linen.normalMap, roughness: .85}),
      boucleBeige: new THREE.MeshStandardMaterial({ map: pbr.weave, 
        color: '#cbb499',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.92,
      }),
      sageFabric: new THREE.MeshStandardMaterial({ map: pbr.weave, side: THREE.DoubleSide,
        color: '#605d43',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.9,
      }),
      charcoalFabric: new THREE.MeshStandardMaterial({
        color: '#4A4B4F',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
      }),
      velvetCharcoal: new THREE.MeshStandardMaterial({
        color: '#D6CCBE',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
      }),
      chairCharcoal: new THREE.MeshStandardMaterial({
        color: '#C9BFB2',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.86,
      }),
      honeyOak: new THREE.MeshStandardMaterial({
        color: '#E2C39B',
        map: pbr.whiteOak.map,
        normalMap: pbr.whiteOak.normalMap,
        roughnessMap: pbr.whiteOak.roughnessMap,
        roughness: 0.46,
      }),
      walnut: new THREE.MeshStandardMaterial({
        color: '#9C7A5C',
        map: pbr.walnut.map,
        normalMap: pbr.walnut.normalMap,
        roughnessMap: pbr.walnut.roughnessMap,
        roughness: 0.42,
      }),
      darkWood: new THREE.MeshStandardMaterial({ color: '#3B2F26', roughness: 0.46 }),
      bedFrame: new THREE.MeshStandardMaterial({ map: pbr.weave,  color: '#b7a38a', normalMap: pbr.linen.normalMap, roughness: 0.88 }),
      petrolDuvet: new THREE.MeshStandardMaterial({ map: pbr.weave,  color: '#937761', normalMap: pbr.linen.normalMap, roughness: 0.88 }),
      mustardPillow: new THREE.MeshStandardMaterial({
        color: '#C8923E',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
      }),
      linenLight: new THREE.MeshStandardMaterial({ map: pbr.weave, side: THREE.DoubleSide,
        color: '#e6d5be',
        normalMap: pbr.linen.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.92,
      }),
      wardrobeTaupe: new THREE.MeshStandardMaterial({ color: '#88694c', map: pbr.walnut.map, roughness: .56 }),
      kitchenWhite: new THREE.MeshStandardMaterial({ color: '#F3F1EC', roughness: 0.34 }),
      darkStone: new THREE.MeshStandardMaterial({ color: '#1E1E20', roughness: 0.25, metalness: 0.12 }),
      darkScreen: new THREE.MeshStandardMaterial({ color: '#101215', roughness: 0.12, metalness: 0.35 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#2C2C2E', roughness: 0.32, metalness: 0.72 }),
      brass: new THREE.MeshStandardMaterial({ color: '#C89B54', roughness: 0.26, metalness: 0.85 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#D0D4D8', roughness: 0.18, metalness: 0.88 }),
      applianceSilver: new THREE.MeshStandardMaterial({ color: '#DDDAD4', roughness: 0.3, metalness: 0.42 }),
      ceramic: new THREE.MeshStandardMaterial({ color: '#F8F7F4', roughness: 0.16 }),
      waterTint: new THREE.MeshStandardMaterial({ color: '#DCE8EC', roughness: 0.1 }),
      mirrorBacklit: new THREE.MeshStandardMaterial({
        color: '#E6EEF2',
        emissive: '#FFF1D8',
        emissiveIntensity: 0.45,
        roughness: 0.06,
        metalness: 0.85,
      }),
      warmLed: new THREE.MeshStandardMaterial({
        color: '#FFF2D6',
        emissive: '#FFCC80',
        emissiveIntensity: 1.85,
        toneMapped: false,
      }),
      lampShade: new THREE.MeshStandardMaterial({
        color: '#F5EFE4',
        emissive: '#FFDCA8',
        emissiveIntensity: 0.55,
        roughness: 0.7,
      }),
      terracottaPot: new THREE.MeshStandardMaterial({ color: '#8A7E71', roughness: 0.82 }),
      plantGreen: new THREE.MeshStandardMaterial({ color: '#46683E', roughness: 0.78 }),
      entranceDoor: new THREE.MeshStandardMaterial({
        color: '#7D5A3E',
        map: pbr.walnut.map,
        normalMap: pbr.walnut.normalMap,
        roughness: 0.45,
      }),
      wallArt1: new THREE.MeshStandardMaterial({ map: pbr.wallArt1, roughness: 0.7 }),
      wallArt2: new THREE.MeshStandardMaterial({ map: pbr.wallArt2, roughness: 0.7 }),
    };
  }, [pbr]);

  // Build extruded floor shapes for each room & base slab
  const { slabGeo, ceilingGeo, roomGeos } = useMemo(() => {
    const makeShape = (pts: [number, number][]) => {
      const shape = new THREE.Shape();
      pts.forEach(([x, z], idx) => {
        if (idx === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();
      return shape;
    };

    const outlineShape = makeShape(apartment.outlinePoints);
    const slabG = new THREE.ExtrudeGeometry(outlineShape, {
      depth: 0.24,
      bevelEnabled: false,
    });
    slabG.rotateX(-Math.PI / 2);
    slabG.translate(0, -0.24, 0);

    const ceilG = new THREE.ShapeGeometry(outlineShape);
    ceilG.rotateX(-Math.PI / 2);
    ceilG.translate(0, 3.3, 0);

    const rGeos = apartment.rooms.map((r) => {
      const g = new THREE.ShapeGeometry(makeShape(r.points));
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0.002, 0);
      return { room: r, geo: g };
    });

    return { slabGeo: slabG, ceilingGeo: ceilG, roomGeos: rGeos };
  }, [apartment]);

  return (
    <group>
      {/* Architectural Base Floorplate Slab */}
      <mesh geometry={slabGeo} material={mats.slab} receiveShadow castShadow />

      {/* Room Floors (Exact Sinpaş S Material Assignment) */}
      {roomGeos.map(({ room, geo }) => {
        const floorMat =
          room.floorKind === 'oak'
            ? mats.oakFloor
            : room.floorKind === 'tile'
              ? mats.tileFloor
              : room.floorKind === 'terrace'
                ? mats.terraceFloor
                : mats.stoneFloor;
        return (
          <mesh
            key={room.id}
            geometry={geo}
            material={floorMat}
            receiveShadow
            onClick={(e) => {
              if (!isWalkthrough || e.delta > 4) return;
              e.stopPropagation();
              requestWalkTo(e.point.x, e.point.z);
            }}
          />
        );
      })}

      {/* Full Ceiling (Hidden in Dollhouse, Visible in Walkthrough) */}
      <mesh ref={ceiling} geometry={ceilingGeo} material={mats.ceiling} visible={isWalkthrough} />

      {/* Orthogonal Cell-Grid Walls, Baseboards, Windows, Parapets, & Door Lintels */}
      {apartment.walls.map((w, i) => {
        if (w.kind === 'solid') {
          return (
            <group key={`w-${i}`}>
              <mesh position={[w.cx, wallH / 2, w.cz]} material={mats.wall} castShadow receiveShadow>
                <boxGeometry args={[w.sx, wallH, w.sz]} />
              </mesh>
              {/* Subtle crisp architectural baseboard (plintus) in Walkthrough */}
              {isWalkthrough && (
                <mesh position={[w.cx, 0.045, w.cz]} material={mats.wallCap}>
                  <boxGeometry args={[w.sx + 0.018, 0.09, w.sz + 0.018]} />
                </mesh>
              )}
              {!isWalkthrough && (
                <mesh position={[w.cx, wallH + 0.006, w.cz]} material={mats.wallCap}>
                  <boxGeometry args={[w.sx + 0.004, 0.012, w.sz + 0.004]} />
                </mesh>
              )}
            </group>
          );
        }

        if (w.kind === 'window') {
          return (
            <group key={`win-${i}`}>
              {/* Wall below sill (0..0.86m) */}
              <mesh position={[w.cx, sillH / 2, w.cz]} material={mats.wall} castShadow receiveShadow>
                <boxGeometry args={[w.sx, sillH, w.sz]} />
              </mesh>
              {/* Glazing + Anthracite Frame */}
              <mesh
                position={[w.cx, sillH + (Math.min(winTopH, wallH) - sillH) / 2, w.cz]}
                material={mats.glassClear}
              >
                <boxGeometry args={[w.sx > w.sz ? w.sx : .035, Math.max(0.1, Math.min(winTopH, wallH) - sillH), w.sx > w.sz ? .035 : w.sz]} />
              </mesh>
              <mesh position={[w.cx, sillH + 0.025, w.cz]} material={mats.windowFrame}>
                <boxGeometry args={[w.sx, 0.05, w.sz * 0.6]} />
              </mesh>
              {/* Header lintel + Floor-to-ceiling Sheer Linen Curtains in Walkthrough */}
              {isWalkthrough && (
                <>
                  <mesh position={[w.cx, winTopH + (wallH - winTopH) / 2, w.cz]} material={mats.wall} castShadow>
                    <boxGeometry args={[w.sx, wallH - winTopH, w.sz]} />
                  </mesh>
                  <group position={[w.cx, 0, w.cz]} rotation={[0, w.sx > w.sz ? 0 : Math.PI/2, 0]}>
                    {[-1,0,1].map(side => (
                      <mesh key={side} position={[side * (Math.max(w.sx,w.sz)/2-.022), (sillH+winTopH)/2, 0]} material={mats.windowFrame}>
                        <boxGeometry args={[.045,winTopH-sillH,.07]} />
                      </mesh>
                    ))}
                    <mesh position={[0,1.45,0]} material={mats.windowFrame}>
                      <boxGeometry args={[Math.max(w.sx,w.sz),.038,.064]} />
                    </mesh>
                    <Drapes width={Math.max(w.sx,w.sz)} offset={-Math.sign(w.sx>w.sz?w.cz:w.cx)*.275}
                      cloth={mats.drape} sheer={mats.curtainSheer} />
                  </group>
                </>
              )}
            </group>
          );
        }

        if (w.kind === 'parapet') {
          const span = Math.max(w.sx,w.sz);
          const panels = Math.max(1, Math.ceil(span/1.25));
          return <group key={i} position={[w.cx,0,w.cz]} rotation={[0,w.sx>w.sz?0:Math.PI/2,0]}>
            <mesh position={[0,parapetH/2,0]} material={mats.glassClear}>
              <boxGeometry args={[span,parapetH,.017]} />
            </mesh>
            {[.07,parapetH].map(y=><mesh key={y} position={[0,y,0]} material={mats.handrail}>
              <boxGeometry args={[span,.049,.058]} />
            </mesh>)}
            {Array.from({length:panels+1},(_,j)=>
              <mesh key={j} position={[(j/panels-.5)*span,parapetH/2,0]} material={mats.handrail}>
                <boxGeometry args={[.028,parapetH,.042]}/>
              </mesh>)}
          </group>;
        }

        if (w.kind === 'door') {
          return (
            <group key={`dr-${i}`}>
              {w.doorKind==='interior' && isWalkthrough && (
                <group position={[w.cx,0,w.cz]} rotation={[0,w.sx>w.sz?0:Math.PI/2,0]}>
                  {[-1,1].map(sign=><mesh key={sign} material={mats.honeyOak} position={[sign*(Math.max(w.sx,w.sz)/2-.014),doorH/2,0]}>
                    <boxGeometry args={[.041,doorH,Math.min(w.sx,w.sz)+.045]} />
                  </mesh>)}
                  <mesh material={mats.honeyOak} position={[0,doorH-.016,0]}>
                    <boxGeometry args={[Math.max(w.sx,w.sz),.05,Math.min(w.sx,w.sz)+.045]} />
                  </mesh>
                </group>
              )}
              {/* Entrance walnut door panel (closed in Dollhouse; in Walkthrough handled by swinging LobbyAndStairs door!) */}
              {w.doorKind === 'entrance' && !isWalkthrough && (
                <mesh position={[w.cx, Math.min(doorH, wallH) / 2, w.cz]} material={mats.entranceDoor} castShadow>
                  <boxGeometry args={[w.sx * 0.96, Math.min(doorH, wallH), w.sz * 0.45]} />
                </mesh>
              )}
              {/* Door header lintel in Walkthrough mode (keeps doorway open for walking!) */}
              {isWalkthrough && (
                <mesh position={[w.cx, doorH + (wallH - doorH) / 2, w.cz]} material={mats.wall} castShadow>
                  <boxGeometry args={[w.sx, wallH - doorH, w.sz]} />
                </mesh>
              )}
            </group>
          );
        }

        return null;
      })}

      {/* Exact Millimeter-Placed Architectural Designer Furniture */}
      {apartment.furniture.map((item) => (
        <DesignerFurniturePiece key={item.id} item={item} mats={mats} />
      ))}

      {/* Warm Recessed Coffered Ceiling Cove (Gizli LED Tavan) + Spotlights in Walkthrough Mode */}
      {isWalkthrough &&
        apartment.rooms.map((r) => {
          const xs = r.points.map((p) => p[0]);
          const zs = r.points.map((p) => p[1]);
          const rw = Math.max(0.8, Math.max(...xs) - Math.min(...xs) - 0.55);
          const rd = Math.max(0.8, Math.max(...zs) - Math.min(...zs) - 0.55);
          return (
            <group key={`ceil-spot-${r.id}`} position={[r.center[0], 3.26, r.center[1]]}>
              {/* Architectural floating ceiling tray with concealed warm LED perimeter */}
              {r.floorKind === 'oak' && (
                <group>
                  <mesh position={[0, -0.04, 0]} material={mats.ceiling}>
                    <boxGeometry args={[rw, 0.06, rd]} />
                  </mesh>
                  <mesh position={[0, -0.015, rd / 2 + 0.015]} material={mats.warmLed}>
                    <boxGeometry args={[rw, 0.018, 0.02]} />
                  </mesh>
                  <mesh position={[0, -0.015, -rd / 2 - 0.015]} material={mats.warmLed}>
                    <boxGeometry args={[rw, 0.018, 0.02]} />
                  </mesh>
                  <mesh position={[rw / 2 + 0.015, -0.015, 0]} material={mats.warmLed}>
                    <boxGeometry args={[0.02, 0.018, rd]} />
                  </mesh>
                  <mesh position={[-rw / 2 - 0.015, -0.015, 0]} material={mats.warmLed}>
                    <boxGeometry args={[0.02, 0.018, rd]} />
                  </mesh>
                </group>
              )}
              {r.floorKind==='oak' && r.id !== 'R1' && (
                <group position={[0,-.45,0]}>
                  <mesh material={mats.brass} position={[0,.22,0]}><cylinderGeometry args={[.01,.01,.44,16]} /></mesh>
                  <mesh material={mats.lampShade}><cylinderGeometry args={[.34,.34,.21,64]}/></mesh>
                  {[-1,1].map(side=><mesh key={side} position={[0,side*.104,0]} material={mats.brass}>
                    <cylinderGeometry args={[.342,.342,.006,64]}/>
                  </mesh>)}
                  <mesh position={[0,-.108,0]} material={mats.lampShade}><cylinderGeometry args={[.33,.33,.004,64]}/></mesh>
                </group>
              )}
              <mesh position={[0, -0.06, 0]}>
                <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
                <meshStandardMaterial color="#FFF6E5" emissive="#FFDFA8" emissiveIntensity={1.7} toneMapped={false} />
              </mesh>
              <pointLight position={[0, -0.42, 0]} intensity={.84} distance={6.2} decay={2} color="#FFE7C4" />
            </group>
          );
        })}

      {/* Connected Elevator Lobby, Working Elevator, Walkable Staircase & Swinging Front Door in Walkthrough */}
      {isWalkthrough && <LobbyAndStairs entrance={apartment.entrance} />}

      {/* Warm Interior Ceiling Lights in Walkthrough Mode */}
      {isWalkthrough &&
        apartment.rooms.slice(0, 4).map((r) => (
          <pointLight
            key={`light-${r.id}`}
            position={[r.center[0], 2.95, r.center[1]]}
            intensity={.65}
            distance={7.5}
            decay={2}
            color="#FFF2DE"
          />
        ))}

      {/* Interactive Pulsing Room Hotspots in Dollhouse Mode */}
      {stage === 'DOLLHOUSE' &&
        configApt.stops.map((stop, idx) => {
          if (!stop.hotspot) return null;
          return (
            <Html
              key={stop.id}
              position={stop.hotspot}
              center
              distanceFactor={12}
              zIndexRange={[10, 0]}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startWalkthrough(idx);
                }}
                className="group relative flex items-center gap-2 focus:outline-none cursor-pointer"
                title={`Jump to ${stop.roomName}`}
              >
                <span className="relative flex h-5 w-5 items-center justify-center">
                  <span className="hotspot-ring absolute inline-flex h-full w-full rounded-full bg-[#BD8E45]/70" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#1F1F22] ring-2 ring-white shadow-md transition-transform group-hover:scale-125" />
                </span>
                <span className="pointer-events-none whitespace-nowrap rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-[#1F1F22] shadow-md backdrop-blur-md opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  {stop.roomName}
                </span>
              </button>
            </Html>
          );
        })}
    </group>
  );
}

export function ApartmentCutaway() {
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const floor = projectConfig.floors[selectedFloorIndex];
  const [hasExternalModel, setHasExternalModel] = useState(false);

  useEffect(() => {
    let active = true;
    setHasExternalModel(false);
    fetch(floor.modelUrl, { method: 'HEAD' })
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
  }, [floor.modelUrl]);

  if (hasExternalModel) {
    return <ExternalApartmentGLB url={floor.modelUrl} />;
  }
  if (projectConfig.apartmentFallback) {
    return <ProceduralSinpasApartment />;
  }
  return null;
}
