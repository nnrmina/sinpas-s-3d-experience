import { useMemo } from 'react';
import * as THREE from 'three';

type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;
const { sin, cos, PI, exp, abs } = Math;

// UVs follow the fabric as it folds over edges.
function surface(cols: number, rows: number, sample: Surface) {
  const geo = new THREE.PlaneGeometry(1,1,cols,rows);
  const pos = geo.attributes.position;
  for (let i=0; i<pos.count; i++) {
    pos.setXYZ(i,...sample((i%(cols+1))/cols, Math.floor(i/(cols+1))/rows));
  }
  geo.computeVertexNormals();
  return geo;
}

export function Cushion({width,height,material,position,rotation}: {
  width:number; height:number; material:THREE.Material; position:Point; rotation:Point;
}) {
  const shapes = useMemo(() => {
    function pillow(u:number,v:number,side:number):Point {
      const x=u*2-1,y=v*2-1;
      const edge=(1-x*x)*(1-y*y);
      const fold=sin(27*x+3*y)*sin(12*y+2*x)+.6*cos(41*y+6*x);
      const loft=Math.pow(Math.max(0,edge),.46);
      return [width*x*(.47+.03*y*y),height*y*(.47+.03*x*x),
        side*loft*(.106+.007*fold*(1-edge))+.019*sin(4*x+2*y)];
    }
    const seam:THREE.Vector3[]=[];
    for(let i=0;i<40;i++){
      const t=i%10/10;
      const [u,v]=[[t,0],[1,t],[1-t,1],[0,1-t]][Math.floor(i/10)];
      seam.push(new THREE.Vector3(...pillow(u,v,0)));
    }
    return [
      surface(36,32,(u,v)=>pillow(1-u,v,1)),
      surface(36,32,(u,v)=>pillow(u,v,-1)),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam,true),100,.0035,5,true)
    ];
  },[width,height]);
  return <group position={position} rotation={rotation}>
    {shapes.map((geometry,i)=><mesh key={i} geometry={geometry} material={material} castShadow receiveShadow />)}
  </group>;
}

export function BedLinen({w,d,linen,throwMat}:{w:number;d:number;linen:THREE.Material;throwMat:THREE.Material}) {
  const layers=useMemo(()=>[0,1,2].map(layer=>surface(108,layer===0?64:24,(u,v)=>{
    const blanket=layer===2;
    const fold=layer===1;
    const x=(u-.5)*(w+(blanket?.96:.78));
    const z=fold ? -.5*d+.66+.28*v : blanket ? .10*d+.30*d*v : -.5*d+.64+(d-.28)*v;
    const a=Math.max(0,abs(x)-w/2+.06);
    const b=Math.max(0,z-d/2+.08);
    const fall=(t:number)=>t-.085*(1-exp(-t/.085));
    const ripple=.009*sin(18*x+4*z+sin(11*z))+.006*cos(33*x-8*z)+.003*sin(69*x+9*z);
    const quilting=.0016*(sin(72*x+sin(7*z))+sin(72*z+sin(14*x)));
    const height=.626+(fold?.026+.015*sin(PI*v):blanket?.039:0);
    return [x-Math.sign(x)*(fall(a)-(blanket?.028:fold?.012:0)*(1-exp(-16*a)))+a*.042*sin(29*z+3*a),
      height-fall(a)-fall(b)+ripple+quilting+(blanket?.011*sin(22*x+4*v):0),
      z-fall(b)+b*.053*sin(34*x)+.009*sin(7*x)];
  })),[w,d]);
  return <>{layers.map((geometry,i)=><mesh key={i} geometry={geometry}
    material={i===2?throwMat:linen} castShadow receiveShadow />)}</>;
}

export function Drapes({width,offset,cloth,sheer}:{width:number;offset:number;cloth:THREE.Material;sheer:THREE.Material}){
  const panels=useMemo(()=>[0,1].map(layer=>surface(98,32,(u,v)=>{
    const phase=2*PI*(u*7+.14*sin(10*u+v*2)+.028*sin(29*u+v*5));
    const wave=sin(phase)+.14*sin(2*phase);
    return [(layer?-.30:-.13)+u*(layer?.51:.61)*(1+.09*v),
      3.29-3.24*v+.013*wave*v,
      Math.sign(offset)*((layer?-.098:.042)+(.052+v*.017)*wave)];
  })),[offset]);
  return <>{[-1,1].map(side=><group key={side} position={[side*width/2,0,offset]} scale={[side,1,1]}>
    {panels.map((geometry,i)=><mesh key={i} geometry={geometry} material={i?sheer:cloth} receiveShadow />)}
  </group>)}</>;
}
