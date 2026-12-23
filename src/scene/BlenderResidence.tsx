import {useEffect, useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF,useTexture} from '@react-three/drei';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useAppStore} from '../store/useAppStore';

// Preserve Blender's non-overlapping lightmap atlas. Generate a separate,
// metre-scaled planar projection for the repeating wood, stone and fabric.
function projectUV(g: THREE.BufferGeometry) {
  const {position:p,normal:n,uv}=g.attributes;
  if(uv) g.setAttribute('uv1',uv);
  const surface=new THREE.BufferAttribute(new Float32Array(2*p.count),2);
  for(let i=0;i<p.count;i++) {
    const x=Math.abs(n.getX(i)), y=Math.abs(n.getY(i)), z=Math.abs(n.getZ(i));
    if(y>=x && y>=z) surface.setXY(i,p.getX(i),-p.getZ(i));
    else surface.setXY(i,x>z?p.getZ(i):p.getX(i),p.getY(i));
  }
  g.setAttribute('uv',surface);
}

export function BlenderResidence({code,mats}:{code:string;mats:Record<string,THREE.MeshStandardMaterial>}) {
  const {scene}=useGLTF(new URL(`../data/residences/${code}.glb`,import.meta.url).href);
  const atlas=useTexture(new URL(`../data/residences/${code}.png`,import.meta.url).href);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      for(const other of ['1K','1S58','1S59','2S','3S']){
        if(other===code)continue;
        useGLTF.preload(new URL(`../data/residences/${other}.glb`,import.meta.url).href);
        useTexture.preload(new URL(`../data/residences/${other}.png`,import.meta.url).href);
      }
    },900);
    return ()=>window.clearTimeout(timer);
  },[code]);
  const walk=useAppStore(s=>s.requestWalkTo);
  const model=useMemo(()=>{
    const light=atlas.clone();
    light.flipY=false;
    light.channel=1;
    light.colorSpace=THREE.SRGBColorSpace;
    light.minFilter=THREE.LinearFilter;
    light.generateMipmaps=false;
    light.needsUpdate=true;
    scene.updateMatrixWorld(true);
    const buckets=new Map<string,THREE.BufferGeometry[]>();
    scene.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      const key=node.material.name;
      if(!mats[key]) throw new Error('Unknown Blender material '+key);
      const g=node.geometry.clone();
      projectUV(g);
      g.applyMatrix4(node.matrixWorld);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key)!.push(g);
    });
    const group=new THREE.Group();
    const baked:THREE.MeshStandardMaterial[]=[];
    for(const [key,parts] of buckets){
      const geometry=mergeGeometries(parts);
      for(const part of parts)part.dispose();
      let material=mats[key];
      if(geometry.hasAttribute('uv1')){
        material=material.clone();
        material.lightMap=light;
        material.lightMapIntensity=2.25;
        baked.push(material);
      }
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=key;
      mesh.castShadow=key!=='ceiling';
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    return {group,light,baked,ceiling:group.getObjectByName('ceiling')};
  },[scene,atlas,mats]);
  useFrame(({camera})=>{if(model.ceiling) model.ceiling.visible=camera.position.y<3.08;});
  useEffect(()=>()=> {
    model.group.children.forEach(m=>(m as THREE.Mesh).geometry.dispose());
    model.baked.forEach(m=>m.dispose());
    model.light.dispose();
  },[model]);
  return <primitive object={model.group} onClick={(e:import('@react-three/fiber').ThreeEvent<MouseEvent>)=>{
    if(e.delta>4 || !e.object.name.endsWith('Floor'))return;
    e.stopPropagation();
    walk(e.point.x,e.point.z);
  }}/>;
}
