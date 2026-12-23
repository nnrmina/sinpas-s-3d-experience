import React, { useMemo } from 'react';
import * as THREE from 'three';

// Instanced leaves grow along branching, tapered stems in the pot's local frame.
export function OliveTree({height,vase=false}:{height:number;vase?:boolean}) {
  const tree=useMemo(()=>{
    let seed=137;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const V=THREE.Vector3;
    const leaves: THREE.Matrix4[]=[], branches:THREE.Matrix4[]=[];
    const up=new V(0,1,0), obj=new THREE.Object3D();
    const stem=(from:THREE.Vector3,to:THREE.Vector3,r:number)=>{
      obj.position.lerpVectors(from,to,.5);
      obj.quaternion.setFromUnitVectors(up,to.clone().sub(from).normalize());
      obj.scale.set(r,to.distanceTo(from)*1.04,r);
      obj.updateMatrix();
      branches.push(obj.matrix.clone());
    };
    const root=new V(0,.4,0);
    stem(root,new V(0,1.18,0),.028);
    for(let i=0;i<19;i++){
      const angle=2.4*i, h=.83+i*.019;
      const reach=.34*(1-i/32)+random()*.09;
      const fork=new V(reach*Math.cos(angle),h+.26+random()*.3,reach*Math.sin(angle));
      stem(new V(0,h,0),fork,.009);
      for(let j=0;j<6;j++){
        const origin=new V(0,h,0).lerp(fork,.46+.54*random());
        const end=origin.clone().add(new V(.32*(random()-.5),.16+random()*.29,.32*(random()-.5)));
        stem(origin,end,.003);
        for(let k=0;k<20;k++){
          obj.position.lerpVectors(origin,end,(k+1)/20);
          const a=k*2.4+angle;
          obj.rotation.set(.7*random(),a,.4+random()*1.6);
          obj.scale.set(.009+random()*.006,.026+random()*.027,.004);
          obj.translateY(obj.scale.y*.85);
          obj.updateMatrix();
          leaves.push(obj.matrix.clone());
        }
      }
    }
    const foliage=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,5),new THREE.MeshStandardMaterial({roughness:.78}),leaves.length);
    const wood=new THREE.InstancedMesh(new THREE.CylinderGeometry(.61,1,1,6),new THREE.MeshStandardMaterial({color:'#59422f'}),branches.length);
    branches.forEach((m,i)=>wood.setMatrixAt(i,m));
    leaves.forEach((m,i)=>{
      foliage.setMatrixAt(i,m);
      foliage.setColorAt(i,new THREE.Color().setHSL(.185+random()*.06,.25+random()*.25,.079+random()*.16));
    });
    foliage.castShadow=wood.castShadow=true;
    return [foliage,wood];
  },[]);
  React.useEffect(()=>()=>tree.forEach(mesh=>{
    mesh.dispose();
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }),[tree]);
  return <group scale={height/2.1}>
    {tree.map(mesh=><primitive key={mesh.uuid} object={mesh}/>)}
    {!vase && <group><mesh position={[0,.245,0]} castShadow receiveShadow>
      <cylinderGeometry args={[.222,.185,.47,56]}/>
      <meshStandardMaterial color="#a78051" roughness={.33} metalness={.68}/>
    </mesh>
    <mesh position={[0,.482,0]}><cylinderGeometry args={[.21,.21,.008,48]}/><meshStandardMaterial color="#32281d"/></mesh></group>}
  </group>;
}
