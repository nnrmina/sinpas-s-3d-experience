// Rebuild browser meshes from the original unpacked glTFs. Reuse their textures.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { MeshoptSimplifier as opt } from 'meshoptimizer';
await opt.ready;
for(const name of ['potted_plant_01','potted_plant_02','dining_chair_02','ceramic_vase_01']){
  const dir='public/models/furniture/'+name+'/';
  const model=JSON.parse(fs.readFileSync(dir+name+'_1k.gltf'));
  const src=fs.readFileSync(dir+model.buffers[0].uri);
  const parts=[];
  let bytes=0,before=0,after=0;
  const read=id=>{
    const a=model.accessors[id],v=model.bufferViews[a.bufferView];
    assert(!v.byteStride && !a.byteOffset && v.buffer===0);
    const Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
    return new Type(src.buffer,src.byteOffset+(v.byteOffset||0),v.byteLength/Type.BYTES_PER_ELEMENT);
  };
  const write=(id,data,count)=>{
    const a=model.accessors[id],v=model.bufferViews[a.bufferView];
    const pad=(4-bytes%4)%4;
    parts.push(Buffer.alloc(pad),Buffer.from(data.buffer,data.byteOffset,data.byteLength));
    v.byteOffset=bytes+pad;v.byteLength=data.byteLength;
    bytes=v.byteOffset+v.byteLength;
    a.count=count;
    delete a.min;delete a.max;
    if(a.type==='VEC3'&&a.componentType===5126){
      a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
      data.forEach((x,i)=>{const k=i%3;a.min[k]=Math.min(a.min[k],x);a.max[k]=Math.max(a.max[k],x)});
    }
  };
  for(const {primitives} of model.meshes)for(const p of primitives){
    const indices=read(p.indices),pos=read(p.attributes.POSITION);
    const ratio=name.startsWith('potted')?.14:.35;
    const [small]=opt.simplify(new Uint32Array(indices),pos,3,3*Math.floor(indices.length*ratio/3),.0025);
    const [remap,n]=opt.compactMesh(small);
    before+=indices.length/3;after+=small.length/3;
    for(const id of Object.values(p.attributes)){
      const source=read(id),size=source.length/model.accessors[id].count;
      const dest=new Float32Array(n*size);
      remap.forEach((to,from)=>{if(to<n)dest.set(source.subarray(from*size,from*size+size),to*size)});
      write(id,dest,n);
    }
    assert(small.every(i=>i<n));
    write(p.indices,new indices.constructor(small),small.length);
  }
  model.buffers[0]={uri:'walk.bin',byteLength:bytes};
  fs.writeFileSync(dir+'walk.bin',Buffer.concat(parts));
  fs.writeFileSync(dir+'walk.gltf',JSON.stringify(model));
  console.log(name,before,after);
}
