import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronUp,
  ChevronDown,
  X,
  CheckCircle2,
  Eye,
  EyeOff,
  Compass,
  Building2,
  Trees,
  Globe,
  Layers,
} from 'lucide-react';
import { ApartmentTypeCode, projectConfig } from '../config/projectConfig';
import { ExteriorPreset, useAppStore } from '../store/useAppStore';

const DESIGN_CODES: ApartmentTypeCode[] = ['3S', '2S', '1S59', '1S58', '1K'];

const PRESET_BUTTONS: { id: ExteriorPreset; label: string; icon: React.ReactNode }[] = [
  { id: 'OVERVIEW', label: '360° Bina', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'STREET', label: 'Küçə', icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'COURTYARD', label: 'Həyət', icon: <Trees className="w-3.5 h-3.5" /> },
  { id: 'AERIAL', label: 'Şəhər & Dəniz', icon: <Globe className="w-3.5 h-3.5" /> },
];

export function HeroOverlay() {
  const stage = useAppStore((s) => s.stage);
  const visualQuality = useAppStore((s) => s.visualQuality);
  const selectedFloorIndex = useAppStore((s) => s.selectedFloorIndex);
  const selectedDesign = useAppStore((s) => s.selectedDesign);
  const exteriorPreset = useAppStore((s) => s.exteriorPreset);
  const hideHeroUI = useAppStore((s) => s.hideHeroUI);
  const setVisualQuality = useAppStore((s) => s.setVisualQuality);
  const selectFloor = useAppStore((s) => s.selectFloor);
  const setSelectedDesign = useAppStore((s) => s.setSelectedDesign);
  const setExteriorPreset = useAppStore((s) => s.setExteriorPreset);
  const toggleHideHeroUI = useAppStore((s) => s.toggleHideHeroUI);
  const enterResidence = useAppStore((s) => s.enterResidence);
  const isBookingOpen = useAppStore((s) => s.isBookingOpen);
  const setBookingOpen = useAppStore((s) => s.setBookingOpen);

  const [submitted, setSubmitted] = useState(false);

  const isHero = stage === 'HERO';
  const isZooming = stage === 'ZOOM_TO_FLOOR';

  if (!isHero && !isZooming) return null;

  const activeFloor = projectConfig.floors[selectedFloorIndex];
  const activeApt = projectConfig.apartments[selectedDesign];

  const handleCardWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    if (e.deltaY > 10) {
      selectFloor(Math.max(0, selectedFloorIndex - 1));
    } else if (e.deltaY < -10) {
      selectFloor(Math.min(projectConfig.floors.length - 1, selectedFloorIndex + 1));
    }
  };

  return (
    <>
      {/* Stage 2: Floating Floor Indicator during ZOOM_TO_FLOOR */}
      {isZooming && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="flex flex-col items-center rounded-3xl bg-black/55 backdrop-blur-xl px-10 py-6 border border-white/15">
            <span className="text-[11px] uppercase tracking-[0.35em] text-[#f5b971] mb-1">
              Mərtəbəyə Giriş
            </span>
            <span className="font-display text-8xl font-light text-white tracking-tight">
              {activeFloor.floorNumber}
            </span>
            <span className="mt-1 text-xs tracking-[0.2em] uppercase text-white/80">
              {activeFloor.block} Blok · {activeApt.code} ({activeApt.totalArea})
            </span>
          </div>
        </div>
      )}

      {/* Stage 1: Full Hero UI */}
      <div
        className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-5 py-5 md:px-10 md:py-7 transition-opacity duration-300 ${
          isHero ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* TOP NAVIGATION BAR */}
        <header className="pointer-events-auto flex items-center justify-between">
          <div className="flex items-center gap-3 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 px-4 py-2">
            <svg width="20" height="32" viewBox="2 3 122 212" className="shrink-0" aria-label="SİNPAŞ S">
              <path
                fill="#FFFFFF"
                d="M4 52 L122 5 L122 59 L46 90 L122 112 L122 166 L4 213 L4 159 L78 129 L14 119 Q3 116 4 103 Z"
              />
            </svg>
            <div className="flex flex-col">
              <span className="font-brand text-xs font-semibold tracking-[0.25em] text-white uppercase">
                {projectConfig.brandName}
              </span>
              <span className="text-[8px] tracking-[0.25em] text-white/65 uppercase">
                {projectConfig.brandSubtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <nav className="hidden md:flex items-center gap-6 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 px-6 py-2.5 text-[10px] font-medium tracking-[0.22em] text-white/85 uppercase">
              <button
                onClick={() => enterResidence(undefined, 'FLOOR')}
                className="hover:text-[#f5b971] transition-colors cursor-pointer"
              >
                MƏRTƏBƏ PLANI
              </button>
              <button
                onClick={() => enterResidence(undefined, 'APARTMENT')}
                className="hover:text-[#f5b971] transition-colors cursor-pointer"
              >
                MƏNZİLLƏR
              </button>
              <button
                onClick={() => setExteriorPreset('AERIAL')}
                className="hover:text-[#f5b971] transition-colors cursor-pointer"
              >
                ŞƏHƏR & DƏNİZ
              </button>
              <button
                onClick={() => setBookingOpen(true)}
                className="hover:text-[#f5b971] transition-colors cursor-pointer"
              >
                ƏLAQƏ
              </button>
            </nav>

            {/* Visual Quality Switch: Canlı Foto-Real vs 360° 3D Model */}
            <div className="flex items-center rounded-full bg-black/55 backdrop-blur-xl border border-white/20 p-1">
              <button
                onClick={() => setVisualQuality('PHOTOREAL')}
                className={`px-3 py-1.5 rounded-full text-[10px] font-semibold tracking-wider uppercase transition-all cursor-pointer ${
                  visualQuality === 'PHOTOREAL'
                    ? 'bg-[#D4A95E] text-[#161618]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Canlı Vizual
              </button>
              <button
                onClick={() => setVisualQuality('REALTIME_3D')}
                className={`px-3 py-1.5 rounded-full text-[10px] font-semibold tracking-wider uppercase transition-all cursor-pointer ${
                  visualQuality === 'REALTIME_3D'
                    ? 'bg-[#D4A95E] text-[#161618]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                3D Model
              </button>
            </div>

            {/* Free 360° Explore Toggle (hides panels so you can orbit freely) */}
            <button
              onClick={toggleHideHeroUI}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-xl border border-white/20 px-4 py-2.5 text-[10px] font-medium tracking-[0.16em] uppercase text-white transition-all cursor-pointer"
              title={hideHeroUI ? 'Show Panels' : 'Hide Panels for Full 360° View'}
            >
              {hideHeroUI ? <Eye className="w-3.5 h-3.5 text-[#f5b971]" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideHeroUI ? 'Paneli Göstər' : '360° Sərbəst Baxış'}</span>
            </button>
          </div>
        </header>

        {/* MIDDLE CONTENT: Left Editorial Card + Right Floor Selector Card */}
        {!hideHeroUI && (
          <main className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 my-auto py-2">
            {/* LEFT COLUMN */}
            <div className="pointer-events-auto max-w-md rounded-2xl bg-black/45 backdrop-blur-xl border border-white/15 p-6 shadow-2xl">
              <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.28em] text-[#f5b971] uppercase">
                <span className="h-[1px] w-5 bg-[#f5b971]" />
                {projectConfig.location}
              </p>
              <h1 className="text-4xl md:text-5xl font-light tracking-tight leading-[0.98] text-white uppercase">
                {projectConfig.heroHeadline.map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </h1>
              <p className="mt-3.5 text-xs text-white/80 leading-relaxed font-light">
                {projectConfig.heroSubtitle}
              </p>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => enterResidence(undefined, 'FLOOR')}
                  className="inline-flex items-center gap-2 bg-white text-[#161618] px-4 py-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase rounded-md hover:bg-[#F0E1C7] transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  MƏRTƏBƏ VƏ LİFTLƏR
                </button>
                <button
                  onClick={() => setBookingOpen(true)}
                  className="inline-flex items-center gap-2 border border-white/30 bg-white/10 text-white px-4 py-2.5 text-[10px] font-medium tracking-[0.18em] uppercase rounded-md hover:bg-white/20 transition-colors cursor-pointer"
                >
                  BAXIŞA YAZIL
                </button>
              </div>

              {/* 4-Column Stat Bar */}
              <div className="mt-5 pt-4 border-t border-white/15 grid grid-cols-4 gap-3">
                {projectConfig.metrics.map((m) => (
                  <div key={m.label}>
                    <div className="text-base md:text-lg font-semibold tracking-tight text-white">
                      {m.value}
                    </div>
                    <div className="text-[8px] tracking-[0.18em] uppercase text-white/60 mt-0.5">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN: Floating Floor Selector Card */}
            <aside
              onWheel={handleCardWheel}
              className="pointer-events-auto bg-black/55 backdrop-blur-xl border border-white/15 rounded-2xl p-5 w-full sm:w-80 shadow-2xl"
            >
              <div className="flex items-center justify-between text-[10px] tracking-[0.24em] uppercase text-white/60 mb-2.5">
                <span>Mərtəbə Seçimi</span>
                <span className="text-[#f5b971]">{activeFloor.block} Blok</span>
              </div>

              {/* Large Floor Numeral + All 14 Residential Floors (02–15) Selector Grid */}
              <div className="border-b border-white/10 pb-3.5 mb-3.5">
                <div className="flex items-center justify-between mb-2.5">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.22em] text-white/50 mb-0.5">
                      Mərtəbə (02 – 15)
                    </div>
                    <div className="font-display text-5xl font-light leading-none text-white tracking-tight">
                      {activeFloor.floorNumber}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => selectFloor(Math.max(0, selectedFloorIndex - 1))}
                      disabled={selectedFloorIndex === 0}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white disabled:opacity-25 cursor-pointer"
                      aria-label="Lower floor"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        selectFloor(Math.min(projectConfig.floors.length - 1, selectedFloorIndex + 1))
                      }
                      disabled={selectedFloorIndex === projectConfig.floors.length - 1}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white disabled:opacity-25 cursor-pointer"
                      aria-label="Higher floor"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {projectConfig.floors.map((fl, idx) => (
                    <button
                      key={fl.floorNumber}
                      onClick={() => enterResidence(idx, 'APARTMENT')}
                      className={`py-1 rounded text-[10px] font-semibold tracking-wider transition-all cursor-pointer ${
                        idx === selectedFloorIndex
                          ? 'bg-[#f5b971] text-[#161618] shadow-sm'
                          : 'bg-white/5 text-white/65 hover:text-white hover:bg-white/15'
                      }`}
                    >
                      {fl.floorNumber}
                    </button>
                  ))}
                </div>
              </div>

              {/* Real Sinpaş S Apartment Type Selector Pills */}
              <div className="mb-3.5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-white/50 mb-1.5">
                  Mənzil Tipi
                </div>
                <div className="flex gap-1.5">
                  {DESIGN_CODES.map((code) => (
                    <button
                      key={code}
                      onClick={() => setSelectedDesign(code)}
                      className={`flex-1 py-1.5 rounded text-[10px] font-medium tracking-wider transition-all cursor-pointer ${
                        selectedDesign === code
                          ? 'bg-white text-[#161618]'
                          : 'bg-white/10 text-white/75 hover:bg-white/20'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              {/* Unit Specs Grid */}
              <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs mb-4">
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-white/50">Ümumi Sahə</div>
                  <div className="text-white font-medium">{activeApt.totalArea}</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-white/50">Plan</div>
                  <div className="text-white font-medium">{activeApt.nameAz}</div>
                </div>
              </div>

              {/* Primary CTA: Enter Photorealistic Apartment Design Directly! */}
              <div className="space-y-2">
                <button
                  onClick={() => enterResidence(undefined, 'APARTMENT')}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#D4A95E] hover:bg-[#e4bc74] text-[#161618] py-2.5 text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  MƏNZİL DİZAYNINA BAX ({activeApt.code})
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => enterResidence(undefined, 'FLOOR')}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white py-2 text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  MƏRTƏBƏ PLANI (LİFT & PİLLƏKƏN)
                </button>
              </div>
            </aside>
          </main>
        )}

        {/* BOTTOM BAR: 360° EXTERIOR CAMERA PRESETS & INTERACTION HINT */}
        <footer className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="hidden sm:block text-[10px] tracking-[0.16em] text-white/90 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10">
            Sol klik: 360° fırlat · Siçan çarxı: Yaxınlaşdır / Uzaqlaşdır · Sağ klik: Sürüşdür
          </div>

          {/* Camera View Preset Dock */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 p-1 shadow-xl">
            {PRESET_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                onClick={() => setExteriorPreset(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                  exteriorPreset === btn.id
                    ? 'bg-[#D4A95E] text-[#161618]'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
              </button>
            ))}
          </div>

          <p className="text-[10px] tracking-[0.16em] text-white/80 bg-black/35 backdrop-blur-md px-3 py-1 rounded-full uppercase">
            Vizualizasiya
          </p>
        </footer>
      </div>

      {/* BAXIŞA YAZIL MODAL */}
      {isBookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#161618] p-7 text-white shadow-2xl">
            <button
              onClick={() => {
                setBookingOpen(false);
                setSubmitted(false);
              }}
              className="absolute top-5 right-5 text-white/50 hover:text-white cursor-pointer"
              aria-label="Pəncərəni bağla"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-[10px] tracking-[0.28em] uppercase text-[#D4A95E] mb-1">
              {projectConfig.brandName} · Fərdi təqdimat
            </p>
            <h2 className="font-display text-3xl font-light mb-2">Baxışa yazıl</h2>
            <p className="text-xs text-white/60 mb-6">
              Mərtəbə {activeFloor.floorNumber} · {activeApt.nameAz} ({activeApt.totalArea}) üçün təqdimat.
            </p>

            {submitted ? (
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#D4A95E] mb-3" />
                <p className="text-sm font-medium text-white">Müraciətiniz Qəbul Olundu</p>
                <p className="text-xs text-white/60 mt-1">
                  Satış məsləhətçimiz qısa zamanda sizinlə əlaqə saxlayacaq.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-3.5"
              >
                <input
                  required
                  type="text"
                  placeholder="Ad və Soyad"
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#D4A95E] focus:outline-none"
                />
                <input
                  required
                  type="tel"
                  placeholder="Telefon Nömrəsi"
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#D4A95E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#D4A95E] hover:bg-[#e4bc74] text-[#161618] py-3 text-xs font-semibold tracking-[0.2em] uppercase transition-colors cursor-pointer"
                >
                  TƏQDİMAT SİFARİŞ ET
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
