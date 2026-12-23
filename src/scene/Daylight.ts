import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';

// The offline grid stores sqrt(mean radiance) and three signed directional moments.
export function useDaylight(plan: string) {
  const bytes = useLoader(THREE.FileLoader, new URL(`../data/daylight/${plan}.bin`,import.meta.url).href,
    loader => loader.setResponseType('arraybuffer'));
  const texture = useMemo(()=>{
    if(!(bytes instanceof ArrayBuffer) || bytes.byteLength!==120*33*120*4) throw Error('Incomplete lighting data for '+plan);
    const t=new THREE.Data3DTexture(new Uint8Array(bytes as ArrayBuffer),120,33,120);
    t.minFilter=t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    return t;
  },[bytes]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return texture;
}

export function lightSurface(mat:THREE.MeshStandardMaterial, field:THREE.Data3DTexture) {
  mat.customProgramCacheKey=()=> 'residence-probes';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.daylightField={value:field};
    shader.vertexShader='varying vec3 probePosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      probePosition = cameraPosition + mvPosition.xyz * mat3(viewMatrix);`);
    shader.fragmentShader=`uniform highp sampler3D daylightField;
      varying vec3 probePosition;
    `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 wn = normalize(normal * mat3(viewMatrix));
      vec3 probeUVW = (probePosition + wn*.115 + vec3(6.,0.,6.))/vec3(12.,3.3,12.);
      vec4 field = texture(daylightField,probeUVW);
      float energy = field.r*field.r;
      float incidence = dot(wn,field.gba-vec3(.502));
      float skylight = max(.22*energy,energy+1.72*incidence);
      vec3 tint = mix(vec3(1.12,.91,.72),vec3(1.,.995,.98),smoothstep(.02,.19,skylight));
      reflectedLight.indirectDiffuse += material.diffuseColor * tint * (5.6*skylight/(1.+skylight*3.5));
    `);
  };
}
