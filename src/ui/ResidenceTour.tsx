import { useEffect } from 'react';
import { projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';
import { getParsedApartment, safeSpot } from '../utils/planGeometry';

// Follow the selected apartment's stops. Dwell time begins on arrival, so
// slower devices and longer routes through the hall never skip a room.
export function ResidenceTour() {
  const playing = useAppStore(s=>s.playing);
  const stage = useAppStore(s=>s.stage);
  const design = useAppStore(s=>s.selectedDesign);
  const index = useAppStore(s=>s.activeStopIndex);
  useEffect(()=>{
    if(!playing) return;
    const state=useAppStore.getState;
    const cancel=()=>state().setPlaying(false);
    window.addEventListener('pointerdown',cancel,true);
    window.addEventListener('keydown',cancel);
    window.addEventListener('wheel',cancel);
    const stops=projectConfig.apartments[design].stops;
    let timer:number | undefined;
    if(stage==='DOLLHOUSE'){
      timer=window.setTimeout(()=>state().startWalkthrough(0),3000);
    } else if(stage==='WALKTHROUGH'){
      const apt=getParsedApartment(design);
      const location=(i:number)=>{
        const s=stops[i];
        return safeSpot(apt,s.position[0],s.position[2],s.roomId);
      };
      const [x,z]=location(index);
      let arrived=0;
      const deadline=performance.now()+18000;
      timer=window.setInterval(()=>{
        const now=performance.now();
        const camera=state().cameraTelemetry;
        if(Math.hypot(x-camera.x,z-camera.z)<.08 && !arrived) arrived=now;
        if((!arrived || now-arrived<2350) && now<deadline) return;
        window.clearInterval(timer);
        const next=stops[index+1];
        if(!next){
          cancel();
          state().backToDollhouse();
          return;
        }
        const [px,pz]=location(index+1);
        useAppStore.setState({activeStopIndex:index+1,walkthroughProgress:next.t});
        state().requestWalkTo(px,pz,next.target[0],next.target[2]);
      },120);
    }
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener('pointerdown',cancel,true);
      window.removeEventListener('keydown',cancel);
      window.removeEventListener('wheel',cancel);
    };
  },[stage,playing,design,index]);

  if(!playing) return null;
  return <button onClick={()=>useAppStore.getState().setPlaying(false)}
    className="fixed left-1/2 -translate-x-1/2 top-5 z-40 bg-stone-900/75 text-white text-xs px-4 py-2 rounded-full">
    Ⅱ　Turu dayandır
  </button>;
}
