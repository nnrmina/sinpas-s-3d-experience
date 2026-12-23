import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import mertebeRaw from '../data/plans/mertebe-global.json';
import { ApartmentTypeCode, projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';

interface GlobalCommonArea {
  stair_lift_box: [number, number, number, number];
  stair: [number, number, number, number];
  lifts: [number, number, number, number][];
  narrow_shafts: [number, number, number, number][];
  walls: [number, number, number, number][];
  common_zone_rects: [number, number, number, number][];
}

interface GlobalPosition {
  block: 'A' | 'B';
  design: ApartmentTypeCode;
  floor_index: number;
  totals: { total_m2: number };
  outline: [number, number][];
  rooms: { id: string; name_az: string; area_m2: number; loggia: boolean; polygon: [number, number][] }[];
}

interface GlobalFloorData {
  common_areas: Record<'A' | 'B', GlobalCommonArea>;
  positions: Record<string, GlobalPosition>;
}

const data = mertebeRaw as unknown as GlobalFloorData;

// Center of the entire 56.2m x 21.0m building footprint in global mm
const CENTER_X_MM = 33982;
const CENTER_Y_MM = 21689;

// Scale 1:1 in meters, centered at [0, 0, 0]
function mmToM(xMm: number, yMm: number): [number, number] {
  return [(xMm - CENTER_X_MM) / 1000, (yMm - CENTER_Y_MM) / 1000];
}

function rectToBox(r: [number, number, number, number]) {
  const [x0, z0] = mmToM(r[0], r[1]);
  const [x1, z1] = mmToM(r[2], r[3]);
  return {
    cx: (x0 + x1) / 2,
    cz: (z0 + z1) / 2,
    sx: Math.abs(x1 - x0),
    sz: Math.abs(z1 - z0),
    minX: Math.min(x0, x1),
    maxX: Math.max(x0, x1),
    minZ: Math.min(z0, z1),
    maxZ: Math.max(z0, z1),
  };
}

const DESIGN_TINT: Record<ApartmentTypeCode, string> = {
  '3S': '#E8D5B0',
  '2S': '#C8D8C8',
  '1S59': '#D8CCE0',
  '1S58': '#ECCDC0',
  '1K': '#C9D8E6',
};

/**
 * Renders a detailed 3D Staircase (2 flights + landing + divider wall + handrails)
 * and 2 Elevators (shafts, brushed steel doors, illuminated cabins) for Block A or Block B
 */
function ElevatorAndStairCore({
  block,
  core,
  mats,
}: {
  block: 'A' | 'B';
  core: GlobalCommonArea;
  mats: Record<
    'brassIndicator' | 'coreWall' | 'corridorFloor' | 'handrail' | 'liftCabin' |
    'liftShaft' | 'shaftBlock' | 'stairConcrete' | 'stairStep' | 'steelDoor',
    THREE.Material
  >;
}) {
  const stairBox = rectToBox(core.stair);
  const lifts = core.lifts.map(rectToBox);
  const walls = core.walls.map(rectToBox);
  const shafts = core.narrow_shafts.map(rectToBox);
  const zones = core.common_zone_rects.map(rectToBox);

  // Build 10 realistic 3D steps per flight (left flight going up, right flight going down)
  const stepCount = 10;
  const flightW = stairBox.sx * 0.44;
  const runLength = stairBox.sz * 0.68;
  const stepDepth = runLength / stepCount;
  const stepRise = 1.4 / stepCount;

  const coreCenter = rectToBox(core.stair_lift_box);

  return (
    <group>
      {/* Light Stone Common Corridor & Lobby Floors */}
      {zones.map((z, i) => (
        <mesh key={`cz-${block}-${i}`} position={[z.cx, 0.015, z.cz]} material={mats.corridorFloor} receiveShadow>
          <boxGeometry args={[z.sx, 0.03, z.sz]} />
        </mesh>
      ))}

      {/* Core Concrete Enclosure Walls */}
      {walls.map((w, i) => (
        <mesh key={`cw-${block}-${i}`} position={[w.cx, 0.85, w.cz]} material={mats.coreWall} castShadow receiveShadow>
          <boxGeometry args={[Math.max(0.14, w.sx), 1.7, Math.max(0.14, w.sz)]} />
        </mesh>
      ))}

      {/* Technical Shafts */}
      {shafts.map((s, i) => (
        <mesh key={`sh-${block}-${i}`} position={[s.cx, 0.85, s.cz]} material={mats.shaftBlock} castShadow>
          <boxGeometry args={[s.sx, 1.7, s.sz]} />
        </mesh>
      ))}

      {/* TWO-FLIGHT 3D STAIRCASE (İki marşlı pilləkən) */}
      <group>
        {/* Top & Bottom Landings */}
        <mesh
          position={[stairBox.cx, 0.08, stairBox.minZ + stairBox.sz * 0.1]}
          material={mats.stairConcrete}
          receiveShadow
        >
          <boxGeometry args={[stairBox.sx - 0.1, 0.16, stairBox.sz * 0.18]} />
        </mesh>
        <mesh
          position={[stairBox.cx, 1.42, stairBox.maxZ - stairBox.sz * 0.1]}
          material={mats.stairConcrete}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[stairBox.sx - 0.1, 0.16, stairBox.sz * 0.18]} />
        </mesh>

        {/* Flight 1 (Ascending steps) */}
        {Array.from({ length: stepCount }).map((_, idx) => {
          const y = (idx + 1) * stepRise;
          const z = stairBox.minZ + stairBox.sz * 0.18 + idx * stepDepth + stepDepth / 2;
          return (
            <mesh
              key={`st1-${block}-${idx}`}
              position={[stairBox.cx - stairBox.sx * 0.25, y / 2, z]}
              material={mats.stairStep}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[flightW, y, stepDepth - 0.015]} />
            </mesh>
          );
        })}

        {/* Flight 2 (Upper return steps) */}
        {Array.from({ length: stepCount }).map((_, idx) => {
          const y = 1.4 + (idx + 1) * (0.55 / stepCount);
          const z = stairBox.maxZ - stairBox.sz * 0.18 - idx * stepDepth - stepDepth / 2;
          return (
            <mesh
              key={`st2-${block}-${idx}`}
              position={[stairBox.cx + stairBox.sx * 0.25, y - 0.12, z]}
              material={mats.stairStep}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[flightW, 0.22, stepDepth - 0.015]} />
            </mesh>
          );
        })}

        {/* Dark Metal Stair Handrail */}
        <mesh
          position={[stairBox.cx, 1.55, stairBox.cz]}
          rotation={[0.3, 0, 0]}
          material={mats.handrail}
        >
          <boxGeometry args={[0.06, 0.06, runLength]} />
        </mesh>
      </group>

      {/* TWO 3D ELEVATORS (2 Lift per Block) */}
      {lifts.map((lf, i) => (
        <group key={`lift-${block}-${i}`} position={[lf.cx, 0, lf.cz]}>
          {/* Elevator Shaft Outer Casing */}
          <mesh position={[0, 1.05, 0]} material={mats.liftShaft} castShadow receiveShadow>
            <boxGeometry args={[lf.sx, 2.1, lf.sz]} />
          </mesh>
          {/* Recessed Warm-Lit Elevator Cabin Interior visible from top */}
          <mesh position={[0, 1.12, 0]} material={mats.liftCabin}>
            <boxGeometry args={[lf.sx - 0.28, 1.92, lf.sz - 0.28]} />
          </mesh>
          {/* Brushed Stainless Steel Elevator Double Doors facing the lobby */}
          <mesh
            position={[block === 'A' ? lf.sx / 2 + 0.02 : -lf.sx / 2 - 0.02, 1.0, 0]}
            material={mats.steelDoor}
          >
            <boxGeometry args={[0.06, 1.9, lf.sz * 0.56]} />
          </mesh>
          {/* Illuminated Brass Elevator Indicator Strip */}
          <mesh
            position={[block === 'A' ? lf.sx / 2 + 0.06 : -lf.sx / 2 - 0.06, 1.98, 0]}
            material={mats.brassIndicator}
          >
            <boxGeometry args={[0.04, 0.08, 0.45]} />
          </mesh>
        </group>
      ))}

      {/* Clear Floating Core Label (Elevators & Stairs) */}
      <Html position={[coreCenter.cx, 2.55, coreCenter.cz]} center distanceFactor={28} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full bg-[#1F1F22]/90 px-3 py-1 text-[10px] font-semibold tracking-wider text-[#F0E1C7] shadow-lg backdrop-blur-md border border-[#D4A95E]/40">
          {block} BLOK · 2 LİFT & PİLLƏKƏN
        </div>
      </Html>
    </group>
  );
}

/**
 * Full 14-Apartment Floorplan Cutaway (A blok + B blok + 4 Elevators + 2 Staircases + Corridors)
 * Clicking any apartment opens its furnished 3D cutaway & walkthrough!
 */
export function FullFloorCutaway() {
  const block=useAppStore(s=>s.block);
  const center=block==='A'?-14.2:14.2;
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const setSelectedDesign = useAppStore((s) => s.setSelectedDesign);
  const setDollhouseMode = useAppStore((s) => s.setDollhouseMode);
  const [hoveredPos, setHoveredPos] = useState<string | null>(null);

  const floorNum = projectConfig.floors[selectedFloorIndex].floorIndex;

  const mats = useMemo(() => {
    return {
      slab: new THREE.MeshStandardMaterial({ color: '#DCD7CE', roughness: 0.85 }),
      corridorFloor: new THREE.MeshStandardMaterial({ color: '#F3EFE8', roughness: 0.55 }),
      coreWall: new THREE.MeshStandardMaterial({ color: '#3B3B3F', roughness: 0.72 }),
      shaftBlock: new THREE.MeshStandardMaterial({ color: '#8A867F', roughness: 0.8 }),
      stairConcrete: new THREE.MeshStandardMaterial({ color: '#D6D2CA', roughness: 0.75 }),
      stairStep: new THREE.MeshStandardMaterial({ color: '#EAE6DF', roughness: 0.65 }),
      handrail: new THREE.MeshStandardMaterial({ color: '#1F1F22', roughness: 0.35, metalness: 0.7 }),
      liftShaft: new THREE.MeshStandardMaterial({ color: '#2B2D32', roughness: 0.5, metalness: 0.4 }),
      liftCabin: new THREE.MeshStandardMaterial({
        color: '#FFF3DC',
        emissive: '#F5C478',
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
      steelDoor: new THREE.MeshStandardMaterial({ color: '#C6CCD2', roughness: 0.22, metalness: 0.85 }),
      brassIndicator: new THREE.MeshStandardMaterial({
        color: '#E6B86A',
        emissive: '#E6B86A',
        emissiveIntensity: 1.2,
      }),
      wallOuter: new THREE.MeshStandardMaterial({ color: '#EFEBE3', roughness: 0.75 }),
      wallHover: new THREE.MeshStandardMaterial({ color: '#F5D399', roughness: 0.5 }),
      flatHover: new THREE.MeshStandardMaterial({ color: '#F5C478', roughness: 0.62 }),
      roomHover: new THREE.MeshStandardMaterial({ color: '#F8D79E', roughness: 0.58 }),
      loggia: new THREE.MeshStandardMaterial({ color: '#E4E0D8', roughness: 0.58 }),
    };
  }, []);

  const designMats = useMemo<Record<ApartmentTypeCode, THREE.MeshStandardMaterial>>(() => ({
    '3S': new THREE.MeshStandardMaterial({ color: DESIGN_TINT['3S'], roughness: 0.6 }),
    '2S': new THREE.MeshStandardMaterial({ color: DESIGN_TINT['2S'], roughness: 0.6 }),
    '1S59': new THREE.MeshStandardMaterial({ color: DESIGN_TINT['1S59'], roughness: 0.6 }),
    '1S58': new THREE.MeshStandardMaterial({ color: DESIGN_TINT['1S58'], roughness: 0.6 }),
    '1K': new THREE.MeshStandardMaterial({ color: DESIGN_TINT['1K'], roughness: 0.6 }),
  }), []);

  // Prebuild flat shapes for all 14 apartments
  const flats = useMemo(() => {
    return Object.entries(data.positions).map(([posId, pos]) => {
      const pts = pos.outline.map(([x, y]) => mmToM(x, y));
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;

      const shape = new THREE.Shape();
      pts.forEach(([x, z], idx) => {
        if (idx === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();

      const floorGeo = new THREE.ShapeGeometry(shape);
      floorGeo.rotateX(-Math.PI / 2);
      floorGeo.translate(0, 0.04, 0);

      // Perimeter wall segments from outline polygon
      const wallSegs: { cx: number; cz: number; len: number; rotY: number }[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len > 0.15) {
          wallSegs.push({
            cx: (a[0] + b[0]) / 2,
            cz: (a[1] + b[1]) / 2,
            len,
            rotY: -Math.atan2(dz, dx),
          });
        }
      }

      // Interior room divider lines
      const roomGeos = pos.rooms.map((r) => {
        const rpts = r.polygon.map(([x, y]) => mmToM(x, y));
        const rShape = new THREE.Shape();
        rpts.forEach(([x, z], idx) => {
          if (idx === 0) rShape.moveTo(x, -z);
          else rShape.lineTo(x, -z);
        });
        rShape.closePath();
        const g = new THREE.ShapeGeometry(rShape);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0.055, 0);
        return { id: r.id, loggia: r.loggia, geo: g };
      });

      const flatNumber = (floorNum - 2) * 7 + pos.floor_index;
      const officialCode = `${pos.block}-${flatNumber}`;

      return {
        posId,
        officialCode,
        pos,
        cx,
        cz,
        floorGeo,
        roomGeos,
        wallSegs,
      };
    });
  }, [floorNum]);

  return (
    <group position={[-center,0,0]}>
      <mesh position={[center,-.18,0]} material={mats.slab} receiveShadow>
        <boxGeometry args={[28.6,.36,22]} />
      </mesh>
      <ElevatorAndStairCore block={block} core={data.common_areas[block]} mats={mats} />
      {flats.filter(f=>f.pos.block===block).map(({ posId, officialCode, pos, cx, cz, floorGeo, roomGeos, wallSegs }) => {
        const isHovered = hoveredPos === posId;
        const designMat = designMats[pos.design];

        return (
          <group
            key={posId}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              setHoveredPos(posId);
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
              setHoveredPos(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              if (e.delta <= 5) {
                setSelectedDesign(pos.design, officialCode);
                setDollhouseMode('APARTMENT');
              }
            }}
          >
            {/* Apartment Base Floor */}
            <mesh geometry={floorGeo} material={isHovered ? mats.flatHover : designMat} receiveShadow />

            {/* Individual Room Insets */}
            {roomGeos.map((rg) => (
              <mesh
                key={rg.id}
                geometry={rg.geo}
                material={rg.loggia ? mats.loggia : isHovered ? mats.roomHover : designMat}
                receiveShadow
              />
            ))}

            {/* Raised Architectural Cutaway Perimeter Walls */}
            {wallSegs.map((s, idx) => (
              <mesh
                key={idx}
                position={[s.cx, 0.65, s.cz]}
                rotation={[0, s.rotY, 0]}
                material={isHovered ? mats.wallHover : mats.wallOuter}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[s.len, 1.3, 0.22]} />
              </mesh>
            ))}

            {/* Interactive Apartment Code Badge (A-1 .. B-7) */}
            <Html position={[cx, 1.65, cz]} center distanceFactor={26} zIndexRange={[8, 0]}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDesign(pos.design, officialCode);
                  setDollhouseMode('APARTMENT');
                }}
                className={`flex flex-col items-center rounded-xl px-2.5 py-1 shadow-md backdrop-blur-md border transition-all cursor-pointer ${
                  isHovered
                    ? 'bg-[#1F1F22] text-white border-[#D4A95E] scale-110'
                    : 'bg-white/90 text-[#1F1F22] border-black/15 hover:bg-[#1F1F22] hover:text-white'
                }`}
              >
                <span className="text-[11px] font-bold tracking-wide leading-none">
                  {officialCode} · {posId}
                </span>
                <span className="text-[9px] opacity-75 mt-0.5 whitespace-nowrap">
                  {pos.design} · {pos.totals.total_m2.toFixed(1)} m²
                </span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
