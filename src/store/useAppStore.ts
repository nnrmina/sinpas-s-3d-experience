import { create } from 'zustand';
import { ApartmentTypeCode, projectConfig } from '../config/projectConfig';

export type AppStage = 'HERO' | 'ZOOM_TO_FLOOR' | 'DOLLHOUSE' | 'WALKTHROUGH';
export type DollhouseMode = 'FLOOR' | 'APARTMENT';
export type ExteriorPreset = 'OVERVIEW' | 'STREET' | 'COURTYARD' | 'AERIAL';
export type WalkMode = 'PANORAMA' | 'FREE' | 'GUIDED';
export type VisualQuality = 'PHOTOREAL' | 'REALTIME_3D';
export type PanoramaRoomId = 'lobby' | 'living' | 'kitchen' | 'bedroom' | 'loggia' | 'bathroom';

export interface CameraTelemetry {
  x: number;
  z: number;
  yaw: number; // radians
}

export interface WalkTargetRequest {
  x: number;
  y?: number;
  z: number;
  lookX?: number;
  lookZ?: number;
  tick: number;
}

interface AppState {
  block: 'A'|'B';
  entering: boolean;
  playing: boolean;
  setPlaying: (playing:boolean)=>void;
  stage: AppStage;
  dollhouseMode: DollhouseMode;
  walkMode: WalkMode;
  startInLobby: boolean;
  activePanoramaRoom: PanoramaRoomId;
  visualQuality: VisualQuality;
  walkthroughPhotoMode: boolean;
  exteriorPreset: ExteriorPreset;
  exteriorPresetTick: number;
  hideHeroUI: boolean;

  selectedFloorIndex: number;
  currentFloorNumber: number; // 2..15 (can be changed via Elevator or Stairs!)
  selectedDesign: ApartmentTypeCode;
  selectedFlatLabel: string | null;

  // Interactive Lobby / Elevator / Door states
  frontDoorOpen: boolean;
  elevatorDoorsOpen: boolean;
  elevatorPanelOpen: boolean;
  isElevatorMoving: boolean;
  elevatorStatusText: string | null;

  // Walkthrough / Free Walk controls
  walkthroughProgress: number;
  activeStopIndex: number;
  cameraTelemetry: CameraTelemetry;
  walkTargetRequest: WalkTargetRequest | null;
  dpadInput: { forward: boolean; backward: boolean; left: boolean; right: boolean };
  resetViewTick: number;
  isBookingOpen: boolean;
  isDebugMode: boolean;

  setStage: (stage: AppStage) => void;
  setDollhouseMode: (mode: DollhouseMode) => void;
  setWalkMode: (mode: WalkMode) => void;
  setActivePanoramaRoom: (room: PanoramaRoomId) => void;
  setVisualQuality: (quality: VisualQuality) => void;
  setWalkthroughPhotoMode: (enabled: boolean) => void;
  setExteriorPreset: (preset: ExteriorPreset) => void;
  toggleHideHeroUI: () => void;
  selectFloor: (index: number) => void;
  setSelectedDesign: (design: ApartmentTypeCode, flatLabel?: string | null) => void;
  enterResidence: (floorIndex?: number, mode?: DollhouseMode) => void;
  backToBuilding: () => void;
  startWalkthrough: (stopIndex?: number, startInLobby?: boolean) => void;
  backToDollhouse: () => void;
  setWalkthroughProgress: (progress: number) => void;
  jumpToStop: (stopIndex: number) => void;
  requestWalkTo: (x: number, z: number, lookX?: number, lookZ?: number) => void;
  setDpadInput: (key: 'forward' | 'backward' | 'left' | 'right', active: boolean) => void;
  setFrontDoorOpen: (open: boolean) => void;
  setElevatorDoorsOpen: (open: boolean) => void;
  setElevatorPanelOpen: (open: boolean) => void;
  rideElevatorToFloor: (targetFloor: number) => void;
  stepStairsFloor: (delta: 1 | -1) => void;
  updateCameraTelemetry: (x: number, z: number, yaw: number) => void;
  triggerResetView: () => void;
  setBookingOpen: (open: boolean) => void;
}

const initialDebug =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === 'true';

export const useAppStore = create<AppState>((set, get) => ({
  block:'A', entering:false, playing:false,
  setPlaying:playing=>set({playing}),
  stage: 'HERO',
  dollhouseMode: 'APARTMENT',
  walkMode: 'FREE',
  startInLobby: false,
  activePanoramaRoom: 'living',
  visualQuality: 'PHOTOREAL',
  walkthroughPhotoMode: false,
  exteriorPreset: 'OVERVIEW',
  exteriorPresetTick: 0,
  hideHeroUI: false,

  selectedFloorIndex: 8, // Level 10 (index 8 in floors 02..15)
  currentFloorNumber: 10,
  selectedDesign: '3S',
  selectedFlatLabel: null,

  frontDoorOpen: false,
  elevatorDoorsOpen: true,
  elevatorPanelOpen: false,
  isElevatorMoving: false,
  elevatorStatusText: null,

  walkthroughProgress: 0,
  activeStopIndex: 0,
  cameraTelemetry: { x: 0, z: 0, yaw: 0 },
  walkTargetRequest: null,
  dpadInput: { forward: false, backward: false, left: false, right: false },
  resetViewTick: 0,
  isBookingOpen: false,
  isDebugMode: initialDebug,

  setStage: (stage) => set(stage === 'DOLLHOUSE' ? { stage, visualQuality: 'REALTIME_3D' } : { stage }),
  setDollhouseMode: (mode) => set({ dollhouseMode: mode }),
  setWalkMode: (mode) => set({ walkMode: mode }),
  setActivePanoramaRoom: (room) => set({ activePanoramaRoom: room }),
  setVisualQuality: (quality) => set({ visualQuality: quality }),
  setWalkthroughPhotoMode: (enabled) => set({ walkthroughPhotoMode: enabled }),

  setExteriorPreset: (preset) =>
    set((s) => ({
      exteriorPreset: preset,
      exteriorPresetTick: s.exteriorPresetTick + 1,
    })),

  toggleHideHeroUI: () => set((s) => ({ hideHeroUI: !s.hideHeroUI })),

  selectFloor: (index) => {
    const clamped = Math.max(0, Math.min(projectConfig.floors.length - 1, index));
    const floor = projectConfig.floors[clamped];
    set({
      selectedFloorIndex: clamped,
      currentFloorNumber: floor.floorIndex,
      selectedFlatLabel: null,
    });
  },

  setSelectedDesign: (design, flatLabel = null) =>
    set({
      selectedDesign: design,
      block:flatLabel?.startsWith('B-')?'B':flatLabel?.startsWith('A-')?'A':get().block,
      selectedFlatLabel: flatLabel,
      walkthroughProgress: 0,
      activeStopIndex: 0,
    }),

  enterResidence: (floorIndex, mode) => {
    const state = get();
    const idx = floorIndex !== undefined ? floorIndex : state.selectedFloorIndex;
    const clamped = Math.max(0, Math.min(projectConfig.floors.length - 1, idx));
    const floor = projectConfig.floors[clamped];
    set({
      selectedFloorIndex: clamped,
      currentFloorNumber: floor.floorIndex,
      dollhouseMode: mode ?? state.dollhouseMode,
      hideHeroUI: false,
      stage: 'DOLLHOUSE',
      visualQuality: 'REALTIME_3D',
      selectedFlatLabel: null,
    });
  },

  backToBuilding: () =>
    set({
      stage: 'HERO',
      visualQuality: 'PHOTOREAL',
      walkthroughProgress: 0,
      activeStopIndex: 0,
      elevatorPanelOpen: false,
    }),

  startWalkthrough: (stopIndex = 0, startInLobby = false) => {
    const design = get().selectedDesign;
    const stops = projectConfig.apartments[design].stops;
    const clamped = Math.max(0, Math.min(stops.length - 1, stopIndex));
    const stopId = stops[clamped]?.id ?? 'living';
    let panoRoom: PanoramaRoomId = startInLobby ? 'lobby' : 'living';
    if (!startInLobby) {
      if (stopId.includes('corner') || stopId.includes('loggia')) panoRoom = 'loggia';
      else if (stopId.includes('kitchen') || stopId.includes('dining')) panoRoom = 'kitchen';
      else if (stopId.includes('bedroom')) panoRoom = 'bedroom';
      else if (stopId.includes('bathroom')) panoRoom = 'bathroom';
      else if (stopId.includes('hallway')) panoRoom = 'lobby';
      else panoRoom = 'living';
    }
    set({
      dollhouseMode: 'APARTMENT',
      stage: 'WALKTHROUGH',
      walkthroughPhotoMode: false,
      walkTargetRequest: null,
      entering:false, startInLobby,
      activePanoramaRoom: panoRoom,
      walkMode: 'FREE',
      activeStopIndex: clamped,
      walkthroughProgress: stops[clamped].t,
      elevatorPanelOpen: false,
    });
  },

  backToDollhouse: () =>
    set({
      selectedFloorIndex:get().currentFloorNumber-2,
      stage: 'DOLLHOUSE',
      visualQuality: 'REALTIME_3D',
      dollhouseMode: 'APARTMENT',
      elevatorPanelOpen: false,
    }),

  setWalkthroughProgress: (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const design = get().selectedDesign;
    const stops = projectConfig.apartments[design].stops;
    let activeIdx = 0;
    for (let i = 0; i < stops.length; i++) {
      if (clamped >= stops[i].tStart && clamped <= stops[i].tEnd) {
        activeIdx = i;
        break;
      }
      if (clamped >= stops[i].t) activeIdx = i;
    }
    set({ walkthroughProgress: clamped, activeStopIndex: activeIdx });
  },

  jumpToStop: (stopIndex) => {
    const state = get();
    const stops = projectConfig.apartments[state.selectedDesign].stops;
    const clamped = Math.max(0, Math.min(stops.length - 1, stopIndex));
    const stop = stops[clamped];
    set({
      activeStopIndex: clamped,
      walkthroughProgress: stop.t,
      walkTargetRequest:
        state.walkMode === 'FREE'
          ? {
              x: stop.position[0],
              y: stop.position[1],
              z: stop.position[2],
              lookX: stop.target[0],
              lookZ: stop.target[2],
              tick: Date.now(),
            }
          : state.walkTargetRequest,
    });
  },

  requestWalkTo: (x, z, lookX, lookZ) =>
    set({
      walkMode: 'FREE',
      walkTargetRequest: { x, z, lookX, lookZ, tick: Date.now() },
    }),

  setDpadInput: (key, active) =>
    set((s) => ({
      dpadInput: { ...s.dpadInput, [key]: active },
    })),

  setFrontDoorOpen: (open) => set({ frontDoorOpen: open }),
  setElevatorDoorsOpen: (open) => set({ elevatorDoorsOpen: open }),
  setElevatorPanelOpen: (open) => set({ elevatorPanelOpen: open }),

  rideElevatorToFloor: (targetFloor) => {
    const clamped = Math.max(2, Math.min(15, targetFloor));
    const current = get().currentFloorNumber;
    if (clamped === current || get().isElevatorMoving) {
      set({ elevatorPanelOpen: false });
      return;
    }

    // Close elevator doors, animate floor counter step-by-step, then open doors on new floor!
    set({
      elevatorDoorsOpen: false,
      isElevatorMoving: true,
      elevatorPanelOpen: false,
      elevatorStatusText: `Lift hərəkət edir: ${current} → ${clamped}-ci mərtəbə`,
    });

    const stepDir = clamped > current ? 1 : -1;
    let cur = current;
    const timer = window.setInterval(() => {
      cur += stepDir;
      set({
        currentFloorNumber: cur,
        elevatorStatusText: `Lift: ${cur}-ci mərtəbə`,
      });
      if (cur === clamped) {
        window.clearInterval(timer);
        setTimeout(() => {
          set({
            isElevatorMoving: false,
            elevatorDoorsOpen: true,
            elevatorStatusText: `${clamped}-ci mərtəbəyə çatdınız`,
          });
          setTimeout(() => {
            set({ elevatorStatusText: null });
          }, 2200);
        }, 350);
      }
    }, 240);
  },

  stepStairsFloor: (delta) => {
    const cur = get().currentFloorNumber;
    const next = Math.max(2, Math.min(15, cur + delta));
    if (next === cur) return;
    set({
      currentFloorNumber: next,
      elevatorStatusText: `Pilləkənlə ${next}-ci mərtəbəyə ${delta > 0 ? 'qalxdınız' : 'endiniz'}`,
    });
    setTimeout(() => {
      set({ elevatorStatusText: null });
    }, 2200);
  },

  updateCameraTelemetry: (x, z, yaw) =>
    set({ cameraTelemetry: { x, z, yaw } }),

  triggerResetView: () => set((s) => ({ resetViewTick: s.resetViewTick + 1 })),
  setBookingOpen: (open) => set({ isBookingOpen: open }),
}));
