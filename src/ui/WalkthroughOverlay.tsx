import { useMemo } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Box,
  Footprints,
  Route,
  ArrowUp,
  ArrowDown,
  DoorOpen,
  X,
} from 'lucide-react';
import { projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';
import { getParsedApartment, pointInPoly, safeSpot } from '../utils/planGeometry';
import {useHall,enterUnit} from '../scene/useHall';
import {label} from '../utils/hall';
import { PANORAMA_ROOMS, PanoramaRoomId } from '../scene/PanoramaWalkthrough';

function LiveMiniMap() {
  const selectedDesign = useAppStore((s) => s.selectedDesign);

  const cameraTelemetry = useAppStore((s) => s.cameraTelemetry);

  const apt = useMemo(() => getParsedApartment(selectedDesign), [selectedDesign]);


  const pad = 2.4;
  const minX = -apt.widthM / 2 - pad;
  const minZ = -apt.depthM / 2 - pad;
  const vbW = apt.widthM + pad * 2;
  const vbH = apt.depthM + pad * 2;

  const toPointsAttr = (pts: [number, number][]) =>
    pts.map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`).join(' ');

  const coneDeg = (-cameraTelemetry.yaw * 180) / Math.PI;

  return (
    <div className="pointer-events-auto w-40 h-28 rounded-xl bg-white/85 backdrop-blur-md border border-black/10 p-2 shadow-lg flex flex-col">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#6A6760] mb-1">
        <span>Plan · {selectedDesign}</span>
        <span>Canlı</span>
      </div>
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <svg
          viewBox={`${minX} ${minZ} ${vbW} ${vbH}`}
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <polygon
            points={toPointsAttr(apt.outlinePoints)}
            fill="#EAE6DF"
            stroke="#2A2A2D"
            strokeWidth="0.18"
          />
          {apt.rooms.map((r) => {
            const isActive = pointInPoly(cameraTelemetry.x, cameraTelemetry.z, r.points);
            return (
              <polygon
                key={r.id}
                points={toPointsAttr(r.points)}
                fill={isActive ? '#F0E1C7' : '#FAF8F5'}
                stroke="#7C7B80"
                strokeWidth="0.08"
              />
            );
          })}
          <g transform={`translate(${cameraTelemetry.x.toFixed(2)}, ${cameraTelemetry.z.toFixed(2)})`}>
            <g transform={`rotate(${coneDeg.toFixed(1)})`}>
              <path
                d="M 0 0 L -1.35 2.5 A 2.8 2.8 0 0 0 1.35 2.5 Z"
                fill="rgba(189, 142, 69, 0.4)"
              />
            </g>
            <circle r="0.42" fill="#1F1F22" stroke="#FFFFFF" strokeWidth="0.16" />
          </g>
        </svg>
      </div>
    </div>
  );
}

export function WalkthroughOverlay() {
  const stage = useAppStore((s) => s.stage);
  const walkthroughPhotoMode = useAppStore((s) => s.walkthroughPhotoMode);
  const walkMode = useAppStore((s) => s.walkMode);
  const activePanoramaRoom = useAppStore((s) => s.activePanoramaRoom);
  const currentFloorNumber = useAppStore((s) => s.currentFloorNumber);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const activeStopIndex = useAppStore((s) => s.activeStopIndex);
  const elevatorPanelOpen = useAppStore((s) => s.elevatorPanelOpen);
  const elevatorStatusText = useAppStore((s) => s.elevatorStatusText);
  const isElevatorMoving = useAppStore((s) => s.isElevatorMoving);

  const setWalkthroughPhotoMode = useAppStore((s) => s.setWalkthroughPhotoMode);

  const setWalkMode = useAppStore((s) => s.setWalkMode);
  const setActivePanoramaRoom = useAppStore((s) => s.setActivePanoramaRoom);
  const backToDollhouse = useAppStore((s) => s.backToDollhouse);
  const jumpToStop = useAppStore((s) => s.jumpToStop);
  const requestWalkTo = useAppStore((s) => s.requestWalkTo);
  const setDpadInput = useAppStore((s) => s.setDpadInput);
  const setFrontDoorOpen = useAppStore((s) => s.setFrontDoorOpen);
  const setElevatorPanelOpen = useAppStore((s) => s.setElevatorPanelOpen);
  const rideElevatorToFloor = useAppStore((s) => s.rideElevatorToFloor);

  const landmarks=useHall();
  const unit=landmarks.active;
  if (walkthroughPhotoMode || stage !== 'WALKTHROUGH') return null;

  const stops = projectConfig.apartments[selectedDesign].stops;
  const activeStop = stops[activeStopIndex] ?? stops[0];
  const isPano = walkMode === 'PANORAMA';
  const panoRoomList: PanoramaRoomId[] = ['lobby', 'living', 'kitchen', 'loggia', 'bedroom', 'bathroom'];
  const panoIdx = panoRoomList.indexOf(activePanoramaRoom);
  const panoRoom = PANORAMA_ROOMS[activePanoramaRoom];

  const cardRoomName = isPano ? panoRoom.name : activeStop.roomName;
  const cardTitle = isPano ? panoRoom.title : activeStop.title;
  const cardDesc = isPano ? panoRoom.description : activeStop.description;
  const cardTags = isPano ? panoRoom.tags : activeStop.tags;
  const stopNum = String((isPano ? panoIdx : activeStopIndex) + 1).padStart(2, '0');
  const totalNum = String(isPano ? panoRoomList.length : stops.length).padStart(2, '0');

  const dpadProps = (key: 'forward' | 'backward' | 'left' | 'right') => ({
    onPointerDown: () => setDpadInput(key, true),
    onPointerUp: () => setDpadInput(key, false),
    onPointerCancel: () => setDpadInput(key, false),
    onPointerLeave: () => setDpadInput(key, false),
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-4 py-4 md:px-8 md:py-6 text-[#1a1a1a]">
      {/* LIVE ELEVATOR / STAIRS STATUS BANNER */}
      {elevatorStatusText && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#161618]/90 text-[#F0E1C7] border border-[#D4A95E]/50 px-5 py-2 text-xs font-medium tracking-wide shadow-2xl backdrop-blur-md">
          {elevatorStatusText}
        </div>
      )}

      {/* TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        {/* Top-Left: Back to Dollhouse */}
        <button
          onClick={backToDollhouse}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/85 hover:bg-white border border-black/10 px-4 py-2 text-xs font-medium text-[#1a1a1a] shadow-md backdrop-blur-md transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          3D Plan
        </button>

        {walkMode==='FREE'&&<details className="pointer-events-auto relative text-xs">
          <summary className="rounded-full bg-white/90 px-4 py-2 cursor-pointer">{unit.block} blok · Dəhliz</summary>
          <div className="absolute right-0 mt-2 rounded-xl p-2 bg-white/95 shadow-lg w-60">
            <button className="w-full p-2 rounded-lg bg-stone-800 text-white" onClick={e=>{
              e.currentTarget.closest('details')!.open=false;
              requestWalkTo(...landmarks.lobbyCenter,...landmarks.world(0,0));
            }}>Dəhlizə çıx</button>
            {landmarks.flats.slice().sort((a,b)=>a.index-b.index).map(u=><button key={u.id}
              className={`block w-full p-2 rounded-lg hover:bg-stone-200 ${u===unit?'bg-amber-100':''}`}
              onClick={e=>{
                e.currentTarget.closest('details')!.open=false;
                if(u===unit)requestWalkTo(...landmarks.insideHall,0,0);
                else enterUnit(u);
              }}>{label(u,currentFloorNumber)} · {u.id} · {u.design} · {u.area.toFixed(2)} m²</button>)}
            <p className="p-2 text-stone-600">Yerə kliklə və ya basılı saxlayıb yönləndir. Taçpadda iki barmaqla sürüşdür.</p>
          </div>
        </details>}
        {/* Top-Center: 360° Photorealistic Panorama (Default) + 3D Free Walk + Guided */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/90 border border-black/10 p-1 shadow-md backdrop-blur-md">
          <button
            onClick={() => {
              setWalkthroughPhotoMode(false);
              setWalkMode('PANORAMA');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all cursor-pointer ${
              !walkthroughPhotoMode && walkMode === 'PANORAMA'
                ? 'bg-[#1F1F22] text-white'
                : 'text-[#4A4A4F] hover:text-[#1a1a1a]'
            }`}
          >
            360° Canlı Tur
          </button>
          <button
            onClick={() => {
              setWalkthroughPhotoMode(false);
              setWalkMode('FREE');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all cursor-pointer ${
              !walkthroughPhotoMode && walkMode === 'FREE'
                ? 'bg-[#1F1F22] text-white'
                : 'text-[#4A4A4F] hover:text-[#1a1a1a]'
            }`}
          >
            <Footprints className="w-3.5 h-3.5 text-[#D4A95E]" />
            3D Sərbəst Gəzinti
          </button>
          <button
            onClick={() => {
              setWalkthroughPhotoMode(false);
              setWalkMode('GUIDED');
            }}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
              !walkthroughPhotoMode && walkMode === 'GUIDED'
                ? 'bg-[#1F1F22] text-white'
                : 'text-[#4A4A4F] hover:text-[#1a1a1a]'
            }`}
          >
            <Route className="w-3.5 h-3.5 text-[#D4A95E]" />
            Avto Tur
          </button>
          <span className="hidden md:inline-block px-2.5 text-[12px] font-semibold text-[#845A28] border-l border-black/10">
            Mərtəbə {String(currentFloorNumber).padStart(2, '0')}
          </span>
        </div>

      </header>

      {/* BOTTOM ROW: Room Card + Navigation & Lobby Shortcuts + Walk D-Pad + Mini-Map */}
      <footer className="flex flex-col-reverse lg:flex-row lg:items-end justify-between gap-3">
        {/* BOTTOM-LEFT: Compact Editorial Room Card */}
        {walkMode !== "FREE" && <div
          key={isPano ? activePanoramaRoom : activeStop.id}
          className="pointer-events-auto bg-white/88 backdrop-blur-md border border-black/5 rounded-2xl shadow-xl p-4 w-full sm:w-72"
        >
          <div className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#845A28] mb-1">
            {stopNum} / {totalNum} · {cardRoomName}
          </div>
          <h3 className="font-display text-xl font-medium leading-snug text-[#1a1a1a]">
            {cardTitle}
          </h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A4A4F]">
            {cardDesc}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {cardTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#1F1F22]/5 border border-black/10 px-2 py-0.5 text-[10px] font-medium text-[#3A3835]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        }
        {/* BOTTOM-CENTER: Lobby/Elevator/Door Shortcuts + Room Dots */}
        {walkMode === 'FREE' ? <RoomLinks /> : <div className="pointer-events-auto self-center flex flex-col items-center gap-2">
          {/* Direct Interactive Shortcuts: Elevator, Stairs, Front Door */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-[#161618]/85 backdrop-blur-md border border-white/15 px-2.5 py-1.5 shadow-xl text-white">
            <button
              onClick={() => {
                if (isPano) {
                  setActivePanoramaRoom('lobby');
                  setElevatorPanelOpen(true);
                } else {
                  setWalkthroughPhotoMode(false);
                  requestWalkTo(
                    landmarks.elevatorCabin[0],
                    landmarks.elevatorCabin[1],
                    landmarks.lobbyCenter[0],
                    landmarks.lobbyCenter[1]
                  );
                  setElevatorPanelOpen(true);
                }
              }}
              className="rounded-full bg-[#D4A95E] hover:bg-[#e4bc74] text-[#161618] px-3 py-1 text-[11px] font-semibold tracking-wide transition-colors cursor-pointer"
            >
              Liftə Min ({currentFloorNumber})
            </button>
            <button
              onClick={() => {
                if (isPano) {
                  setActivePanoramaRoom('lobby');
                } else {
                  setWalkthroughPhotoMode(false);
                  requestWalkTo(
                    landmarks.stairsBottom[0],
                    landmarks.stairsBottom[1],
                    landmarks.stairsMid[0],
                    landmarks.stairsMid[1]
                  );
                }
              }}
              className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer"
            >
              Pilləkən
            </button>
            <button
              onClick={() => {
                if (isPano) {
                  setActivePanoramaRoom('living');
                } else {
                  setWalkthroughPhotoMode(false);
                  setFrontDoorOpen(true);
                  requestWalkTo(landmarks.insideHall[0], landmarks.insideHall[1], 0, 0);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer"
            >
              <DoorOpen className="w-3 h-3 text-[#D4A95E]" />
              Qapıdan Gir
            </button>
          </div>

          {/* Room Step Navigation Pill */}
          <div className="flex items-center gap-2 rounded-full bg-white/88 backdrop-blur-md border border-black/10 px-3 py-1.5 shadow-xl">
            <button
              onClick={() => {
                if (isPano) {
                  setActivePanoramaRoom(panoRoomList[Math.max(0, panoIdx - 1)]);
                } else {
                  jumpToStop(Math.max(0, activeStopIndex - 1));
                }
              }}
              disabled={isPano ? panoIdx === 0 : activeStopIndex === 0}
              className="w-7 h-7 flex items-center justify-center rounded-full text-[#1a1a1a] hover:bg-black/5 disabled:opacity-30 cursor-pointer"
              aria-label="Previous room"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 px-1">
              {isPano
                ? panoRoomList.map((rid) => {
                    const active = rid === activePanoramaRoom;
                    return (
                      <button
                        key={rid}
                        onClick={() => setActivePanoramaRoom(rid)}
                        title={PANORAMA_ROOMS[rid].name}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          active ? 'w-6 bg-[#1F1F22]' : 'w-2 bg-black/25 hover:bg-black/50'
                        }`}
                      />
                    );
                  })
                : stops.map((stop, idx) => {
                    const active = idx === activeStopIndex;
                    return (
                      <button
                        key={stop.id}
                        onClick={() => jumpToStop(idx)}
                        title={stop.roomName}
                        aria-label={stop.roomName}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          active ? 'w-6 bg-[#1F1F22]' : 'w-2 bg-black/25 hover:bg-black/50'
                        }`}
                      />
                    );
                  })}
            </div>

            <button
              onClick={() => {
                if (isPano) {
                  setActivePanoramaRoom(panoRoomList[Math.min(panoRoomList.length - 1, panoIdx + 1)]);
                } else {
                  jumpToStop(Math.min(stops.length - 1, activeStopIndex + 1));
                }
              }}
              disabled={isPano ? panoIdx === panoRoomList.length - 1 : activeStopIndex === stops.length - 1}
              className="w-7 h-7 flex items-center justify-center rounded-full text-[#1a1a1a] hover:bg-black/5 disabled:opacity-30 cursor-pointer"
              aria-label="Next room"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="h-4 w-[1px] bg-black/15 mx-0.5" />

            <button
              onClick={backToDollhouse}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium text-[#1a1a1a] hover:bg-black/5 cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-[#845A28]" />
              <span className="hidden sm:inline">Plan</span>
            </button>
          </div>
        </div>

        }
        {/* BOTTOM-RIGHT: On-Screen Walk D-Pad + Live 2D SVG Mini-Map */}
        <div className="flex items-end gap-2.5 self-end scale-75 origin-bottom-right lg:scale-100">
          {walkMode === 'FREE' && (
            <div className="pointer-events-auto touch-none grid grid-cols-3 gap-1 rounded-xl bg-white/85 backdrop-blur-md border border-black/10 p-1.5 shadow-lg">
              <div />
              <button
                {...dpadProps('forward')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1F1F22] hover:bg-[#35353A] active:scale-95 text-white cursor-pointer"
                title="İrəli (W)"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                {...dpadProps('left')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1F1F22]/10 hover:bg-[#1F1F22]/20 active:scale-95 text-[#1F1F22] cursor-pointer"
                title="Sola (A)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                {...dpadProps('backward')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1F1F22]/10 hover:bg-[#1F1F22]/20 active:scale-95 text-[#1F1F22] cursor-pointer"
                title="Geri (S)"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                {...dpadProps('right')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1F1F22]/10 hover:bg-[#1F1F22]/20 active:scale-95 text-[#1F1F22] cursor-pointer"
                title="Sağa (D)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="hidden xl:block">
            <LiveMiniMap />
          </div>
        </div>
      </footer>

      {/* INTERACTIVE ELEVATOR FLOOR KEYPAD MODAL (Floors 02–15) */}
      {elevatorPanelOpen && (
        <div className="pointer-events-auto fixed right-6 top-1/2 -translate-y-1/2 z-40 w-64 rounded-2xl border border-[#D4A95E]/40 bg-[#161618]/95 p-5 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.1em] text-[#D4A95E]">
                SİNPAŞ S · LİFT
              </div>
              <div className="text-sm font-medium mt-0.5">
                Hazırkı Mərtəbə: <span className="text-[#f5b971] font-bold">{currentFloorNumber}</span>
              </div>
            </div>
            <button
              onClick={() => setElevatorPanelOpen(false)}
              className="text-white/75 hover:text-white cursor-pointer"
              aria-label="Bağla"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 14 }, (_, i) => i + 2).map((fl) => {
              const isCurrent = fl === currentFloorNumber;
              return (
                <button
                  key={fl}
                  disabled={isElevatorMoving}
                  onClick={() => rideElevatorToFloor(fl)}
                  className={`h-10 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                    isCurrent
                      ? 'bg-[#D4A95E] text-[#161618] border-[#f5b971] shadow-[0_0_12px_rgba(212,169,94,0.6)]'
                      : 'bg-white/5 text-white/85 border-white/15 hover:bg-white/15 hover:border-[#D4A95E]/60'
                  }`}
                >
                  {String(fl).padStart(2, '0')}
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] text-white/75 text-center">
            İstədiyiniz mərtəbəni seçin — lift qapıları bağlanıb qalxacaq.
          </p>
        </div>
      )}
    </div>
  );
}

function RoomLinks() {
  const design = useAppStore(s => s.selectedDesign);
  const apt = getParsedApartment(design);
  const currentRoom = useAppStore(s => apt.rooms.find(r =>
    pointInPoly(s.cameraTelemetry.x,s.cameraTelemetry.z,r.points))?.id);
  const stops = projectConfig.apartments[design].stops;
  return <nav aria-label="Otaqlar" className="pointer-events-auto flex max-w-full overflow-x-auto rounded-3xl bg-black/65 p-1 text-xs text-white backdrop-blur-md">
    {apt.rooms.map(room => {
      const active = room.id === currentRoom;
      const stop = stops.find(s => s.roomId === room.id);
      return <button key={room.id} aria-current={active ? 'location' : undefined}
        className={`shrink-0 rounded-full px-3 py-2 ${active ? 'bg-white text-black' : 'hover:bg-white/20'}`}
        onClick={() => {
          const [px,pz] = safeSpot(apt, stop?.position[0] ?? room.center[0], stop?.position[2] ?? room.center[1], room.id);
          useAppStore.getState().requestWalkTo(px,pz,stop?.target[0] ?? px,stop?.target[2] ?? pz-1);
        }}>{room.name === 'Yataq otağı' && apt.rooms.filter(r => r.name === room.name).length > 1 ? (room.id === 'R2' ? 'Əsas yataq otağı' : 'Yataq otağı II') : room.name}</button>;
    })}
  </nav>;
}
