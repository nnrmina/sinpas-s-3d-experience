import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { EntranceMeta } from '../utils/planGeometry';
import { useAppStore } from '../store/useAppStore';

import {useHall} from './useHall';
import {HallDoor} from './Doors';
import {getRealPBRAssets} from '../utils/pbrAssets';

export function LobbyAndStairs({ entrance }: { entrance: EntranceMeta }) {
  const currentFloorNumber = useAppStore((s) => s.currentFloorNumber);
  const frontDoorOpen = useAppStore((s) => s.frontDoorOpen);
  const elevatorDoorsOpen = useAppStore((s) => s.elevatorDoorsOpen);
  const setFrontDoorOpen = useAppStore((s) => s.setFrontDoorOpen);
  const setElevatorPanelOpen = useAppStore((s) => s.setElevatorPanelOpen);
  const stepStairsFloor = useAppStore((s) => s.stepStairsFloor);
  const requestWalkTo = useAppStore((s) => s.requestWalkTo);

  const doorPivotRef = useRef<THREE.Group>(null);
  const leftLiftDoorRef = useRef<THREE.Mesh>(null);
  const rightLiftDoorRef = useRef<THREE.Mesh>(null);

  const landmarks=useHall();
  const [ox,oz]=landmarks.world(0,0);
  const core=landmarks.core;
  const nearLift=useAppStore(s=>Math.hypot(s.cameraTelemetry.x-landmarks.elevatorFront[0],s.cameraTelemetry.z-landmarks.elevatorFront[1])<2.9);
  const nearStairs=useAppStore(s=>Math.hypot(s.cameraTelemetry.x-landmarks.stairsBottom[0],s.cameraTelemetry.z-landmarks.stairsBottom[1])<3.4);
  const wallSections=useMemo(()=>{
    const result:{x:number,z:number,w:number,d:number}[]=[];
    for(const sign of [-1,1]){
      const cuts=landmarks.flats.filter(u=>Math.abs(u.z)>1&&Math.sign(u.z)===sign).map(u=>[u.x-.52,u.x+.52]);
      if(sign<0)cuts.push([core-3.3,core+3.3]);
      let left=-6.8;
      for(const [lo,hi] of [...cuts.sort((a,b)=>a[0]-b[0]),[6.8,6.8]]){
        if(lo>left)result.push({x:(lo+left)/2,z:sign*1.32,w:lo-left,d:.1});
        left=hi;
      }
      for(const [z,d] of [[0,.3],[-1.255,.13],[1.255,.13]])result.push({x:sign*6.8,z,w:.1,d});
    }
    return result;
  },[landmarks,core]);

  const mats = useMemo(() => {
    const pbr=getRealPBRAssets();
    return {
      stoneFloor: new THREE.MeshStandardMaterial({ map:pbr.marble.map,color:'#e0cfbb',roughness:.54 }),
      wall: new THREE.MeshStandardMaterial({ map:pbr.wallpaper,color:'#eee6da',roughness:.85 }),
      accentWall: new THREE.MeshStandardMaterial({ color: '#3D3B38', roughness: 0.65 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#F5F2EC', roughness: 0.88, side: THREE.DoubleSide }),
      walnutDoor: new THREE.MeshStandardMaterial({ map:pbr.walnut.map,normalMap:pbr.walnut.normalMap,color:'#a28164',roughness:.45 }),
      brassHandle: new THREE.MeshStandardMaterial({ color: '#D4A95E', roughness: 0.25, metalness: 0.85 }),
      steelDoor: new THREE.MeshStandardMaterial({ color: '#C2C7CE', roughness: 0.24, metalness: 0.82 }),
      liftCabinWall: new THREE.MeshStandardMaterial({ color: '#6E513B', roughness: 0.48 }),
      liftMirror: new THREE.MeshStandardMaterial({ color: '#D8E2EC', roughness: 0.08, metalness: 0.9 }),
      liftFloor: new THREE.MeshStandardMaterial({ color: '#2B2A28', roughness: 0.35 }),
      stairStep: new THREE.MeshStandardMaterial({ color: '#DFDAD1', roughness: 0.72 }),
      stairNose: new THREE.MeshStandardMaterial({ color: '#4A4743', roughness: 0.6 }),
      handrail: new THREE.MeshStandardMaterial({ color: '#232428', roughness: 0.32, metalness: 0.75 }),
    };
  }, []);

  // Animate swinging apartment entrance door & sliding elevator doors smoothly every frame
  useFrame((_, delta) => {
    if (doorPivotRef.current) {
      const targetAngle = frontDoorOpen ? Math.PI * 0.5 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 6)
      );
    }
    const doorOffset = elevatorDoorsOpen ? 0.58 : 0.0;
    if (leftLiftDoorRef.current) {
      leftLiftDoorRef.current.position.x = THREE.MathUtils.lerp(
        leftLiftDoorRef.current.position.x,
        -0.31 - doorOffset,
        Math.min(1, delta * 5)
      );
    }
    if (rightLiftDoorRef.current) {
      rightLiftDoorRef.current.position.x = THREE.MathUtils.lerp(
        rightLiftDoorRef.current.position.x,
        0.31 + doorOffset,
        Math.min(1, delta * 5)
      );
    }
  });

  const doorW = Math.max(entrance.sx, entrance.sz, 0.95);
  const stepCount = 12;

  return (<>
    <group position={[entrance.cx, 0, entrance.cz]} rotation={[0, entrance.lobbyRotY, 0]}>
      {/* ANIMATED SWINGING APARTMENT ENTRANCE DOOR (Opens into lobby/corridor) */}
      <group position={[-doorW / 2, 0, 0]} ref={doorPivotRef}>
        <mesh
          position={[doorW / 2, 1.05, 0]}
          material={mats.walnutDoor}
          onClick={(e) => {
            e.stopPropagation();
            setFrontDoorOpen(!frontDoorOpen);
          }}
        >
          <boxGeometry args={[doorW, 2.1, 0.06]} />
        </mesh>
        {/* Brass door handle on both sides */}
        <mesh position={[doorW - 0.12, 1.02, 0.05]} material={mats.brassHandle}>
          <boxGeometry args={[0.14, 0.03, 0.06]} />
        </mesh>
        <mesh position={[doorW - 0.12, 1.02, -0.05]} material={mats.brassHandle}>
          <boxGeometry args={[0.14, 0.03, 0.06]} />
        </mesh>
      </group>

    </group>
    <group position={[ox,0,oz]} rotation={[0,landmarks.yaw,0]}>
      <mesh position={[0,-.05,0]} material={mats.stoneFloor} receiveShadow onClick={e=>{
        e.stopPropagation();if(e.delta<5)requestWalkTo(e.point.x,e.point.z);
      }}><boxGeometry args={[13.7,.1,2.7]}/></mesh>
      <mesh position={[0,2.94,0]} material={mats.ceiling}><boxGeometry args={[13.7,.1,2.7]}/></mesh>
      {[-6,-4,-2,0,2,4,6].map(x=><mesh key={x} position={[x,2.88,0]}>
        <boxGeometry args={[.065,.02,1.6]}/><meshBasicMaterial color="#fff1cf"/>
      </mesh>)}
      {[-4,0,4].map(x=><pointLight key={x} position={[x,2.18,0]} intensity={2.2} distance={6} color="#ffe3bf"/>)}
      {wallSections.map(({x,z,w,d},i)=><group key={i} position={[x,0,z]}>
        <mesh position={[0,1.45,0]} material={mats.wall}><boxGeometry args={[w,2.9,d]}/></mesh>
        <mesh position={[0,.064,0]} material={mats.accentWall}><boxGeometry args={[w+.018,.128,d+.018]}/></mesh>
      </group>)}
      {landmarks.flats.map(u=><group key={u.id}>
        <mesh position={[u.x,2.5,u.z]} rotation={[0,u.yaw,0]} material={mats.wall}><boxGeometry args={[1.04,.8,.1]}/></mesh>
        <HallDoor unit={u} active={u===landmarks.active} mat={mats.walnutDoor}/>
      </group>)}
      <group position={[core,0,.58]} rotation={[0,Math.PI,0]}>
      <mesh position={[0,-.05,3.08]} material={mats.stoneFloor} onClick={e=>{if(e.delta<5)requestWalkTo(e.point.x,e.point.z)}}><boxGeometry args={[6.6,.1,2.36]}/></mesh>
      <mesh position={[0,3.83,4]} material={mats.ceiling}><boxGeometry args={[6.8,.12,4.6]}/></mesh>
      {[-1,1].map(i=><mesh key={i} position={[i*3.33,1.9,4]} material={mats.wall}><boxGeometry args={[.12,3.8,4.4]}/></mesh>)}
      <mesh position={[0,1.9,6.2]} material={mats.wall}><boxGeometry args={[6.8,3.8,.12]}/></mesh>
      <mesh position={[0,3.35,1.9]} material={mats.wall}><boxGeometry args={[6.8,.94,.12]}/></mesh>
      <pointLight position={[0,2.95,3]} intensity={5} distance={8} color="#FFF3DF"/>
      {/* Back Wall beside elevator */}
      <mesh position={[-3.2, 1.65, 4.3]} material={mats.accentWall}>
        <boxGeometry args={[1.35, 3.3, 0.18]} />
      </mesh>
      <mesh position={[0.15, 1.65, 4.3]} material={mats.accentWall}>
        <boxGeometry args={[2.8, 3.3, 0.18]} />
      </mesh>
      {/* Header above Elevator Opening */}
      <mesh position={[-1.9, 2.75, 4.3]} material={mats.accentWall}>
        <boxGeometry args={[1.4, 1.1, 0.22]} />
      </mesh>

      {/* WORKING WALKABLE ELEVATOR CABIN (x = -1.9, z = 4.3..6.1) */}
      <group position={[-1.9, 0, 5.2]}>
        {/* Cabin Floor (clickable to step right inside the elevator!) */}
        <mesh
          position={[0, 0.005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.liftFloor}
          onClick={(e) => {
            e.stopPropagation();
            requestWalkTo(landmarks.elevatorCabin[0], landmarks.elevatorCabin[1], landmarks.lobbyCenter[0], landmarks.lobbyCenter[1]);
            setElevatorPanelOpen(true);
          }}
        >
          <planeGeometry args={[1.7, 1.8]} />
        </mesh>
        {/* Cabin Ceiling */}
        <mesh position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceiling}>
          <planeGeometry args={[1.7, 1.8]} />
        </mesh>
        {/* Back Mirror Wall */}
        <mesh position={[0, 1.28, 0.88]} material={mats.liftMirror}>
          <boxGeometry args={[1.66, 2.56, 0.06]} />
        </mesh>
        {/* Left & Right Warm Walnut Cabin Walls */}
        <mesh position={[-0.84, 1.28, 0]} material={mats.liftCabinWall}>
          <boxGeometry args={[0.06, 2.56, 1.8]} />
        </mesh>
        <mesh position={[0.84, 1.28, 0]} material={mats.liftCabinWall}>
          <boxGeometry args={[0.06, 2.56, 1.8]} />
        </mesh>
        {/* Brass Cabin Handrail */}
        <mesh position={[0, 0.96, 0.78]} material={mats.brassHandle}>
          <boxGeometry args={[1.4, 0.04, 0.04]} />
        </mesh>

        {/* Sliding Brushed-Steel Elevator Double Doors (at z = -0.9) */}
        <mesh ref={leftLiftDoorRef} position={[-0.31, 1.12, -0.88]} material={mats.steelDoor}>
          <boxGeometry args={[0.62, 2.24, 0.05]} />
        </mesh>
        <mesh ref={rightLiftDoorRef} position={[0.31, 1.12, -0.88]} material={mats.steelDoor}>
          <boxGeometry args={[0.62, 2.24, 0.05]} />
        </mesh>

        {/* Floating Interactive Elevator Indicator & Ride Button */}
        {nearLift && <Html position={[0, 2.38, -0.96]} center distanceFactor={8}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              requestWalkTo(landmarks.elevatorCabin[0], landmarks.elevatorCabin[1], landmarks.lobbyCenter[0], landmarks.lobbyCenter[1]);
              setElevatorPanelOpen(true);
            }}
            className="flex items-center gap-2 whitespace-nowrap rounded-full bg-[#161618]/90 hover:bg-[#161618] border border-[#D4A95E]/70 px-3 py-1 text-[11px] font-semibold text-[#F0E1C7] shadow-lg cursor-pointer transition-transform hover:scale-105"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-[#D4A95E] animate-pulse" />
            LİFT · {String(currentFloorNumber).padStart(2, '0')} · Mərtəbə seç
          </button>
        </Html>}
      </group>

      {/* WALKABLE 3D STAIRCASE (Pilləkən — x = +1.3..+3.1, z = 1.9..5.5) */}
      <group position={[2.2, 0, 1.9]}>
        {/* Ascending Flight Steps (Walkable with WASD!) */}
        {Array.from({ length: stepCount }).map((_, idx) => {
          const stepD = 0.28;
          const stepH = 0.16;
          const y = (idx + 1) * stepH;
          const z = idx * stepD + stepD / 2;
          return (
            <group key={idx} position={[0, y / 2, z]}>
              <mesh
                material={mats.stairStep}
                castShadow
                receiveShadow
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.delta <= 4) requestWalkTo(e.point.x, e.point.z);
                }}
              >
                <boxGeometry args={[1.8, y, stepD - 0.008]} />
              </mesh>
              <mesh position={[0, y / 2 + 0.006, -stepD / 2 + 0.015]} material={mats.stairNose}>
                <boxGeometry args={[1.8, 0.012, 0.03]} />
              </mesh>
            </group>
          );
        })}

        {/* Upper Stair Landing */}
        <mesh position={[0, 1.92, 3.9]} material={mats.stairStep} receiveShadow>
          <boxGeometry args={[2.1, 0.18, 1.3]} />
        </mesh>

        {/* Left & Right Metal Stair Handrails */}
        <mesh position={[-0.86, 1.55, 1.7]} rotation={[-0.52, 0, 0]} material={mats.handrail}>
          <boxGeometry args={[0.05, 0.05, 3.85]} />
        </mesh>
        <mesh position={[0.86, 1.55, 1.7]} rotation={[-0.52, 0, 0]} material={mats.handrail}>
          <boxGeometry args={[0.05, 0.05, 3.85]} />
        </mesh>

        {/* Interactive Stair Buttons: Climb Up (+1) / Go Down (-1) */}
        {nearStairs && <Html position={[0, 2.55, 2.8]} center distanceFactor={9}>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <button
              onClick={(e) => {
                e.stopPropagation();
                stepStairsFloor(1);
              }}
              disabled={currentFloorNumber >= 15}
              className="rounded-full bg-[#1F1F22]/90 hover:bg-[#D4A95E] hover:text-[#161618] disabled:opacity-40 text-white border border-white/20 px-3 py-1 text-[10px] font-semibold shadow-lg transition-colors cursor-pointer"
            >
              ↑ Pilləkənlə qalx ({Math.min(15, currentFloorNumber + 1)})
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                stepStairsFloor(-1);
              }}
              disabled={currentFloorNumber <= 2}
              className="rounded-full bg-white/90 hover:bg-[#1F1F22] hover:text-white disabled:opacity-40 text-[#1F1F22] border border-black/15 px-3 py-1 text-[10px] font-semibold shadow-lg transition-colors cursor-pointer"
            >
              ↓ En ({Math.max(2, currentFloorNumber - 1)})
            </button>
          </div>
        </Html>}
      </group>
      </group>
    </group></>
  );
}
