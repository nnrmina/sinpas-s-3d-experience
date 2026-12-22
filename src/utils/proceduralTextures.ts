import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

let cachedTextures: {
  oak: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  tile: THREE.CanvasTexture;
  terrace: THREE.CanvasTexture;
  rug: THREE.CanvasTexture;
} | null = null;

export function getArchitecturalTextures() {
  if (cachedTextures) return cachedTextures;

  // 1. Honey Oak Parquet (Sinpaş S palette ~#B8844A / #C99B62)
  const [oakCanvas, oCtx] = createCanvas(512, 512);
  oCtx.fillStyle = '#BA884E';
  oCtx.fillRect(0, 0, 512, 512);
  const plankRows = 8;
  const plankH = 512 / plankRows;
  const tones = ['#C29158', '#B7844B', '#C99A62', '#AE7B43', '#BE8B52'];
  for (let r = 0; r < plankRows; r++) {
    const y = r * plankH;
    const offset = (r % 2) * 128 + ((r * 53) % 90);
    for (let c = -1; c < 3; c++) {
      const x = c * 256 + offset;
      oCtx.fillStyle = tones[(r * 3 + c + 5) % tones.length];
      oCtx.fillRect(x, y, 254, plankH - 2);
      // Subtle wood grain streaks
      oCtx.strokeStyle = 'rgba(85, 50, 20, 0.08)';
      oCtx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        oCtx.beginPath();
        oCtx.moveTo(x, y + 6 + g * 10);
        oCtx.bezierCurveTo(x + 80, y + 4 + g * 10, x + 170, y + 9 + g * 10, x + 254, y + 6 + g * 10);
        oCtx.stroke();
      }
      // Joint bevel
      oCtx.strokeStyle = 'rgba(70, 42, 18, 0.22)';
      oCtx.strokeRect(x, y, 255, plankH - 1);
    }
  }
  const oak = new THREE.CanvasTexture(oakCanvas);
  oak.colorSpace = THREE.SRGBColorSpace;
  oak.wrapS = oak.wrapT = THREE.RepeatWrapping;
  oak.repeat.set(2.4, 2.4);
  oak.anisotropy = 8;

  // 2. Light Stone (Holl, Dəhliz, Saxlanc — #F7F3EC)
  const [stoneCanvas, sCtx] = createCanvas(512, 512);
  sCtx.fillStyle = '#F2EDE4';
  sCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      sCtx.fillStyle = (r + c) % 2 === 0 ? '#F4EFE7' : '#EFEAE1';
      sCtx.fillRect(c * 256 + 2, r * 256 + 2, 252, 252);
    }
  }
  // Soft stone veining
  sCtx.strokeStyle = 'rgba(180, 170, 155, 0.16)';
  sCtx.lineWidth = 2;
  for (let v = 0; v < 12; v++) {
    sCtx.beginPath();
    sCtx.moveTo((v * 73) % 512, 0);
    sCtx.bezierCurveTo((v * 97) % 512, 170, (v * 41) % 512, 340, (v * 113) % 512, 512);
    sCtx.stroke();
  }
  sCtx.strokeStyle = 'rgba(165, 158, 148, 0.35)';
  sCtx.lineWidth = 2;
  sCtx.strokeRect(0, 0, 256, 256);
  sCtx.strokeRect(256, 0, 256, 256);
  sCtx.strokeRect(0, 256, 256, 256);
  sCtx.strokeRect(256, 256, 256, 256);
  const stone = new THREE.CanvasTexture(stoneCanvas);
  stone.colorSpace = THREE.SRGBColorSpace;
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  stone.repeat.set(2.5, 2.5);
  stone.anisotropy = 8;

  // 3. Warm Grey Ceramic Tile (S/q & Mətbəx — #ECE4DA)
  const [tileCanvas, tCtx] = createCanvas(512, 512);
  tCtx.fillStyle = '#DDD6CC';
  tCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      tCtx.fillStyle = (r + c) % 2 === 0 ? '#EAE3DA' : '#E5DDD3';
      tCtx.fillRect(c * 128 + 2, r * 128 + 2, 124, 124);
    }
  }
  const tile = new THREE.CanvasTexture(tileCanvas);
  tile.colorSpace = THREE.SRGBColorSpace;
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.set(2.2, 2.2);
  tile.anisotropy = 8;

  // 4. Terrace Porcelain (Lociya — #ECE8E1)
  const [terCanvas, trCtx] = createCanvas(512, 512);
  trCtx.fillStyle = '#D7D2C9';
  trCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      trCtx.fillStyle = (r + c) % 2 === 0 ? '#E8E3DB' : '#E3DED5';
      trCtx.fillRect(c * 256 + 3, r * 256 + 3, 250, 250);
    }
  }
  const terrace = new THREE.CanvasTexture(terCanvas);
  terrace.colorSpace = THREE.SRGBColorSpace;
  terrace.wrapS = terrace.wrapT = THREE.RepeatWrapping;
  terrace.repeat.set(2, 2);
  terrace.anisotropy = 8;

  // 5. Sinpaş S Signature Geometric Diamond Rug (#EFE8DC + #3A3836 double border & lattice)
  const [rugCanvas, rCtx] = createCanvas(512, 512);
  rCtx.fillStyle = '#EFE8DC';
  rCtx.fillRect(0, 0, 512, 512);
  // Subtle woven noise
  rCtx.fillStyle = 'rgba(130, 118, 102, 0.05)';
  for (let y = 0; y < 512; y += 4) {
    rCtx.fillRect(0, y, 512, 1);
  }
  // Double dark border
  rCtx.strokeStyle = '#3A3836';
  rCtx.lineWidth = 6;
  rCtx.strokeRect(18, 18, 476, 476);
  rCtx.lineWidth = 2.5;
  rCtx.strokeRect(32, 32, 448, 448);
  // Diamond lattice inside
  rCtx.save();
  rCtx.beginPath();
  rCtx.rect(34, 34, 444, 444);
  rCtx.clip();
  rCtx.strokeStyle = '#4A4643';
  rCtx.lineWidth = 3;
  const step = 64;
  for (let i = -512; i < 1024; i += step) {
    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i + 512, 512);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(i, 512);
    rCtx.lineTo(i + 512, 0);
    rCtx.stroke();
  }
  rCtx.restore();
  const rug = new THREE.CanvasTexture(rugCanvas);
  rug.colorSpace = THREE.SRGBColorSpace;
  rug.anisotropy = 8;

  cachedTextures = { oak, stone, tile, terrace, rug };
  return cachedTextures;
}
