import {useMemo} from 'react';
import {useAppStore} from '../store/useAppStore';
import {hall,units,label,Unit} from '../utils/hall';
import {getParsedApartment} from '../utils/planGeometry';

export function useHall(){
  const block=useAppStore(s=>s.block);
  const design=useAppStore(s=>s.selectedDesign);
  const index=useAppStore(s=>s.selectedFlatLabel?((Number(s.selectedFlatLabel.split('-')[1])-1)%7)+1:0);
  return useMemo(()=>{
    const flats=units(block);
    const active=flats.find(u=>u.index===index&&u.design===design)??flats.find(u=>u.design===design)!;
    return {...hall(getParsedApartment(design).entrance,active),flats};
  },[block,design,index]);
}
export function enterUnit(u:Unit){
  const state=useAppStore.getState();
  if(state.isElevatorMoving)return;
  state.setSelectedDesign(u.design,label(u,state.currentFloorNumber));
  state.startWalkthrough(0,true);
  useAppStore.setState({entering:true,frontDoorOpen:true,playing:false});
}
