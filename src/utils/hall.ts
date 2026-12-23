import raw from '../data/plans/mertebe-global.json';
import type {ApartmentTypeCode} from '../config/projectConfig';
import type {EntranceMeta} from './planGeometry';

export type Block='A'|'B';
export function units(block:Block) {
  const side=block==='A'?1:-1;
  return Object.entries(raw.positions).filter(([,p])=>p.block===block).map(([id,p])=>{
    const upper=p.floor_index<=3;
    const design=p.design as ApartmentTypeCode;
    const end=design==='2S'||design==='3S';
    const x=side*(design==='2S'?6.8:design==='3S'?-6.8:design==='1S59'?-4.3:design==='1K'?3.8:4.2);
    const z=(upper?-1:1)*(end?.67:1.32);
    const yaw=end?-Math.sign(x)*Math.PI/2:upper?0:Math.PI;
    return {id,block,design,x,z,yaw,area:p.totals.total_m2,index:p.floor_index};
  });
}
export type Unit=ReturnType<typeof units>[number];
export const label=(u:Unit,floor:number)=>u.block+'-'+((floor-2)*7+u.index);
export function hall(e:EntranceMeta,active:Unit) {
  const yaw=e.lobbyRotY-active.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
  const core=active.block==='A'?-3.4:3.4;
  const world=(x:number,z:number):[number,number]=>[e.cx+c*(x-active.x)+s*(z-active.z),e.cz-s*(x-active.x)+c*(z-active.z)];
  const local=(x:number,z:number):[number,number]=>[active.x+c*(x-e.cx)-s*(z-e.cz),active.z+s*(x-e.cx)+c*(z-e.cz)];
  const coreWorld=(x:number,z:number)=>world(core-x,.58-z);
  return {yaw,core,world,local,active,
    lobbyCenter:world(active.x*.83,0),insideHall:world(active.x-.65*Math.sin(active.yaw),active.z-.65*Math.cos(active.yaw)),
    elevatorFront:coreWorld(-1.9,3),elevatorCabin:coreWorld(-1.9,4.75),stairsMid:coreWorld(2.1,4.9),stairsBottom:coreWorld(2.1,2.3),
    contains(x:number,z:number){
      const [a,b]=local(x,z),u=core-a,v=.58-b;
      return (Math.abs(a)<6.64&&Math.abs(b)<1.17) ||
        (Math.abs(u)<3.2&&v>=1.7&&v<4.08) ||
        (Math.abs(u+1.9)<.48&&v>=4&&v<5.85) ||
        (u>1.4&&u<3&&v>=4&&v<5.6) ||
        (Math.abs((x-e.cx)*e.outZ-(z-e.cz)*e.outX)<.34&&Math.hypot(x-e.cx,z-e.cz)<.45);
    }};
}
