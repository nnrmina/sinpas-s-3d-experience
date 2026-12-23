// Run from the repository root with node scripts/check-routes.mjs.
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: "export * from './src/utils/hall'; export * from './src/utils/planGeometry'; export {projectConfig} from './src/config/projectConfig';",
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', bundle: true, write: false,
});
const { hall,units,getParsedApartment, projectConfig, safeSpot, roomRoute, canStand, pointInPoly } =
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

for (const [code, { stops }] of Object.entries(projectConfig.apartments)) {
  const apt = getParsedApartment(code);
  function destination(room, stop) {
    const [x,z] = safeSpot(apt,stop?.position[0] ?? room.center[0],stop?.position[2] ?? room.center[1],room.id);
    assert.ok(pointInPoly(x,z,room.points) && canStand(apt,x,z), code+' '+room.id);
    return [x,z];
  }
  function check(from,to) {
    const route = roomRoute(apt,from,to);
    assert.deepEqual(route.at(-1),to,code+' route from '+from+' to '+to);
    for (const [x,z] of route) {
      const dx=x-from[0], dz=z-from[1];
      const steps=Math.ceil(Math.hypot(dx,dz)/.02);
      for(let i=1;i<=steps;i++) {
        assert.ok(canStand(apt,from[0]+dx*i/steps,from[1]+dz*i/steps),code+' collision from '+from+' to '+to);
      }
      from=[x,z];
    }
  }
  const rooms=apt.rooms.map(r=>destination(r,stops.find(s=>s.roomId===r.id)));
  for(const a of rooms) for(const b of rooms) check(a,b);
  const tour=stops.map(s=>destination(apt.rooms.find(r=>r.id===s.roomId),s));
  for(let i=1;i<tour.length;i++) check(tour[i-1],tour[i]);
  console.log(code,rooms.length**2,'room pairs,',tour.length,'tour stops passed');
}

for(const block of ['A','B']){
  const flats=units(block);
  assert.equal(flats.length,7);
  for(const u of flats){
    const base=getParsedApartment(u.design);
    const h=hall(base.entrance,u);
    const apt={...base,hallContains:h.contains};
    const stop=projectConfig.apartments[u.design].stops[0];
    const start=safeSpot(apt,stop.position[0],stop.position[2],stop.roomId);
    for(const point of [h.insideHall,h.lobbyCenter,h.elevatorCabin,h.stairsBottom,
      ...flats.map(f=>h.world(f.x+.33*Math.sin(f.yaw),f.z+.33*Math.cos(f.yaw)))]){
      assert.ok(canStand(apt,...point)&&roomRoute(apt,start,point).length,u.id+' cannot reach '+h.local(...point));
    }
  }
  console.log(block,'7 apartment entrances, lift and stairs passed');
}
