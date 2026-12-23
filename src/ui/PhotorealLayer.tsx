import React, { useEffect, useRef, useState } from 'react';
import { ExteriorPreset, useAppStore } from '../store/useAppStore';
import { projectConfig } from '../config/projectConfig';

const EXTERIOR_RENDERS: Record<ExteriorPreset, string> = {
  OVERVIEW: './renders/exterior/overview.jpg',
  STREET: './renders/exterior/street.jpg',
  COURTYARD: './renders/exterior/courtyard.jpg',
  AERIAL: './renders/exterior/aerial.jpg',
};

// Ordered like the tour stops, followed by additional photo-only views.
const rooms = {
  '1K': ['Qonaq otağı', 'Mətbəx', 'Sanitar qovşağı', 'Lociya'],
  '1S58': ['Studiya', 'Yataq otağı', 'Sanitar qovşağı', 'Mətbəx'],
  '1S59': ['Studiya', 'Lociya', 'Yataq otağı', 'Sanitar qovşağı'],
  '2S': ['Studiya', 'Lociya', 'Mətbəx', 'Hol', 'Yataq otağı', 'Sanitar qovşağı'],
  '3S': ['Studiya', 'Lociya', 'Yemək zonası', 'Mətbəx', 'Hol', 'Yataq otağı II', 'Əsas yataq otağı', 'Sanitar qovşağı'],
};

export function PhotorealLayer() {
  const stage = useAppStore((s) => s.stage);
  const visualQuality = useAppStore((s) => s.visualQuality);
  const walkthroughPhotoMode = useAppStore((s) => s.walkthroughPhotoMode);
  const dollhouseMode = useAppStore((s) => s.dollhouseMode);
  const exteriorPreset = useAppStore((s) => s.exteriorPreset);
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const activeStopIndex = useAppStore((s) => s.activeStopIndex);
  const selectFloor = useAppStore((s) => s.selectFloor);
  const enterResidence = useAppStore((s) => s.enterResidence);
  const startWalkthrough = useAppStore((s) => s.startWalkthrough);
  const back = useAppStore(s => s.backToDollhouse);
  const setPhoto = useAppStore(s => s.setWalkthroughPhotoMode);
  const setMode = useAppStore(s => s.setWalkMode);
  const [view, setView] = useState(0);
  useEffect(() => setView(activeStopIndex), [activeStopIndex, selectedDesign, walkthroughPhotoMode, stage]);

  // Smooth mouse-drag pan & wheel zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1.06);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });

  // Reset pan/zoom smoothly when switching scenes
  useEffect(() => {
    setPan({ x: 0, y: 0 });
    setZoom(stage === 'DOLLHOUSE' ? 1.0 : 1.06);
  }, [stage, exteriorPreset, selectedDesign, activeStopIndex]);

  if (stage === 'WALKTHROUGH' && !walkthroughPhotoMode) return null;
  if (stage !== 'WALKTHROUGH' && visualQuality !== 'PHOTOREAL') return null;
  if (stage === 'DOLLHOUSE' && dollhouseMode === 'FLOOR') return null;

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pan.x,
      baseY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
    const maxPan = stage === 'DOLLHOUSE' ? 180 : 140 * zoom;
    setPan({
      x: Math.max(-maxPan, Math.min(maxPan, dragRef.current.baseX + dx)),
      y: Math.max(-maxPan * 0.65, Math.min(maxPan * 0.65, dragRef.current.baseY + dy)),
    });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const onWheel = (e: React.WheelEvent) => {
    const nextZoom = Math.max(1.0, Math.min(2.0, zoom - e.deltaY * 0.0008));
    setZoom(nextZoom);
  };

  // --- STAGE 1 & 2: PHOTOREALISTIC EXTERIOR ---
  if (stage === 'HERO' || stage === 'ZOOM_TO_FLOOR') {
    const isZooming = stage === 'ZOOM_TO_FLOOR';
    const imgSrc = EXTERIOR_RENDERS[exteriorPreset];
    // Map floor 02..15 (index 0..13) to vertical percentage on the full wide p03 facade
    const floorTopPct = (idx: number) => 70 - (idx / 13) * 58;
    const activeFloorPct = floorTopPct(selectedFloorIndex);

    return (
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
        className="fixed inset-0 z-10 overflow-hidden bg-[#12161E] cursor-grab active:cursor-grabbing select-none"
      >
        <div
          className="relative w-full h-full transition-transform duration-700 ease-out"
          style={{
            transform: isZooming
              ? `translate3d(-40px, ${(45 - activeFloorPct) * 7}px, 0) scale(2.45)`
              : `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <img
            src={imgSrc}
            alt="SİNPAŞ S Photorealistic Exterior"
            draggable={false}
            className="w-full h-full object-cover"
          />

          {/* Interactive Clickable Floor Bands (02–15) directly on the Photorealistic Building! */}
          {exteriorPreset === 'OVERVIEW' && !isZooming && (
            <div className="absolute left-[56%] right-[16%] top-[10%] bottom-[24%] flex flex-col-reverse">
              {projectConfig.floors.map((fl, idx) => {
                const isSelected = idx === selectedFloorIndex;
                return (
                  <button
                    key={fl.floorNumber}
                    onMouseEnter={() => selectFloor(idx)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragRef.current.moved) return;
                      enterResidence(idx, 'APARTMENT');
                    }}
                    className={`group relative flex-1 w-full transition-all duration-200 cursor-pointer border-y ${isSelected
                      ? 'border-[#f5b971] bg-[#f5b971]/28 shadow-[0_0_24px_rgba(245,185,113,0.65)]'
                      : 'border-transparent hover:border-[#f5b971]/70 hover:bg-[#f5b971]/18'
                      }`}
                    title={`Mərtəbə ${fl.floorNumber} — Daxil ol`}
                  >
                    {isSelected && (
                      <span className="pointer-events-none absolute -left-32 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/80 border border-[#f5b971]/70 px-3 py-1 text-[10px] font-semibold tracking-wider text-[#f5b971] shadow-xl backdrop-blur-md">
                        Mərtəbə {fl.floorNumber} · Daxil ol →
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- STAGE 3: PHOTOREALISTIC RAYTRACED ISOMETRIC CUTAWAY (Blender Cycles) ---
  if (stage === 'DOLLHOUSE') {
    const isoImg = `./renders/iso/${selectedDesign}.png`;
    const stops = projectConfig.apartments[selectedDesign].stops;

    // Curated clickable room hotspot coordinates (%) over the raytraced isometric cutaway
    const isoHotspots = stops.flatMap((stop, stopIdx) => {
      const point = stopIdx === 0 ? [56,54] : stop.id === 'loggia' || stop.id === 'corner' ? [74,34]
        : stop.id === 'kitchen' ? [46,63] : stop.id === 'bedroom' || stop.id === 'bedroom-master' ? [34,56] : null;
      return point ? [{ x: point[0], y: point[1], label: rooms[selectedDesign][stopIdx], stopIdx }] : [];
    });

    return (
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
        className="fixed inset-0 z-10 flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none"
        style={{
          background: 'radial-gradient(circle at 50% 45%, #F5EDE0 0%, #E7D8C3 100%)',
        }}
      >
        <div
          className="relative max-w-[92vw] max-h-[84vh] transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <img
            src={isoImg}
            alt={`SİNPAŞ S ${selectedDesign} Isometric Cutaway`}
            draggable={false}
            className="max-w-[90vw] max-h-[82vh] object-contain drop-shadow-[0_32px_48px_rgba(60,46,32,0.22)]"
          />

          {/* Interactive Pulsing Room Hotspots right on the Raytraced Cutaway */}
          {isoHotspots.map((hs, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                startWalkthrough(hs.stopIdx);
              }}
              style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 cursor-pointer"
            >
              <span className="relative flex h-6 w-6 items-center justify-center">
                <span className="hotspot-ring absolute inline-flex h-full w-full rounded-full bg-[#BD8E45]/75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-[#1F1F22] ring-2 ring-white shadow-md group-hover:scale-125 transition-transform" />
              </span>
              <span className="whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#1F1F22] shadow-lg border border-black/10 group-hover:bg-[#1F1F22] group-hover:text-white transition-colors">
                {hs.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // --- STAGE 4: PHOTOREALISTIC LIVING INTERIOR WALKTHROUGH ---
  if (stage === 'WALKTHROUGH') {
    const labels = rooms[selectedDesign];
    const index = labels[view] ? view : 0;
    return (
      <section className="fixed inset-0 z-30 bg-stone-950 text-white">
        <img src={`./renders/rooms/${selectedDesign}-${index}.webp`} alt={labels[index]}
          className="h-full w-full object-contain sm:object-cover" />
        <header className="absolute inset-x-0 top-0 flex justify-between p-4 text-xs">
          <button className="rounded-full bg-black/65 px-4 py-2" onClick={back}>← 3D Plan · {selectedDesign}</button>
          <div className="flex rounded-full bg-black/65">
            <button className="px-4 py-2" onClick={() => { setMode('PANORAMA'); setPhoto(false); }}>360°</button>
            <button className="px-4 py-2" onClick={() => { setMode('FREE'); setPhoto(false); }}>3D gəzinti</button>
          </div>
        </header>
        <nav className="absolute inset-x-3 bottom-5 mx-auto flex w-fit max-w-[94%] flex-wrap justify-center gap-1 rounded-3xl bg-black/65 p-2 text-xs backdrop-blur">
          {labels.map((label,i) => (
            <button key={label} aria-pressed={index === i} onClick={() => setView(i)}
              className={index === i ? 'rounded-full bg-white px-3 py-2 text-black' : 'rounded-full px-3 py-2 hover:bg-white/20'}>
              {label}
            </button>
          ))}
        </nav>
      </section>
    );
  }
  return null;
}
