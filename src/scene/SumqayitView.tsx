import { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';

// One continuous angular projection. The source is a single perspective aerial,
// so reflect it at the sides and compress the elevation near the poles.
export function SumqayitView() {
  const floor = useAppStore(s => s.currentFloorNumber);
  const aerial = useTexture('./renders/exterior/aerial.jpg');
  const uniforms = useMemo(() => {
    aerial.colorSpace = THREE.SRGBColorSpace;
    return { city: { value: aerial }, level: { value: floor } };
  }, [aerial, floor]);

  return <mesh position={[0, 1.55, 0]} renderOrder={-1}>
    <sphereGeometry args={[115, 96, 64]} />
    <shaderMaterial side={THREE.BackSide} uniforms={uniforms} depthWrite={false}
      vertexShader={`
        varying vec3 ray;
        void main(){
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`}
      fragmentShader={`
        varying vec3 ray;
        uniform sampler2D city;
        uniform float level;
        void main(){
          vec3 d = normalize(ray);
          float az = atan(d.x,-d.z);
          float el = asin(clamp(d.y,-1.,1.));
          float u = .5 + asin(.997*sin(2.*az+.32))/3.141593;
          float down = max(0.,-el);
          float v = .798 + min(.19,max(el,0.)*.64)
                     - .79 * (1.-exp(-down*(1.58-.045*level)));
          vec3 source = texture2D(city,vec2(u,v)).rgb;
          vec3 sky = mix(vec3(1.0,.76,.62), vec3(.32,.54,.83),smoothstep(-.06,.63,el));
          vec3 haze = mix(vec3(.88,.77,.72),sky,smoothstep(-.10,.13,el));
          vec3 color = mix(source*vec3(1.13,1.03,.96),haze,.09+.28*exp(-abs(el)*6.));
          color = mix(color,sky,smoothstep(.01,.26,el));
          color = mix(color,vec3(.19,.18,.15),smoothstep(1.07,1.55,down));
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`} />
  </mesh>;
}
