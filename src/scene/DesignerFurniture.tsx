import { BedLinen, Cushion } from './SoftFurnishings';
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox, useGLTF } from '@react-three/drei';
import { ParsedFurniture } from '../utils/planGeometry';

const MODEL_URLS = {
  diningTable: './models/furniture/dining_table/dining_table_1k.gltf',
  diningChair: './models/furniture/dining_chair_02/dining_chair_02_1k.gltf',
  cabinet: './models/furniture/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf',
  ceilingLamp: './models/furniture/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf',
  sideTable: './models/furniture/side_table_01/side_table_01_1k.gltf',
  vase: './models/furniture/ceramic_vase_01/ceramic_vase_01_1k.gltf',
  plant1: './models/furniture/potted_plant_01/potted_plant_01_1k.gltf',
  plant2: './models/furniture/potted_plant_02/potted_plant_02_1k.gltf',
} as const;

// Preload all real CC0 furniture models for instant switching
Object.values(MODEL_URLS).forEach((url) => useGLTF.preload(url));

/**
 * Loads a real sculpted CC0 Poly Haven GLTF model, enables shadows on all meshes,
 * scales it accurately to fit the Sinpaş S millimeter footprint, centers X/Z, and grounds min.y to baseY.
 */
function FittedGLTF({
  url,
  fitW,
  fitD,
  fitH,
  baseY = 0,
  rotY = 0,
  offset = [0, 0, 0],
}: {
  url: string;
  fitW?: number;
  fitD?: number;
  fitH?: number;
  baseY?: number;
  rotY?: number;
  offset?: [number, number, number];
}) {
  const { scene } = useGLTF(url);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });

    // Apply requested internal Y rotation before measuring bounding box
    const holder = new THREE.Group();
    clone.rotation.y = rotY;
    holder.add(clone);
    holder.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(holder);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let scale = 1;
    if (fitH && size.y > 0.001) {
      scale = fitH / size.y;
    } else if (fitW && fitD && size.x > 0.001 && size.z > 0.001) {
      scale = Math.min(fitW / size.x, fitD / size.z);
    } else if (fitW && size.x > 0.001) {
      scale = fitW / size.x;
    }

    clone.scale.setScalar(scale);
    clone.position.set(
      -center.x * scale + offset[0],
      -box.min.y * scale + baseY + offset[1],
      -center.z * scale + offset[2]
    );
    return holder;
  }, [scene, fitW, fitD, fitH, baseY, rotY, offset[0], offset[1], offset[2]]);

  return <primitive object={normalized} />;
}

function Upholstery({w,d,seats,mats}: {
  w: number; d: number; seats: number; mats: Record<string, THREE.Material>;
}) {
  const arm = seats === 1 ? .105 : .17;
  const width = (w - arm*2) / seats;
  const fabric = seats === 1 ? mats.cognac : mats.boucleBeige;
  return <group>
    <RoundedBox args={[w-.08,.13,d-.1]} radius={.035} position={[0,.12,0]} material={mats.darkWood} />
    <RoundedBox args={[w,.22,d]} radius={.065} position={[0,.23,0]} material={fabric} castShadow />
    {[-1,1].map(side => <RoundedBox key={side} args={[arm,.47,d]} radius={.05}
      position={[side*(w-arm)/2,.435,0]} material={fabric} castShadow />)}
    {Array.from({length: seats}, (_,i) => (
      <group key={i} position={[(i-(seats-1)/2)*width,0,0]}>
        <RoundedBox args={[width-.006,.18,d-.13]} radius={.075} position={[0,.395,.07]}
          material={fabric} castShadow receiveShadow />
        <RoundedBox args={[width-.005,.63,.22]} radius={.09} rotation={[-.16,0,0]}
          position={[0,.625,-d/2+.15]} material={fabric} castShadow />
      </group>
    ))}
    {(seats === 1 ? [1] : [-1,1]).map(side =>
      <Cushion key={side} width={.44} height={.435} position={[side*(w/2-arm-.196),.68,-d/2+.39]}
        rotation={[-.31,-side*.25,-side*.16]} material={side===1 ? mats.linenLight : mats.petrolDuvet} />)}
  </group>;
}

export function DesignerFurniturePiece({
  item,
  mats,
}: {
  item: ParsedFurniture;
  mats: Record<string, THREE.Material>;
}) {
  const { w, d, type } = item;
  const scaleX = item.mirror ? -1 : 1;

  const renderModel = () => {
    switch (type) {
      case 'rug':
        return (
          <RoundedBox args={[w, 0.014, d]} radius={0.005} smoothness={2} position={[0, 0.007, 0]} receiveShadow>
            <primitive object={mats.rug} attach="material" />
          </RoundedBox>
        );

      case 'sofa_3':
      case 'sofa_2':
        return (
          <group>
            <Upholstery w={w} d={d} seats={type === 'sofa_3' ? 3 : 2} mats={mats} />
            <group position={[0, 1.65, -d / 2 - 0.04]}>
              <mesh material={mats.wall}>
                <boxGeometry args={[w + 0.34, 3.1, 0.025]} />
              </mesh>
              {/* Framed modern architectural gallery art centered on fluted panel */}
              <group position={[0, 0.14, 0.055]}>
                <RoundedBox args={[1.52, 1.08, 0.036]} radius={0.008} smoothness={2} castShadow>
                  <primitive object={mats.brass} attach="material" />
                </RoundedBox>
                <mesh position={[0, 0, 0.02]} material={mats.wallArt1}>
                  <planeGeometry args={[1.47, 1.03]} />
                </mesh>
              </group>
            </group>
          </group>
        );

      case 'armchair':
      case 'lounge_chair':
        return <Upholstery w={w} d={d} seats={1} mats={mats} />;

      case 'coffee_table':
        return (
          <group>
            <mesh material={mats.brass} position={[0,2.94,0]}>
              <cylinderGeometry args={[.008,.008,.53,12]} />
            </mesh>
            {[0,1,2].map(i=><group key={i} rotation={[0,i*2.094,0]}>
              <mesh position={[.19,2.7,.02]} rotation={[1.57,.15,0]} material={mats.brass}>
                <torusGeometry args={[.215,.012,10,56]}/>
              </mesh>
            </group>)}
            <RoundedBox args={[w*.78,.34,d*.76]} radius={.055} position={[0,.2,0]}
              material={mats.walnut} castShadow receiveShadow />
            <RoundedBox args={[w,.065,d]} radius={.03} position={[0,.39,0]}
              material={mats.stoneFloor} castShadow receiveShadow />
            <RoundedBox args={[w*.31,.035,d*.42]} radius={.006} position={[-w*.23,.44,0]}
              material={mats.darkWood} />
            <RoundedBox args={[w*.28,.028,d*.38]} radius={.005} position={[-w*.23,.471,0]}
              rotation={[0,.09,0]} material={mats.linenLight} />
            <group position={[w*.14,.4225,0]}>
              <mesh position={[0,.075,0]} material={mats.brass} castShadow>
                <cylinderGeometry args={[.063,.085,.15,32]} />
              </mesh>
              {Array.from({length: 9}, (_,i) => {
                const theta = i*Math.PI/4;
                const r = i === 8 ? 0 : .09;
                return <group key={i} rotation={[0,theta,0]}>
                  <mesh position={[r/2,.21,0]} rotation={[0,0,-r*6]} material={mats.sageFabric}>
                    <cylinderGeometry args={[.004,.004,.19,6]} />
                  </mesh>
                  <group position={[r,.34-r*.65,0]} rotation={[0,0,-r*8]}>
                    <mesh material={mats.sageFabric} position={[.014,-.052,0]} scale={[.047,.009,.021]} rotation={[0,0,.4]}>
                      <sphereGeometry args={[1,10,6]}/>
                    </mesh>
                    <FlowerHead material={mats.linenLight} />
                  </group>
                </group>;
              })}
            </group>
          </group>
        );

      case 'side_table':
      case 'cafe_table':
        return (
          <group>
            <Suspense fallback={null}>
              <FittedGLTF url={MODEL_URLS.sideTable} fitH={.495} />
              <FittedGLTF url={MODEL_URLS.vase} fitH={0.18} baseY={.495} />
            </Suspense>
          </group>
        );

      case 'tv_unit':
        return (
          <group>
            <Suspense fallback={null}>
              <FittedGLTF url={MODEL_URLS.cabinet} fitW={w} fitD={d} />
            </Suspense>
            {/* Bookmatched Calacatta Marble TV Feature Wall + Brass Trim + Concealed LED Glow */}
            <group position={[0, 1.65, -d / 2 - 0.03]}>
              <RoundedBox args={[w + 0.45, 3.08, 0.045]} radius={0.01} smoothness={2} receiveShadow>
                <primitive object={mats.stoneFloor} attach="material" />
              </RoundedBox>
              {/* Brushed brass vertical inlay accents */}
              <mesh position={[-(w + 0.46) / 2, 0, 0.015]} material={mats.warmLed}>
                <boxGeometry args={[0.022, 3.0, 0.02]} />
              </mesh>
              <mesh position={[(w + 0.46) / 2, 0, 0.015]} material={mats.warmLed}>
                <boxGeometry args={[0.022, 3.0, 0.02]} />
              </mesh>
              <mesh position={[0, 0, 0.026]} material={mats.brass}>
                <boxGeometry args={[w + 0.46, 0.018, 0.012]} />
              </mesh>
            </group>
            {/* Ultra-slim OLED TV mounted cleanly on the marble feature wall */}
            <RoundedBox
              args={[Math.min(w * 0.82, 1.48), 0.82, 0.032]}
              radius={0.008}
              smoothness={2}
              position={[0, 1.32, -d / 2 + 0.02]}
              castShadow
            >
              <primitive object={mats.darkScreen} attach="material" />
            </RoundedBox>
          </group>
        );

      case 'dining_4':
      case 'dining_2':
        return (
          <group>
            <Suspense fallback={null}>
              {/* Real sculpted wooden dining table */}
              <FittedGLTF url={MODEL_URLS.diningTable} fitW={w} fitD={d * 0.54} />
              {/* Real modern architectural chandelier hanging from the 3.30m ceiling */}
              <FittedGLTF url={MODEL_URLS.ceilingLamp} fitH={1.05} baseY={2.25} />
              {/* Real sculpted upholstered dining chairs */}
              {(type === 'dining_4'
                ? [
                    [-w * 0.25, -d * 0.34, 0],
                    [w * 0.25, -d * 0.34, 0],
                    [-w * 0.25, d * 0.34, Math.PI],
                    [w * 0.25, d * 0.34, Math.PI],
                  ]
                : [
                    [0, -d * 0.34, 0],
                    [0, d * 0.34, Math.PI],
                  ]
              ).map(([cx, cz, ry], i) => (
                <group key={i} position={[cx, 0, cz]} rotation={[0, ry, 0]}>
                  <FittedGLTF url={MODEL_URLS.diningChair} fitH={0.84} />
                </group>
              ))}
            </Suspense>
          </group>
        );

      case 'kitchen_line':
        return (
          <group>
            {/* Recessed dark plinth toe-kick */}
            <mesh position={[0, 0.05, -0.03]} material={mats.darkMetal}>
              <boxGeometry args={[w - 0.02, 0.1, d - 0.06]} />
            </mesh>
            {/* Handleless matte white lacquer lower cabinets with crisp door seam reveals */}
            <RoundedBox args={[w, 0.76, d]} radius={0.008} smoothness={2} position={[0, 0.48, 0]} castShadow receiveShadow>
              <primitive object={mats.walnut} attach="material" />
            </RoundedBox>
            {Array.from({ length: Math.max(2, Math.round(w / 0.6)) }).map((_, idx, arr) => {
              const sx = -w / 2 + ((idx + 1) / (arr.length + 1)) * w;
              return (
                <React.Fragment key={`ks-${idx}`}>
                  <mesh position={[sx, 0.48, d / 2 + 0.003]} material={mats.darkMetal}>
                    <boxGeometry args={[0.006, 0.74, 0.005]} />
                  </mesh>
                  <mesh position={[sx, 1.94, d * 0.105]} material={mats.darkMetal}>
                    <boxGeometry args={[0.006, 0.86, 0.005]} />
                  </mesh>
                </React.Fragment>
              );
            })}
            {/* Built-in black glass oven with stainless handle */}
            <RoundedBox args={[0.58, 0.56, 0.025]} radius={0.008} smoothness={2} position={[-w * 0.22, 0.49, d / 2 + 0.008]}>
              <primitive object={mats.darkScreen} attach="material" />
            </RoundedBox>
            <mesh position={[-w * 0.22, 0.71, d / 2 + 0.03]} material={mats.chrome}>
              <boxGeometry args={[0.48, 0.02, 0.03]} />
            </mesh>
            {/* Dark stone countertop */}
            <RoundedBox args={[w + 0.02, 0.044, d + 0.02]} radius={0.008} smoothness={2} position={[0, 0.88, 0]} castShadow receiveShadow>
              <primitive object={mats.darkStone} attach="material" />
            </RoundedBox>
            {/* Marble stone backsplash */}
            <mesh position={[0, 1.2, -d / 2 + 0.015]} material={mats.stoneFloor}>
              <boxGeometry args={[w, 0.62, 0.02]} />
            </mesh>
            {/* Glowing warm under-cabinet LED strip */}
            <mesh position={[0, 1.49, -d * 0.18]} material={mats.warmLed}>
              <boxGeometry args={[w - 0.08, 0.018, 0.04]} />
            </mesh>
            {/* Black glass induction hob */}
            <mesh position={[-w * 0.22, 0.908, 0]} material={mats.darkScreen}>
              <boxGeometry args={[0.58, 0.012, 0.48]} />
            </mesh>
            {/* Stainless sink + arched faucet */}
            <mesh position={[w * 0.22, 0.906, 0]} material={mats.chrome}>
              <boxGeometry args={[0.52, 0.015, 0.42]} />
            </mesh>
            <mesh position={[w * 0.22, 1.07, -0.18]} material={mats.chrome}>
              <cylinderGeometry args={[0.013, 0.013, 0.3, 12]} />
            </mesh>
            <mesh position={[w * 0.22, 1.21, -0.11]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
              <cylinderGeometry args={[0.012, 0.012, 0.15, 10]} />
            </mesh>
            {/* Upper matte white cabinets + warm walnut open shelf */}
            <RoundedBox args={[w, 0.88, d * 0.56]} radius={0.008} smoothness={2} position={[0, 1.94, -d * 0.18]} castShadow>
              <primitive object={mats.kitchenWhite} attach="material" />
            </RoundedBox>
            <RoundedBox args={[w * 0.48, 0.26, d * 0.58]} radius={0.008} smoothness={2} position={[w * 0.2, 1.63, -d * 0.16]} castShadow>
              <primitive object={mats.walnut} attach="material" />
            </RoundedBox>
          </group>
        );

      case 'fridge':
        return (
          <group>
            <RoundedBox args={[w, 2.02, d]} radius={0.018} smoothness={3} position={[0, 1.01, 0]} castShadow receiveShadow>
              <primitive object={mats.applianceSilver} attach="material" />
            </RoundedBox>
            {/* Fridge / freezer horizontal split seam + vertical brushed steel handles */}
            <mesh position={[0, 0.76, d / 2 + 0.004]} material={mats.darkMetal}>
              <boxGeometry args={[w - 0.02, 0.014, 0.008]} />
            </mesh>
            <mesh position={[-w * 0.36, 1.28, d / 2 + 0.025]} material={mats.chrome}>
              <boxGeometry args={[0.022, 0.52, 0.028]} />
            </mesh>
            <mesh position={[-w * 0.36, 0.45, d / 2 + 0.025]} material={mats.chrome}>
              <boxGeometry args={[0.022, 0.32, 0.028]} />
            </mesh>
          </group>
        );

      case 'bed_double':
      case 'bed_single':
        return (
          <group>
            <RoundedBox args={[w,.31,d]} radius={.036} position={[0,.205,0]} material={mats.bedFrame} castShadow receiveShadow />
            {Array.from({length:Math.round(w/.16)}).map((_,i,arr)=>{
              const span=(w+.09)/arr.length;
              return <RoundedBox key={i} args={[span,1.24,.15]} radius={.044}
                position={[(i-(arr.length-1)/2)*span,.68,-d/2+.07]} material={mats.bedFrame} castShadow receiveShadow />;
            })}
            <RoundedBox args={[w-.03,.24,d-.16]} radius={.048} position={[0,.45,.07]} material={mats.linenLight} receiveShadow />
            <BedLinen w={w} d={d} linen={mats.linenLight} throwMat={mats.sageFabric} />
            {(type==='bed_double'?[-1,1]:[0]).map(side=>
              <group key={side} position={[side*w*.235,0,-d/2]}>
                <Cushion width={Math.min(.74,w*.69)} height={.54} material={mats.linenLight} position={[0,.84,.325]} rotation={[-.31,.03*side,.04*side]} />
                <Cushion width={Math.min(.64,w*.61)} height={.47} material={mats.boucleBeige} position={[0,.80,.558]} rotation={[-.43,-.05*side,-.046*side]} />
              </group>)}
            <Cushion width={.49} height={.39} material={mats.sageFabric} position={[.03,.794,-d/2+.78]} rotation={[-.46,.08,.07]} />
          </group>
        );

      case 'nightstand':
        return <group>
          <RoundedBox args={[w,.44,d]} radius={.012} position={[0,.27,0]} material={mats.walnut} castShadow receiveShadow />
          {[.17,.385].map(y=><mesh key={y} position={[0,y,d/2]} material={mats.walnut} castShadow>
            <boxGeometry args={[w-.012,.206,.025]}/>
          </mesh>)}
          <mesh position={[0,.497,0]} material={mats.stoneFloor}><boxGeometry args={[w+.01,.024,d+.01]}/></mesh>
          <mesh position={[0,.604,0]} material={mats.brass}><cylinderGeometry args={[.055,.074,.19,40]}/></mesh>
          <mesh position={[0,.74,0]} material={mats.brass}><cylinderGeometry args={[.012,.012,.15,16]}/></mesh>
          <mesh position={[0,.80,0]} material={mats.brass} castShadow>
            <sphereGeometry args={[.149,40,20,0,Math.PI*2,0,Math.PI/2]}/>
          </mesh>
          <mesh position={[0,.795,0]} material={mats.warmLed}><cylinderGeometry args={[.145,.142,.008,40]}/></mesh>
          <pointLight position={[0,.756,.03]} intensity={.42} distance={1.36} color="#ffbc73" />
        </group>;

      case 'wardrobe':
        return (
          <group>
            <RoundedBox args={[w, 2.42, d]} radius={0.01} smoothness={2} position={[0, 1.21, 0]} castShadow receiveShadow>
              <primitive object={mats.wardrobeTaupe} attach="material" />
            </RoundedBox>
            {Array.from({length: Math.max(2,Math.round(w/.5))}).map((_,i,doors)=>{
              const span=w/doors.length;
              return <group key={i} position={[(i-(doors.length-1)/2)*span,1.23,d/2]}>
                <mesh material={mats.darkWood}><boxGeometry args={[span-.004,2.37,.025]}/></mesh>
                <mesh position={[0,0,.016]} material={mats.wardrobeTaupe}><boxGeometry args={[span-.016,2.35,.025]}/></mesh>
                <mesh position={[(i%2?-1:1)*(span/2-.045),-.06,.05]} material={mats.brass}>
                  <boxGeometry args={[.012,.68,.037]}/>
                </mesh>
              </group>;
            })}
          </group>
        );

      case 'dresser':
      case 'shoe_cabinet':
        return (
          <Suspense fallback={null}>
            <FittedGLTF url={MODEL_URLS.cabinet} fitW={w} fitD={d} />
          </Suspense>
        );

      case 'shelves':
        return (
          <RoundedBox args={[w, 1.95, d]} radius={0.014} smoothness={2} position={[0, 0.98, 0]} castShadow receiveShadow>
            <primitive object={mats.walnut} attach="material" />
          </RoundedBox>
        );

      case 'desk':
        return (
          <group>
            <Suspense fallback={null}>
              <FittedGLTF url={MODEL_URLS.diningTable} fitW={w} fitD={d * 0.52} offset={[0, 0, -d * 0.2]} />
              <group position={[0, 0, d * 0.24]} rotation={[0, Math.PI, 0]}>
                <FittedGLTF url={MODEL_URLS.diningChair} fitH={0.82} />
              </group>
            </Suspense>
          </group>
        );

      case 'bath':
        return (
          <group>
            <RoundedBox args={[w, 0.56, d]} radius={0.09} smoothness={4} position={[0, 0.28, 0]} castShadow receiveShadow>
              <primitive object={mats.ceramic} attach="material" />
            </RoundedBox>
            <RoundedBox args={[w - 0.2, 0.03, d - 0.2]} radius={0.06} smoothness={3} position={[0, 0.555, 0]}>
              <primitive object={mats.waterTint} attach="material" />
            </RoundedBox>
          </group>
        );

      case 'shower':
        return (
          <group>
            <RoundedBox args={[w, 0.09, d]} radius={0.02} smoothness={2} position={[0, 0.045, 0]} receiveShadow>
              <primitive object={mats.ceramic} attach="material" />
            </RoundedBox>
            <mesh position={[0, 1.08, d / 2 - 0.02]} material={mats.glassClear}>
              <boxGeometry args={[w, 2.0, 0.02]} />
            </mesh>
            <mesh position={[0, 2.08, d / 2 - 0.02]} material={mats.darkMetal}>
              <boxGeometry args={[w, 0.03, 0.03]} />
            </mesh>
          </group>
        );

      case 'wc':
        return (
          <group>
            <RoundedBox args={[w * 0.9, 0.78, 0.18]} radius={0.03} smoothness={3} position={[0, 0.42, -d * 0.32]} castShadow>
              <primitive object={mats.ceramic} attach="material" />
            </RoundedBox>
            <mesh position={[0, 0.24, d * 0.08]} material={mats.ceramic} castShadow>
              <cylinderGeometry args={[w * 0.42, w * 0.3, 0.42, 24]} />
            </mesh>
          </group>
        );

      case 'basin':
        return (
          <group>
            <RoundedBox args={[w, 0.52, d]} radius={0.018} smoothness={3} position={[0, 0.54, 0]} castShadow>
              <primitive object={mats.walnut} attach="material" />
            </RoundedBox>
            <mesh position={[0, 0.87, 0]} material={mats.ceramic} castShadow>
              <cylinderGeometry args={[Math.min(w * 0.36, 0.24), Math.min(w * 0.28, 0.19), 0.13, 24]} />
            </mesh>
            <mesh position={[0,.802,0]} material={mats.stoneFloor}><boxGeometry args={[w+.016,.045,d+.02]}/></mesh>
            <mesh position={[0,.548,d/2]} material={mats.darkWood}><boxGeometry args={[w,.009,.006]}/></mesh>
            <mesh position={[0,.94,-d*.42]} material={mats.brass}><cylinderGeometry args={[.016,.016,.26,20]}/></mesh>
            <mesh position={[0,1.06,-d*.27]} rotation={[Math.PI/2,0,0]} material={mats.brass}>
              <cylinderGeometry args={[.013,.013,d*.35,20]}/>
            </mesh>
            <mesh position={[0,1.68,-d/2+.035]} material={mats.warmLed}><boxGeometry args={[w,.98,.03]}/></mesh>
            <mesh position={[0,1.68,-d/2+.058]} material={mats.mirrorBacklit}><boxGeometry args={[w-.035,.946,.025]}/></mesh>
          </group>
        );

      case 'washer':
        return (
          <RoundedBox args={[w, 0.84, d]} radius={0.02} smoothness={3} position={[0, 0.42, 0]} castShadow>
            <primitive object={mats.applianceSilver} attach="material" />
          </RoundedBox>
        );

      case 'plant_l':
      case 'plant_m':
      case 'plant_s': {
        const targetH = type === 'plant_l' ? 1.45 : type === 'plant_m' ? 1.05 : 0.7;
        const url = type === 'plant_m' ? MODEL_URLS.plant2 : MODEL_URLS.plant1;
        return (
          <Suspense fallback={null}>
            <FittedGLTF url={url} fitH={targetH} />
          </Suspense>
        );
      }

      case 'floor_lamp':
        return (
          <group>
            <mesh position={[0, 0.02, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.17, 0.17, 0.03, 24]} />
            </mesh>
            <mesh position={[0, 0.82, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.014, 0.014, 1.6, 12]} />
            </mesh>
            <mesh position={[0, 1.62, 0]} material={mats.lampShade}>
              <cylinderGeometry args={[0.16, 0.22, 0.3, 24]} />
            </mesh>
          </group>
        );

      default:
        return (
          <RoundedBox args={[w, 0.7, d]} radius={0.02} smoothness={3} position={[0, 0.35, 0]} castShadow>
            <primitive object={mats.walnut} attach="material" />
          </RoundedBox>
        );
    }
  };

  return (
    <group position={[item.cx, 0, item.cz]} rotation={[0, item.rotY, 0]} scale={[scaleX, 1, 1]}>
      {renderModel()}
    </group>
  );
}

function FlowerHead({material}:{material:THREE.Material}) {
  const ref=React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(()=>{
    const obj=new THREE.Object3D();
    for(let i=0;i<72;i++){
      const theta=i*2.39996, y=1-i/48, radius=Math.sqrt(1-y*y);
      obj.position.set(radius*Math.cos(theta),y,radius*Math.sin(theta)).multiplyScalar(.048+.004*Math.sin(9*i));
      obj.lookAt(0,0,0);
      obj.rotateZ(theta);
      obj.scale.set(.014,.011,.009);
      obj.updateMatrix();
      ref.current!.setMatrixAt(i,obj.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate=true;
  },[]);
  return <instancedMesh ref={ref} args={[undefined,material,72]} castShadow receiveShadow>
    <dodecahedronGeometry args={[1,0]} />
  </instancedMesh>;
}
