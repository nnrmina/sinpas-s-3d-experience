import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {Unit,label} from '../utils/hall';
import {enterUnit,useHall} from './useHall';
import {useAppStore} from '../store/useAppStore';

export function SwingDoor({width,material,unit}:{width:number;material:THREE.Material;unit?:Unit}){
  const root=useRef<THREE.Group>(null),hinge=useRef<THREE.Group>(null);
  const pos=useMemo(()=>new THREE.Vector3(),[]);
  const side=useRef(1);
  useFrame(({camera},dt)=>{
    if(!root.current||!hinge.current)return;
    root.current.worldToLocal(pos.copy(camera.position));
    const near=Math.abs(pos.x)<width*.5+.52&&Math.abs(pos.z)<1.65;
    if(Math.abs(hinge.current.rotation.y)<.02)side.current=unit||pos.z>0?1:-1;
    hinge.current.rotation.y=THREE.MathUtils.damp(hinge.current.rotation.y,near?side.current*1.55:0,9,dt);
    if(unit&&pos.z>0&&pos.z<.46&&Math.abs(pos.x)<.41){
      const state=useAppStore.getState();
      if(state.walkMode==='FREE'&&!state.playing&&state.selectedFlatLabel!==label(unit,state.currentFloorNumber))enterUnit(unit);
    }
  });
  return <group ref={root}>
    <group ref={hinge} position={[-width/2,0,0]}>
      <mesh position={[width/2,1.04,0]} material={material} castShadow>
        <boxGeometry args={[width,2.065,.044]}/>
      </mesh>
      <mesh position={[width-.136,1,.0]}>
        <boxGeometry args={[.145,.028,.16]}/><meshStandardMaterial color="#bb945b" metalness={.72} roughness={.3}/>
      </mesh>
    </group>
  </group>
}
export function HallDoor({unit,active,mat}:{unit:Unit;active:boolean;mat:THREE.Material}){
  const h=useHall();
  const floor=useAppStore(s=>s.currentFloorNumber);
  const plaque=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=160;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#292221';ctx.fillRect(0,0,512,160);
    ctx.textAlign='center';ctx.fillStyle='#f6dfb4';ctx.font='600 60px sans-serif';
    ctx.fillText(label(unit,floor)+'  ·  '+unit.id,256,70);
    ctx.font='42px sans-serif';ctx.fillText(unit.design+'   '+unit.area.toFixed(2)+' m²',256,130);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
  },[unit,floor]);
  useEffect(()=>()=>plaque.dispose(),[plaque]);
  return <group position={[unit.x,0,unit.z]} rotation={[0,unit.yaw,0]}
    onClick={e=>{e.stopPropagation();if(e.delta>=5)return;
      const target=active?h.insideHall:h.world(unit.x+.32*Math.sin(unit.yaw),unit.z+.32*Math.cos(unit.yaw));
      useAppStore.getState().requestWalkTo(...target,...h.world(unit.x,unit.z))}}>
    {/* Clear the outer face of the active apartment lintel as well as the hall wall. */}
    <mesh position={[0,2.31,.145]}><planeGeometry args={[1.04,.325]}/><meshBasicMaterial map={plaque}/></mesh>
    {[-1,1].map(i=><mesh key={i} position={[i*.539,1.05,.034]} material={mat}><boxGeometry args={[.062,2.1,.112]}/></mesh>)}
    {!active&&<>
      <mesh position={[0,1.05,-.058]}><boxGeometry args={[1.05,2.1,.04]}/><meshBasicMaterial color="#211916"/></mesh>
      <SwingDoor width={1.01} material={mat} unit={unit}/>
    </>}
  </group>
}
