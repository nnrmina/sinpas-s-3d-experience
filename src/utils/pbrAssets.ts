import * as THREE from 'three';

export interface PBRSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const loader = new THREE.TextureLoader();

function loadPBR(
  folder: string,
  prefix: string,
  res: '1k' | '2k',
  repeatX: number,
  repeatY: number
): PBRSet {
  const prep = (url: string, isColor: boolean) => {
    const tex = loader.load(url);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: prep(`./textures/${folder}/${prefix}_diffuse_${res}.jpg`, true),
    normalMap: prep(`./textures/${folder}/${prefix}_nor_gl_${res}.jpg`, false),
    roughnessMap: prep(`./textures/${folder}/${prefix}_rough_${res}.jpg`, false),
  };
}

let cachedPBR: {
  oakFloor: PBRSet;
  marble: PBRSet;
  greyTiles: PBRSet;
  patioTiles: PBRSet;
  plaster: PBRSet;
  linen: PBRSet;
  walnut: PBRSet;
  whiteOak: PBRSet;
  wallpaper: THREE.CanvasTexture;
  weave: THREE.CanvasTexture;
  wallArt1: THREE.CanvasTexture;
  wallArt2: THREE.CanvasTexture;
} | null = null;

function createLuxuryWallpaperTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // Warm sand-ivory architectural linen wallpaper base (#E8E2D7)
  ctx.fillStyle = '#E8E2D7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fine vertical woven silk-linen threads
  for (let x = 0; x < 512; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(135, 122, 104, 0.055)' : 'rgba(255, 252, 246, 0.06)';
    ctx.fillRect(x, 0, 1, 512);
  }
  // Subtle horizontal slub fibers
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(145, 132, 114, 0.04)' : 'rgba(255, 252, 246, 0.03)';
    ctx.fillRect(0, y, 512, 1);
  }
  // Subtle architectural panel shadow seam every 256px
  ctx.fillStyle = 'rgba(110, 98, 82, 0.06)';
  ctx.fillRect(255, 0, 2, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.0);
  tex.anisotropy = 8;
  return tex;
}

function createWeave() {
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const ctx=c.getContext('2d')!;
  const pixels=ctx.createImageData(512,512);
  let seed=917;
  for(let y=0;y<512;y++) for(let x=0;x<512;x++){
    seed=(seed*16807)%2147483647;
    const thread=Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2);
    const intensity=214+thread*21+55*(seed/2147483647-.5)+6*Math.sin(y*Math.PI/8);
    const i=(y*512+x)*4;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=intensity;
    pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1.55,1.55);
  map.anisotropy=8;
  return map;
}

function createFramedArtTexture(variant: 1 | 2) {
  const c=document.createElement('canvas');
  c.width=900;
  c.height=640;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#cabba4';
  ctx.fillRect(0,0,900,640);
  let seed=variant*872;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<54000;i++){
    const x=rand()*900,y=rand()*640;
    const dark=(x<320 && y>215)||(y>395 && x>480);
    ctx.fillStyle=rand()<.47?'#ffedd3':dark?'#47311e':'#9e856c';
    ctx.globalAlpha=rand()*.16;
    ctx.fillRect(x,y,rand()*23,rand()*30);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

export function getRealPBRAssets() {
  if (cachedPBR) return cachedPBR;

  cachedPBR = {
    oakFloor: loadPBR('laminate_floor', 'laminate_floor', '2k', 0.72, 0.72),
    marble: loadPBR('marble_01', 'marble_01', '1k', 0.65, 0.65),
    greyTiles: loadPBR('grey_tiles', 'grey_tiles', '1k', 0.85, 0.85),
    patioTiles: loadPBR('patio_tiles', 'patio_tiles', '1k', 0.6, 0.6),
    plaster: loadPBR('grey_plaster', 'grey_plaster', '1k', 1.4, 1.4),
    linen: loadPBR('rough_linen', 'rough_linen', '1k', 2.8, 2.8),
    walnut: loadPBR('mocha_oak_veneer', 'mocha_oak_veneer', '1k', 1.4, 1.4),
    whiteOak: loadPBR('white_oak_veneer', 'white_oak_veneer', '1k', 1.4, 1.4),
    wallpaper: createLuxuryWallpaperTexture(),
    weave: createWeave(),
    wallArt1: createFramedArtTexture(1),
    wallArt2: createFramedArtTexture(2),
  };

  return cachedPBR;
}
