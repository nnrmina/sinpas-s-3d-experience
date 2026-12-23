// node scripts/bake-daylight.mjs (requires g++ with OpenMP)
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const bundle=await build({stdin:{contents:"export * from './src/utils/planGeometry'",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {getParsedApartment}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const dir=mkdtempSync(tmpdir()+'/daylight-');
mkdirSync('src/data/daylight',{recursive:true});
try {
execFileSync('g++',['-O3','-fopenmp','-std=c++17','scripts/daylight.cpp','-o',dir+'/bake']);
for(const code of ['3S','2S','1K','1S58','1S59']){
 const apt=getParsedApartment(code);
 const cells=[];
 function box(x,z,w,d,b,t,k){cells.push([x-w/2,x+w/2,b,t,z-d/2,z+d/2,k].join(' '))}
 for(const w of apt.walls){
   const add=(b,t,k)=>box(w.cx,w.cz,w.sx,w.sz,b,t,k);
   if(w.kind==='solid')add(0,3.3,69);
   if(w.kind==='door')add(2.1,3.3,65);
   if(w.kind==='window'){add(0,.19,67);add(.19,2.7,255);add(2.7,3.3,68)}
   if(w.kind==='parapet')add(0,3.3,255);
 }
 for(const f of apt.furniture){
   const rot=Math.abs(Math.sin(f.rotY))>.7;
   const add=(w,d,b,t,k,offset=0)=>box(f.cx+offset*Math.sin(f.rotY),f.cz+offset*Math.cos(f.rotY),rot?d:w,rot?w:d,b,t,k);
   const {type,w,d}=f;
   if(type.startsWith('bed')){add(w,d,0,.56,54);add(w,.14,0,1.26,46,-d/2+.08)}
   if(type.startsWith('sofa')||type.includes('chair')){add(w,d,.1,.45,45);add(w,.22,.43,.92,46,-d/2+.11)}
   if(type==='wardrobe'||type==='fridge')add(w,d,0,type==='fridge'?2:2.42,32);
   if(type==='kitchen_line'){add(w,d,0,.9,32);add(w,d*.54,1.5,2.38,46,-d*.18)}
   if(type.startsWith('dining'))add(w,d*.55,.68,.78,34);
   if(['tv_unit','coffee_table','nightstand','dresser','shoe_cabinet'].includes(type))add(w,d,.07,.43,32);
 }
 execFileSync(dir+'/bake',['src/data/daylight/'+code+'.bin'],{input:cells.join('\n'),env:{...process.env,OMP_NUM_THREADS:'12'}});
 console.log(code);
}
} finally {rmSync(dir,{recursive:true,force:true})}
