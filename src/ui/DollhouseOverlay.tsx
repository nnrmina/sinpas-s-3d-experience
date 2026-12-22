import { ArrowLeft, Compass, RotateCcw, Layers, Home } from 'lucide-react';
import { ApartmentTypeCode, projectConfig } from '../config/projectConfig';
import { useAppStore } from '../store/useAppStore';

const DESIGN_CODES: ApartmentTypeCode[] = ['3S', '2S', '1S59', '1S58', '1K'];

export function DollhouseOverlay() {
  const stage = useAppStore((s) => s.stage);
  const visualQuality = useAppStore((s) => s.visualQuality);
  const dollhouseMode = useAppStore((s) => s.dollhouseMode);
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const selectedFlatLabel = useAppStore((s) => s.selectedFlatLabel);
  const setVisualQuality = useAppStore((s) => s.setVisualQuality);
  const setDollhouseMode = useAppStore((s) => s.setDollhouseMode);
  const setSelectedDesign = useAppStore((s) => s.setSelectedDesign);
  const backToBuilding = useAppStore((s) => s.backToBuilding);
  const startWalkthrough = useAppStore((s) => s.startWalkthrough);
  const triggerResetView = useAppStore((s) => s.triggerResetView);

  if (stage !== 'DOLLHOUSE') return null;

  const activeFloor = projectConfig.floors[selectedFloorIndex];
  const activeApt = projectConfig.apartments[selectedDesign];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-6 py-6 md:px-10 md:py-8 text-[#1a1a1a]">
      {/* TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        {/* Top-Left: Back to Building + Brand Name */}
        <div className="pointer-events-auto flex items-center gap-4">
          <button
            onClick={backToBuilding}
            className="inline-flex items-center gap-2 rounded-full bg-white/85 hover:bg-white border border-black/10 px-4 py-2 text-xs font-medium text-[#1a1a1a] shadow-sm backdrop-blur-md transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Binaya Qayıt
          </button>

          <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-black/15">
            <svg width="16" height="26" viewBox="2 3 122 212" aria-label="SİNPAŞ S">
              <path
                fill="#1F1F22"
                d="M4 52 L122 5 L122 59 L46 90 L122 112 L122 166 L4 213 L4 159 L78 129 L14 119 Q3 116 4 103 Z"
              />
            </svg>
            <span className="font-brand text-xs font-semibold tracking-[0.22em] uppercase text-[#1a1a1a]">
              {projectConfig.brandName}
            </span>
          </div>
        </div>

        {/* Top-Center: Full Floor vs Single Apartment + Photoreal / 3D Switch */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/85 border border-black/10 p-1 shadow-sm backdrop-blur-md">
          <button
            onClick={() => setDollhouseMode('FLOOR')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              dollhouseMode === 'FLOOR'
                ? 'bg-[#1F1F22] text-white shadow-sm'
                : 'text-[#4A4A4F] hover:text-[#1a1a1a] hover:bg-black/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#D4A95E]" />
            Bütün Mərtəbə (Lift & Pilləkən)
          </button>
          <button
            onClick={() => setDollhouseMode('APARTMENT')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              dollhouseMode === 'APARTMENT'
                ? 'bg-[#1F1F22] text-white shadow-sm'
                : 'text-[#4A4A4F] hover:text-[#1a1a1a] hover:bg-black/5'
            }`}
          >
            <Home className="w-3.5 h-3.5 text-[#D4A95E]" />
            Mənzil ({selectedDesign})
          </button>
          {dollhouseMode === 'APARTMENT' && (
            <button
              onClick={() =>
                setVisualQuality(visualQuality === 'PHOTOREAL' ? 'REALTIME_3D' : 'PHOTOREAL')
              }
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#D4A95E]/20 text-[#845A28] hover:bg-[#D4A95E]/35 transition-all cursor-pointer"
            >
              {visualQuality === 'PHOTOREAL' ? '3D Model' : 'Eskiz'}
            </button>
          )}
        </div>

        {/* Top-Right: Plan Type Switcher (in Apartment Mode) */}
        {dollhouseMode === 'APARTMENT' ? (
          <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/80 border border-black/10 p-1 shadow-sm backdrop-blur-md">
            {DESIGN_CODES.map((code) => (
              <button
                key={code}
                onClick={() => setSelectedDesign(code)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                  selectedDesign === code
                    ? 'bg-[#1F1F22] text-white shadow-sm'
                    : 'text-[#4A4A4F] hover:text-[#1a1a1a] hover:bg-black/5'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        ) : (
          <div className="hidden lg:block text-[11px] font-medium text-[#4A4A4F] bg-white/75 px-3.5 py-1.5 rounded-full border border-black/10">
            A Blok + B Blok · 14 Mənzil · 4 Lift · 2 Pilləkən
          </div>
        )}
      </header>

      {/* BOTTOM-CENTER: Minimal Studio Toolbar */}
      <footer className="flex flex-col items-center gap-2.5">
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-[0.26em] text-[#6a665f]">
            {dollhouseMode === 'FLOOR'
              ? `Mərtəbə ${activeFloor.floorNumber} · A & B Blok · 930,94 m²`
              : `${selectedFlatLabel ? `Mənzil ${selectedFlatLabel} · ` : ''}${activeApt.nameAz} · ${activeApt.totalArea}`}
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-normal tracking-tight text-[#1a1a1a] mt-0.5">
            {dollhouseMode === 'FLOOR'
              ? `Mərtəbə ${activeFloor.floorNumber} Planı`
              : `Mərtəbə ${activeFloor.floorNumber}`}
          </h2>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 border border-black/10 p-1.5 shadow-lg backdrop-blur-md">
          {dollhouseMode === 'FLOOR' ? (
            <button
              onClick={() => setDollhouseMode('APARTMENT')}
              className="inline-flex items-center gap-2 rounded-full bg-[#1F1F22] hover:bg-[#323236] text-white px-5 py-2.5 text-xs font-medium tracking-wide transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#D4A95E]" />
              Mənzil Kəsiyinə Bax ({selectedDesign})
            </button>
          ) : (
            <button
              onClick={() => startWalkthrough(0)}
              className="inline-flex items-center gap-2 rounded-full bg-[#1F1F22] hover:bg-[#323236] text-white px-5 py-2.5 text-xs font-medium tracking-wide transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#D4A95E]" />
              Mənzilə daxil ol
            </button>
          )}
          <button
            onClick={triggerResetView}
            title="Görünüşü Sıfırla"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#4A4A4F] hover:text-[#1a1a1a] hover:bg-black/5 transition-colors cursor-pointer"
            aria-label="Reset View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[10px] tracking-wider text-[#6a665f]">
          {dollhouseMode === 'FLOOR'
            ? '360° fırladın · Lift və pilləkənlərə yaxınlaşın · İstənilən mənzilə klikləyin · Vizualizasiya'
            : 'Mausla sürüşdürün və yaxınlaşdırın · Otaq nöqtəsinə klikləyib daxil olun · Vizualizasiya'}
        </p>
      </footer>
    </div>
  );
}
