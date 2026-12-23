import plan3S from '../data/plans/3S.json';
import furn3S from '../data/plans/3S.furniture.json';
import plan2S from '../data/plans/2S.json';
import furn2S from '../data/plans/2S.furniture.json';
import plan1S59 from '../data/plans/1S59.json';
import furn1S59 from '../data/plans/1S59.furniture.json';
import plan1S58 from '../data/plans/1S58.json';
import furn1S58 from '../data/plans/1S58.furniture.json';
import plan1K from '../data/plans/1K.json';
import furn1K from '../data/plans/1K.furniture.json';
import { ApartmentTypeCode } from '../config/projectConfig';

export interface RawRoom {
  id: string;
  name_az: string;
  area_m2: number;
  living: boolean;
  loggia: boolean;
  wet: boolean;
  polygon: number[][];
}

export interface RawDoor {
  id: string;
  kind: 'interior' | 'loggia' | 'entrance';
  rooms: string[];
  run: 'x' | 'y';
  span: [number, number];
  wall: [number, number];
  hinge: 'a' | 'b';
  swing: '-' | '+';
}

export interface RawWindow {
  id: string;
  kind: 'window' | 'parapet';
  room: string;
  run: 'x' | 'y';
  span: [number, number];
  wall: [number, number];
}

export interface RawBoxItem {
  id: string;
  polygon: number[][];
}

export interface RawPlan {
  design: string;
  bbox_mm: [number, number, number, number];
  outline: { polygon: number[][]; edges: string[] };
  rooms: RawRoom[];
  doors: RawDoor[];
  windows: RawWindow[];
  shafts?: RawBoxItem[];
  columns?: RawBoxItem[];
}

export interface RawFurnitureItem {
  id: string;
  type: string;
  room: string;
  x0?: number;
  y0?: number;
  x?: number;
  y?: number;
  rot?: number;
  w?: number;
  d?: number;
  mirror?: boolean;
  opts?: Record<string, unknown>;
}

export interface RawFurnitureFile {
  items: RawFurnitureItem[];
}

export interface Box2D {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface ParsedWallBlock {
  cx: number;
  cz: number;
  sx: number;
  sz: number;
  kind: 'solid' | 'window' | 'parapet' | 'door';
  doorKind?: 'interior' | 'loggia' | 'entrance';
}

export interface ParsedRoom {
  id: string;
  name: string;
  area: number;
  floorKind: 'oak' | 'tile' | 'stone' | 'terrace';
  points: [number, number][]; // [x, z] in meters
  center: [number, number];
}

export interface ParsedFurniture {
  id: string;
  type: string;
  room: string;
  cx: number;
  cz: number;
  w: number; // meters
  d: number; // meters
  rotY: number; // radians in Three.js Y-up
  mirror: boolean;
  opts?: Record<string, unknown>;
}

export interface EntranceMeta {
  cx: number;
  cz: number;
  sx: number;
  sz: number;
  /** Outward unit vector from apartment into common corridor */
  outX: number;
  outZ: number;
  /** Rotation Y so local +Z points outward into the lobby */
  lobbyRotY: number;
}

export interface ParsedApartment {
  hallContains?:(x:number,z:number)=>boolean;
  code: ApartmentTypeCode;
  widthM: number;
  depthM: number;
  outlinePoints: [number, number][];
  rooms: ParsedRoom[];
  walls: ParsedWallBlock[];
  furniture: ParsedFurniture[];
  entrance: EntranceMeta;
}

// Default real-world furniture dimensions in mm from 02-planlar/docs/MEBEL.md
const FURNITURE_SIZES_MM: Record<string, [number, number]> = {
  bed_double: [1600, 2000],
  bed_single: [900, 2000],
  nightstand: [450, 400],
  wardrobe: [1800, 600],
  dresser: [1200, 450],
  desk: [1200, 1050],
  sofa_3: [2200, 950],
  sofa_2: [1700, 900],
  armchair: [800, 800],
  coffee_table: [1100, 600],
  side_table: [450, 450],
  tv_unit: [1600, 400],
  rug: [2000, 1400],
  dining_4: [1200, 1700],
  dining_6: [1800, 1700],
  dining_2: [750, 1550],
  kitchen_line: [2400, 600],
  fridge: [600, 650],
  bath: [1700, 750],
  shower: [900, 900],
  wc: [400, 650],
  basin: [600, 450],
  washer: [600, 600],
  shelves: [1200, 400],
  shoe_cabinet: [1000, 350],
  bench: [1000, 400],
  lounge_chair: [650, 650],
  cafe_table: [550, 550],
  plant_l: [700, 700],
  plant_m: [500, 500],
  plant_s: [350, 350],
  floor_lamp: [400, 400],
};

const RAW_PLANS: Record<ApartmentTypeCode, { plan: RawPlan; furn: RawFurnitureFile }> = {
  '3S': { plan: plan3S as unknown as RawPlan, furn: furn3S as unknown as RawFurnitureFile },
  '2S': { plan: plan2S as unknown as RawPlan, furn: furn2S as unknown as RawFurnitureFile },
  '1S59': { plan: plan1S59 as unknown as RawPlan, furn: furn1S59 as unknown as RawFurnitureFile },
  '1S58': { plan: plan1S58 as unknown as RawPlan, furn: furn1S58 as unknown as RawFurnitureFile },
  '1K': { plan: plan1K as unknown as RawPlan, furn: furn1K as unknown as RawFurnitureFile },
};

export function pointInPoly(px: number, py: number, poly: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInRect(px: number, py: number, r: [number, number, number, number]): boolean {
  return px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3];
}

function openingToScanRect(run: 'x' | 'y', span: [number, number], wall: [number, number]): [number, number, number, number] {
  if (run === 'x') {
    return [Math.min(span[0], span[1]), Math.min(wall[0], wall[1]), Math.max(span[0], span[1]), Math.max(wall[0], wall[1])];
  }
  return [Math.min(wall[0], wall[1]), Math.min(span[0], span[1]), Math.max(wall[0], wall[1]), Math.max(span[0], span[1])];
}

function dedupeSorted(vals: number[], eps = 8): number[] {
  const sorted = [...vals].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || v - out[out.length - 1] > eps) {
      out.push(v);
    }
  }
  return out;
}

const cache: Partial<Record<ApartmentTypeCode, ParsedApartment>> = {};

export function getParsedApartment(code: ApartmentTypeCode): ParsedApartment {
  if (cache[code]) return cache[code]!;

  const { plan, furn } = RAW_PLANS[code];
  const W = plan.bbox_mm[2]; // scan X extent (becomes 3D Z depth)
  const H = plan.bbox_mm[3]; // scan Y extent (becomes 3D X width)

  // Convert scan mm (xs, ys) -> centered 3D meters (x, z)
  const to3D = (xs: number, ys: number): [number, number] => {
    const displayX = H - ys;
    const displayY = xs;
    return [(displayX - H / 2) / 1000, (displayY - W / 2) / 1000];
  };

  // 1. Collect orthogonal grid coordinates (exact algorithm from Sinpaş S build_scene.py)
  const xsList: number[] = [];
  const ysList: number[] = [];

  const pushPoly = (poly: number[][]) => {
    for (const [px, py] of poly) {
      xsList.push(px);
      ysList.push(py);
    }
  };

  pushPoly(plan.outline.polygon);
  for (const r of plan.rooms) pushPoly(r.polygon);
  for (const s of plan.shafts ?? []) pushPoly(s.polygon);
  for (const c of plan.columns ?? []) pushPoly(c.polygon);

  const doorRects = plan.doors.map((d) => ({
    door: d,
    rect: openingToScanRect(d.run, d.span, d.wall),
  }));
  const winRects = plan.windows.map((w) => ({
    win: w,
    rect: openingToScanRect(w.run, w.span, w.wall),
  }));

  for (const { rect } of doorRects) {
    xsList.push(rect[0], rect[2]);
    ysList.push(rect[1], rect[3]);
  }
  for (const { rect } of winRects) {
    xsList.push(rect[0], rect[2]);
    ysList.push(rect[1], rect[3]);
  }

  const xs = dedupeSorted(xsList, 6);
  const ys = dedupeSorted(ysList, 6);

  // 2. Classify every grid cell: solid wall, window, parapet, door, or empty room
  const walls: ParsedWallBlock[] = [];

  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      const x0 = xs[i];
      const x1 = xs[i + 1];
      const y0 = ys[j];
      const y1 = ys[j + 1];
      if (x1 - x0 < 12 || y1 - y0 < 12) continue;

      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;

      if (!pointInPoly(mx, my, plan.outline.polygon)) continue;

      // Is it inside a shaft or column? Always solid full-height block!
      const inSolid =
        (plan.shafts ?? []).some((s) => pointInPoly(mx, my, s.polygon)) ||
        (plan.columns ?? []).some((c) => pointInPoly(mx, my, c.polygon));

      const pA = to3D(x0, y0);
      const pB = to3D(x1, y1);
      const minX = Math.min(pA[0], pB[0]);
      const maxX = Math.max(pA[0], pB[0]);
      const minZ = Math.min(pA[1], pB[1]);
      const maxZ = Math.max(pA[1], pB[1]);

      if (inSolid) {
        walls.push({
          cx: (minX + maxX) / 2,
          cz: (minZ + maxZ) / 2,
          sx: maxX - minX,
          sz: maxZ - minZ,
          kind: 'solid',
        });
        continue;
      }

      // Inside a room? Skip wall
      if (plan.rooms.some((r) => pointInPoly(mx, my, r.polygon))) continue;

      // Check window / parapet openings
      const matchedWin = winRects.find(({ rect }) => pointInRect(mx, my, rect));
      if (matchedWin) {
        walls.push({
          cx: (minX + maxX) / 2,
          cz: (minZ + maxZ) / 2,
          sx: maxX - minX,
          sz: maxZ - minZ,
          kind: matchedWin.win.kind === 'parapet' ? 'parapet' : 'window',
        });
        continue;
      }

      // Check door openings
      const matchedDoor = doorRects.find(({ rect }) => pointInRect(mx, my, rect));
      if (matchedDoor) {
        walls.push({
          cx: (minX + maxX) / 2,
          cz: (minZ + maxZ) / 2,
          sx: maxX - minX,
          sz: maxZ - minZ,
          kind: 'door',
          doorKind: matchedDoor.door.kind,
        });
        continue;
      }

      // Otherwise it's a solid structural or partition wall cell
      walls.push({
        cx: (minX + maxX) / 2,
        cz: (minZ + maxZ) / 2,
        sx: maxX - minX,
        sz: maxZ - minZ,
        kind: 'solid',
      });
    }
  }

  // One frame and pair of drapes per opening, even when the grid splits its glazing.
  for (const kind of ['window', 'parapet', 'door', 'solid']) {
    for (const axis of ['x', 'z'] as const) {
      const c = axis === 'x' ? 'cx' : 'cz', size = axis === 'x' ? 'sx' : 'sz';
      const other = axis === 'x' ? 'cz' : 'cx', span = axis === 'x' ? 'sz' : 'sx';
      for (const w of walls.filter(w => w.kind === kind)) {
        if (!walls.includes(w)) continue;
        let i;
        while ((i = walls.findIndex(v => v.kind === w.kind && v.doorKind === w.doorKind &&
          Math.abs(v[other]-w[other]) < .001 && Math.abs(v[span]-w[span]) < .001 &&
          Math.abs(v[c]-w[c]-(v[size]+w[size])/2) < .001)) >= 0) {
          const [v] = walls.splice(i, 1);
          w[c] += v[size]/2;
          w[size] += v[size];
        }
      }
    }
  }

  // 3. Parse rooms with floor materials matching README 5.3
  const rooms: ParsedRoom[] = plan.rooms.map((r) => {
    const pts = r.polygon.map(([px, py]) => to3D(px, py));
    const rx = pts.map((p) => p[0]);
    const rz = pts.map((p) => p[1]);
    let floorKind: ParsedRoom['floorKind'] = 'stone';
    if (r.loggia) floorKind = 'terrace';
    else if (r.wet || r.name_az.toLowerCase().includes('mətbəx')) floorKind = 'tile';
    else if (r.living) floorKind = 'oak';
    else floorKind = 'stone';

    return {
      id: r.id,
      name: r.name_az,
      area: r.area_m2,
      floorKind,
      points: pts,
      center: [(Math.min(...rx) + Math.max(...rx)) / 2, (Math.min(...rz) + Math.max(...rz)) / 2],
    };
  });

  // 4. Parse furniture items with exact scan -> display -> 3D transforms
  const furniture: ParsedFurniture[] = furn.items.filter(item=>code!=='2S'||item.type!=='desk').map((item) => {
    const def = FURNITURE_SIZES_MM[item.type] ?? [600, 600];
    const wMm = item.w ?? def[0];
    const dMm = item.d ?? def[1];
    const rotDeg = item.rot ?? 0;
    const rad = (rotDeg * Math.PI) / 180;

    // Footprint bbox size in scan frame when rotated
    const cosA = Math.abs(Math.cos(rad));
    const sinA = Math.abs(Math.sin(rad));
    const bw = wMm * cosA + dMm * sinA;
    const bd = wMm * sinA + dMm * cosA;

    const scanCx = item.x !== undefined ? item.x : (item.x0 ?? 0) + bw / 2;
    const scanCy = item.y !== undefined ? item.y : (item.y0 ?? 0) + bd / 2;
    const [cx, cz] = to3D(scanCx, scanCy);

    // Local frame: back is at local -z (y=0 in scan when rot=0 -> small y -> display +X)
    // In display/3D:
    // rot=0   -> back points to +X -> local -Z points to +X -> rotY = -PI/2
    // rot=90  -> back points to +Z -> local -Z points to +Z -> rotY = PI
    // rot=180 -> back points to -X -> local -Z points to -X -> rotY = +PI/2
    // rot=270 -> back points to -Z -> local -Z points to -Z -> rotY = 0
    const rotY = -Math.PI / 2 - rad;

    return {
      id: item.id,
      type: item.type,
      room: item.room,
      cx,
      cz,
      w: wMm / 1000,
      d: dMm / 1000,
      rotY,
      mirror: Boolean(item.mirror),
      opts: item.opts,
    };
  });

  // 5. Compute exact Entrance Door metadata so we can attach the Elevator Lobby & Staircase outside it!
  const entBlock = walls.find((w) => w.kind === 'door' && w.doorKind === 'entrance');
  let entrance: EntranceMeta = {
    cx: -H / 2000,
    cz: W / 2000 - 0.8,
    sx: 0.25,
    sz: 1.0,
    outX: -1,
    outZ: 0,
    lobbyRotY: -Math.PI / 2,
  };
  if (entBlock) {
    const halfW = H / 2000;
    const halfD = W / 2000;
    const dLeft = Math.abs(entBlock.cx - -halfW);
    const dRight = Math.abs(entBlock.cx - halfW);
    const dTop = Math.abs(entBlock.cz - -halfD);
    const dBot = Math.abs(entBlock.cz - halfD);
    const m = Math.min(dLeft, dRight, dTop, dBot);
    let outX = 0;
    let outZ = 1;
    if (m === dLeft) {
      outX = -1;
      outZ = 0;
    } else if (m === dRight) {
      outX = 1;
      outZ = 0;
    } else if (m === dTop) {
      outX = 0;
      outZ = -1;
    } else {
      outX = 0;
      outZ = 1;
    }
    entrance = {
      cx: entBlock.cx,
      cz: entBlock.cz,
      sx: entBlock.sx,
      sz: entBlock.sz,
      outX,
      outZ,
      lobbyRotY: Math.atan2(outX, outZ),
    };
  }

  const parsed: ParsedApartment = {
    code,
    widthM: H / 1000,
    depthM: W / 1000,
    outlinePoints: plan.outline.polygon.map(([px, py]) => to3D(px, py)),
    rooms,
    walls,
    furniture,
    entrance,
  };

  cache[code] = parsed;
  return parsed;
}

type Barrier = { x:number; z:number; rx:number; rz:number };
const barrierCache = new WeakMap<ParsedApartment,Barrier[]>();
function barriers(a:ParsedApartment) {
  const cached=barrierCache.get(a);
  if(cached) return cached;
  const boxes=a.walls.filter(w=>w.kind!=='door').map(w=>({
    x:w.cx,z:w.cz,rx:w.sx/2+.16,rz:w.sz/2+.16
  }));
  for(const f of a.furniture){
    if(f.type==='rug'||f.type.startsWith('plant')||f.type==='floor_lamp') continue;
    // Table envelopes include pulled-out chairs. Keep the aisle usable.
    const inset=f.type.startsWith('dining')||f.type==='desk' ? .23 :
      ['wardrobe','fridge','kitchen_line'].includes(f.type) ? -.04 : .05;
    const rotated=Math.abs(Math.sin(f.rotY))>.7;
    boxes.push({x:f.cx,z:f.cz,rx:(rotated?f.d:f.w)/2-inset,rz:(rotated?f.w:f.d)/2-inset});
  }
  barrierCache.set(a,boxes);
  return boxes;
}
function insidePlan(a:ParsedApartment,x:number,z:number) {
  if(pointInPoly(x,z,a.outlinePoints)) return true;
  return a.hallContains?.(x,z)??false;
}
export function canStand(a:ParsedApartment,x:number,z:number) {
  return insidePlan(a,x,z) && !barriers(a).some(b=>Math.abs(b.x-x)<b.rx && Math.abs(b.z-z)<b.rz);
}

// Intersect the segment with each expanded rectangle. Checking both axes
// together prevents diagonal shortcuts from clipping furniture corners.
function unobstructed(a:ParsedApartment,[x,z]:WalkPoint,[tx,tz]:WalkPoint){
  const dx=tx-x,dz=tz-z;
  for(const b of barriers(a)){
    if(Math.max(x,tx)<=b.x-b.rx || Math.min(x,tx)>=b.x+b.rx ||
       Math.max(z,tz)<=b.z-b.rz || Math.min(z,tz)>=b.z+b.rz) continue;
    if(!dx||!dz) return false;
    const left=(b.x-b.rx-x)/dx,right=(b.x+b.rx-x)/dx;
    const near=(b.z-b.rz-z)/dz,far=(b.z+b.rz-z)/dz;
    if(Math.max(Math.min(left,right),Math.min(near,far)) <
       Math.min(Math.max(left,right),Math.max(near,far))) return false;
  }
  const n=Math.ceil(Math.hypot(dx,dz)/.06);
  for(let i=1;i<=n;i++) if(!insidePlan(a,x+dx*i/n,z+dz*i/n)) return false;
  return true;
}
export function safeSpot(a: ParsedApartment, x: number, z: number, roomId?: string) {
  const room = a.rooms.find(r => r.id === roomId);
  for (let i = 0; i <= 70; i++) {
    for (let j = 0; j < Math.max(1, i * 6); j++) {
      const angle = j * Math.PI / (3 * i || 1);
      const px = x + i * .08 * Math.cos(angle), pz = z + i * .08 * Math.sin(angle);
      if ((!room || pointInPoly(px, pz, room.points)) && canStand(a, px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

type WalkPoint = [number, number];

// Find open doorways on the apartment grid, then remove redundant corners
// only when the entire shortcut has clearance.
export function roomRoute(apt: ParsedApartment, from: WalkPoint, to: WalkPoint): WalkPoint[] {
  const clear = (a:WalkPoint,b:WalkPoint) => unobstructed(apt,a,b);
  if (clear(from,to)) return [to];
  const queue: WalkPoint[] = [from], parent = [-1];
  const seen = new Set([0]);
  for (let i=0;i<queue.length && i<30000;i++) {
    const pt = queue[i];
    if (Math.hypot(pt[0]-to[0],pt[1]-to[1])<.25 && clear(pt,to)) {
      const path = [to];
      for(let j=i;j>0;j=parent[j]) path.push(queue[j]);
      const result:WalkPoint[]=[];
      let last=from;
      while(path.length){
        const k=path.findIndex(p=>clear(last,p));
        if(k<0) return [];
        result.push(last=path[k]);
        path.length=k;
      }
      return result;
    }
    for (const [dx,dz] of [[.12,0],[-.12,0],[0,.12],[0,-.12]]) {
      const next:WalkPoint = [pt[0]+dx,pt[1]+dz];
      const key = Math.round((next[0]-from[0])/.12)*1000+Math.round((next[1]-from[1])/.12);
      if(seen.has(key)) continue;
      seen.add(key);
      if(canStand(apt,...next)) {queue.push(next);parent.push(i);}
    }
  }
  return [];
}
