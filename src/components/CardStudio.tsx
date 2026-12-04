import {
  ArrowRight,
  Camera,
  CameraOff,
  FlipHorizontal2,
  Flower2,
  Leaf,
  Snowflake,
  Sparkles,
  Sun,
  SwitchCamera,
  Ticket,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { FILM_FILTERS, FILTER_ORDER } from '../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
  type ThemeMotif,
} from '../lib/finishes';
import { LAYOUTS, LAYOUT_ORDER, getEffectiveLayout } from '../lib/layouts';
import { playToggleClick } from '../lib/sound';
import type {
  FacingMode,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../types/booth';
import { HoverTip } from './HoverTip';
import { SeasonalDepthOverlay } from './SeasonalDepthOverlay';
import { StudioHeader } from './StudioHeader';

interface CardStudioProps {
  layoutId: LayoutId;
  onLayoutChange: (layoutId: LayoutId) => void;
  finishId: PaperFinishId;
  onFinishChange: (finishId: PaperFinishId) => void;
  filterId: FilterId;
  onFilterChange: (filterId: FilterId) => void;
  canAccessPrint: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onGoHome: () => void;
  onStartShooting: () => void;
  onGoToPrint: () => void;
}

type MobileTab = 'seasonal' | 'studio' | 'layout' | 'film';

function LayoutMiniIcon({ layoutId }: { layoutId: LayoutId }) {
  if (layoutId === 'strip-4') {
    return (
      <svg viewBox="0 0 18 32" className="h-7 w-4 flex-shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="16" height="30" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <rect x="3.5" y="3.5" width="11" height="4.8" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="9.8" width="11" height="4.8" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="16.1" width="11" height="4.8" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="22.4" width="11" height="4.8" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  if (layoutId === 'strip-3') {
    return (
      <svg viewBox="0 0 18 30" className="h-7 w-4 flex-shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="16" height="28" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <rect x="3.5" y="3.5" width="11" height="6" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="11" width="11" height="6" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="18.5" width="11" height="6" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  if (layoutId === 'grid-2x3') {
    return (
      <svg viewBox="0 0 24 32" className="h-7 w-5 flex-shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="22" height="30" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <rect x="3.5" y="3.5" width="7.5" height="7" fill="currentColor" opacity="0.7" />
        <rect x="13" y="3.5" width="7.5" height="7" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="12.2" width="7.5" height="7" fill="currentColor" opacity="0.7" />
        <rect x="13" y="12.2" width="7.5" height="7" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="20.9" width="7.5" height="7" fill="currentColor" opacity="0.7" />
        <rect x="13" y="20.9" width="7.5" height="7" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  if (layoutId === 'grid-2x2') {
    return (
      <svg viewBox="0 0 26 30" className="h-7 w-6 flex-shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="24" height="28" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <rect x="3.5" y="3.5" width="8.5" height="8.5" fill="currentColor" opacity="0.7" />
        <rect x="14" y="3.5" width="8.5" height="8.5" fill="currentColor" opacity="0.7" />
        <rect x="3.5" y="14" width="8.5" height="8.5" fill="currentColor" opacity="0.7" />
        <rect x="14" y="14" width="8.5" height="8.5" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 30" className="h-7 w-5 flex-shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="22" height="28" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <rect x="3.5" y="3.5" width="17" height="17" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

function ThemeIcon({ motif }: { motif: ThemeMotif }) {
  if (motif === 'cinema') return <Ticket className="h-3.5 w-3.5" />;
  if (motif === 'midnight') return <Sparkles className="h-3.5 w-3.5" />;
  if (motif === 'christmas') return <Snowflake className="h-3.5 w-3.5" />;
  if (motif === 'autumn') return <Leaf className="h-3.5 w-3.5" />;
  if (motif === 'spring') return <Flower2 className="h-3.5 w-3.5" />;
  return <Sun className="h-3.5 w-3.5" />;
}

/**
 * Step 1: Interactive Photocard Design Selector with Live Camera Preview inside the card.
 * Uses ResizeObserver-measured pixel dimensions so the photocard preview is 100% visible on mobile & desktop.
 */
export function CardStudio({
  layoutId,
  onLayoutChange,
  finishId,
  onFinishChange,
  filterId,
  onFilterChange,
  canAccessPrint,
  muted,
  onToggleMute,
  onGoHome,
  onStartShooting,
  onGoToPrint,
}: CardStudioProps) {
  const layout = LAYOUTS[layoutId];
  const geom = getEffectiveLayout(layoutId, finishId);
  const finish = PAPER_FINISHES[finishId];
  const filterPreset = FILM_FILTERS[filterId];

  const [camPreviewOn, setCamPreviewOn] = useState(true);
  const [facingMode, setFacingMode] = useState<FacingMode>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [mobileTab, setMobileTab] = useState<MobileTab>('seasonal');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const stageSize = useMeasuredSize(stageRef, { width: 320, height: 320 });

  const fittedCard = computeFittedSize(
    stageSize.width,
    stageSize.height,
    geom.canvasWidth,
    geom.canvasHeight,
    14,
  );

  const {
    videoRef,
    status: cameraStatus,
    retry: retryCamera,
  } = useCamera({
    active: camPreviewOn,
    facingMode,
  });

  const handleToggleFacing = () => {
    playToggleClick(muted);
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setIsMirrored(next === 'user');
  };

  const handlePickFinish = (id: PaperFinishId) => {
    playToggleClick(muted, true);
    onFinishChange(id);
  };

  const handlePickLayout = (id: LayoutId) => {
    playToggleClick(muted, true);
    onLayoutChange(id);
  };

  const handlePickFilter = (id: FilterId) => {
    playToggleClick(muted);
    onFilterChange(id);
  };

  const renderSeasonalButtons = () => (
    <div className="grid grid-cols-2 gap-2">
      {SEASONAL_FINISH_ORDER.map((id) => {
        const preset = PAPER_FINISHES[id];
        const active = finishId === id;
        return (
          <HoverTip
            key={id}
            text={`${preset.label} — ${preset.tagline}`}
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => handlePickFinish(id)}
              className={`flex min-h-[54px] w-full items-center gap-3 rounded-full border px-3.5 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] shadow-[0_2px_0_#181715]'
                  : 'border-[#D6D0C4] bg-[#F4F1EA] hover:border-[#181715]'
              }`}
            >
              <span
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/20"
                style={{
                  backgroundColor: preset.paperHex,
                  color: preset.accentHex,
                }}
              >
                {preset.seasonalMotif && (
                  <ThemeIcon motif={preset.seasonalMotif} />
                )}
              </span>
              <div className="min-w-0 pr-1">
                <div className="truncate text-[13px] font-medium text-[#181715]">
                  {preset.shortLabel}
                </div>
                <div className="truncate text-[11px] text-[#57534C]">
                  {preset.tagline}
                </div>
              </div>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const renderStudioButtons = () => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {STUDIO_FINISH_ORDER.map((id) => {
        const preset = PAPER_FINISHES[id];
        const active = finishId === id;
        return (
          <HoverTip
            key={id}
            text={`${preset.label} — ${preset.tagline}`}
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => handlePickFinish(id)}
              className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-full border px-3.5 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] shadow-[0_2px_0_#181715]'
                  : 'border-[#D6D0C4] bg-[#F4F1EA] hover:border-[#181715]'
              }`}
            >
              <span
                className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/25"
                style={{ backgroundColor: preset.paperHex }}
              >
                {preset.hasSprockets && (
                  <span className="h-2 w-1 rounded-[1px] bg-[#121410]" />
                )}
              </span>
              <span className="truncate text-xs font-medium text-[#181715]">
                {preset.shortLabel}
              </span>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const renderLayoutButtons = () => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {LAYOUT_ORDER.map((id) => {
        const def = LAYOUTS[id];
        const active = layoutId === id;
        return (
          <HoverTip
            key={id}
            text={def.description}
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => handlePickLayout(id)}
              className={`flex min-h-[50px] w-full items-center gap-2.5 rounded-full border px-4 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715]'
              }`}
            >
              <LayoutMiniIcon layoutId={id} />
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">{def.shortLabel}</div>
                <div
                  className={`text-[11px] ${
                    active ? 'text-[#F4F1EA]/70' : 'text-[#57534C]'
                  }`}
                >
                  {def.slotCount} {def.slotCount === 1 ? 'shot' : 'shots'}
                </div>
              </div>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const renderFilterButtons = () => (
    <div className="flex flex-wrap gap-2">
      {FILTER_ORDER.map((id) => {
        const preset = FILM_FILTERS[id];
        const active = filterId === id;
        return (
          <HoverTip key={id} text={preset.description}>
            <button
              type="button"
              onClick={() => handlePickFilter(id)}
              className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] hover:border-[#181715]'
              }`}
            >
              {preset.label}
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F4F1EA] text-[#181715]">
      <StudioHeader
        activeStep="select-card"
        canAccessPrint={canAccessPrint}
        muted={muted}
        onToggleMute={onToggleMute}
        onGoHome={onGoHome}
        onSelectStep={(step) => {
          if (step === 'capture') onStartShooting();
          if (step === 'dispenser' && canAccessPrint) onGoToPrint();
        }}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LIVE PHOTOCARD PREVIEW STAGE (Guaranteed Visible on Mobile & Desktop) */}
        <section className="relative flex min-h-[250px] flex-1 flex-col items-center justify-center bg-[#EAE5DA]/80 px-4 py-3 lg:w-[50%] lg:p-8">
          <div
            ref={stageRef}
            className="flex h-full w-full flex-1 items-center justify-center"
          >
            {/* Mathematically Fitted Interactive Photocard Preview */}
            <div
              className="strip-paper-lift relative overflow-hidden rounded-[2px] transition-colors duration-200"
              style={{
                width: `${fittedCard.width}px`,
                height: `${fittedCard.height}px`,
                backgroundColor: finish.paperHex,
                color: finish.inkHex,
              }}
            >
              {/* Seasonal decorative inner frame border & foreground 3D photo-overlapping layer */}
              {finish.seasonalMotif && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[2.2%] border"
                    style={{ borderColor: finish.photoBorderHex }}
                  />
                  <SeasonalDepthOverlay motif={finish.seasonalMotif} />
                </>
              )}

              {/* Olive Contact Sheet sprocket strip */}
              {finish.hasSprockets && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[3%] left-[2%] right-[2%] flex justify-between"
                >
                  <div className="flex flex-col justify-between">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span
                        key={i}
                        className="block h-[4%] w-[6px] rounded-[1px] bg-[#121410]"
                      />
                    ))}
                  </div>
                  <div className="flex flex-col justify-between">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span
                        key={i}
                        className="block h-[4%] w-[6px] rounded-[1px] bg-[#121410]"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Dedicated Vintage Cinema Ticket Stub Header Preview */}
              {finish.seasonalMotif === 'cinema' && geom.headerOffset > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-[10%] top-[2.5%] z-30 flex flex-col items-center justify-center text-center"
                  style={{
                    height: `${(geom.headerOffset / geom.canvasHeight) * 100}%`,
                    color: finish.inkHex,
                  }}
                >
                  <span className="font-editorial text-sm italic leading-none sm:text-xl">
                    Theater Show
                  </span>
                  <div
                    className="mt-1 grid w-full grid-cols-4 border text-[7px] font-mono sm:text-[9px]"
                    style={{ borderColor: finish.inkHex }}
                  >
                    <div
                      className="border-r py-0.5 font-semibold"
                      style={{ borderColor: finish.inkHex }}
                    >
                      B2
                    </div>
                    <div
                      className="border-r py-0.5 font-semibold"
                      style={{ borderColor: finish.inkHex }}
                    >
                      0{layout.slotCount}
                    </div>
                    <div className="col-span-2 py-0.5 italic">Koma Cinema</div>
                  </div>
                </div>
              )}

              {/* Exact Percentage-Positioned Photo Slots Matching Print Layout */}
              {geom.slots.map((slot, idx) => {
                const leftPct = (slot.x / geom.canvasWidth) * 100;
                const topPct = (slot.y / geom.canvasHeight) * 100;
                const widthPct = (slot.width / geom.canvasWidth) * 100;
                const heightPct = (slot.height / geom.canvasHeight) * 100;
                const isLiveSlot = idx === 0;

                return (
                  <div
                    key={slot.index}
                    className="absolute overflow-hidden border"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                      borderColor: finish.photoBorderHex,
                      backgroundColor: finish.isDark ? '#201F1C' : '#DFD9CB',
                    }}
                  >
                    {isLiveSlot && camPreviewOn ? (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          autoPlay
                          className={`h-full w-full object-cover transition-opacity duration-200 ${
                            cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
                          }`}
                          style={{
                            filter: filterPreset.cssFilter,
                            transform: isMirrored ? 'scaleX(-1)' : 'none',
                          }}
                        />
                        {cameraStatus === 'ready' && filterPreset.previewTint && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                            style={{ backgroundColor: filterPreset.previewTint }}
                          />
                        )}
                        {cameraStatus !== 'ready' && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center">
                            <Camera
                              className="h-4 w-4 opacity-60"
                              style={{ color: finish.inkHex }}
                            />
                            <span
                              className="mt-1 font-mono text-[9px] uppercase tracking-wider opacity-75"
                              style={{ color: finish.inkHex }}
                            >
                              {cameraStatus === 'requesting'
                                ? 'Connecting…'
                                : 'Live Cam'}
                            </span>
                            {cameraStatus !== 'requesting' && (
                              <button
                                type="button"
                                onClick={retryCamera}
                                className="mt-1 rounded-full border px-2 py-0.5 text-[9px] font-medium cursor-pointer"
                                style={{
                                  borderColor: finish.photoBorderHex,
                                  color: finish.inkHex,
                                }}
                              >
                                Retry
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center">
                        <span
                          className="font-editorial text-lg opacity-45 sm:text-2xl tabular-nums"
                          style={{ color: finish.inkHex }}
                        >
                          0{idx + 1}
                        </span>
                      </div>
                    )}

                    {/* Preview quartz date stamp on last slot */}
                    {idx === layout.slots.length - 1 && (
                      <span
                        className="pointer-events-none absolute right-[4%] bottom-[4%] font-mono text-[8px] font-semibold tracking-wider tabular-nums sm:text-[10px]"
                        style={{
                          color: finish.quartzDateHex,
                          textShadow: '0 1px 2px rgba(20,10,4,0.65)',
                        }}
                      >
                        &apos;26 12 04
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Card Footer Preview (Brand + Theme Emblem) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center justify-center px-2 text-center"
                style={{
                  top: `${(geom.footerY / geom.canvasHeight) * 100}%`,
                }}
              >
                <div className="flex items-center gap-1.5">
                  {finish.seasonalMotif && finish.seasonalMotif !== 'cinema' && (
                    <span style={{ color: finish.accentHex }}>
                      <ThemeIcon motif={finish.seasonalMotif} />
                    </span>
                  )}
                  <span className="font-editorial text-sm italic leading-none sm:text-lg">
                    {finish.seasonalMotif === 'cinema'
                      ? 'koma studio.'
                      : 'Koma Booth'}
                  </span>
                  {finish.seasonalMotif && finish.seasonalMotif !== 'cinema' && (
                    <span style={{ color: finish.accentHex }}>
                      <ThemeIcon motif={finish.seasonalMotif} />
                    </span>
                  )}
                </div>
                {finish.editionStamp && finish.seasonalMotif !== 'cinema' && (
                  <span
                    className="mt-0.5 truncate font-mono text-[7px] uppercase tracking-[0.14em] sm:text-[9px]"
                    style={{ color: finish.mutedInkHex }}
                  >
                    {finish.editionStamp}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quiet Camera Preview Controls tucked in bottom-right of stage */}
          <div className="absolute right-3 bottom-3 flex items-center gap-1.5 sm:right-5 sm:bottom-5">
            {camPreviewOn && cameraStatus === 'ready' && (
              <>
                <HoverTip text={isMirrored ? 'Mirror preview is on' : 'Mirror preview is off'}>
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      setIsMirrored((m) => !m);
                    }}
                    aria-label="Mirror camera preview"
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                      isMirrored
                        ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                        : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#181715]'
                    }`}
                  >
                    <FlipHorizontal2 className="h-4 w-4" />
                  </button>
                </HoverTip>
                <HoverTip text="Switch between front and rear camera">
                  <button
                    type="button"
                    onClick={handleToggleFacing}
                    aria-label="Flip front or rear camera"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    <SwitchCamera className="h-4 w-4" />
                  </button>
                </HoverTip>
              </>
            )}

            <HoverTip
              text={
                camPreviewOn
                  ? 'Pause live camera inside the card preview'
                  : 'Turn on live camera preview inside your photocard'
              }
            >
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  setCamPreviewOn((v) => !v);
                }}
                aria-label={camPreviewOn ? 'Hide live camera preview' : 'Show live camera preview'}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-3 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                {camPreviewOn ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5 text-[#57534C]" />
                    <span className="hidden sm:inline">Pause Cam</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5 text-[#D9381E]" />
                    <span>Live Preview</span>
                  </>
                )}
              </button>
            </HoverTip>
          </div>
        </section>

        {/* MOBILE: Clean Tabbed Card Selector + Persistent Start Shooting CTA (< lg) */}
        <section className="flex flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:hidden">
          <div className="grid grid-cols-4 border-b border-[#D6D0C4]">
            {(
              [
                { id: 'seasonal', label: 'Themes' },
                { id: 'studio', label: 'Classic' },
                { id: 'layout', label: 'Layout' },
                { id: 'film', label: 'Film' },
              ] as const
            ).map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileTab(tab.id)}
                  className={`min-h-[42px] text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-b-2 border-[#181715] text-[#181715]'
                      : 'text-[#57534C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-[148px] overflow-y-auto px-4 py-3 koma-scroll">
            {mobileTab === 'seasonal' && renderSeasonalButtons()}
            {mobileTab === 'studio' && renderStudioButtons()}
            {mobileTab === 'layout' && renderLayoutButtons()}
            {mobileTab === 'film' && renderFilterButtons()}
          </div>

          <div className="border-t border-[#D6D0C4] bg-[#EAE5DA] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onStartShooting}
              className="tactile-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <span>Start Taking Photos</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* DESKTOP: Spacious, Readable Photocard Selection Desk (lg+) */}
        <aside className="hidden w-[50%] flex-col border-l border-[#D6D0C4] bg-[#F4F1EA] lg:flex lg:min-h-0">
          <div className="flex-1 space-y-6 overflow-y-auto px-8 py-6 koma-scroll">
            <div>
              <h1 className="font-editorial text-4xl leading-none text-[#181715]">
                Choose Your <span className="italic">Photocard</span>
              </h1>
              <p className="mt-2 text-sm text-[#57534C]">
                Preview your card live with your camera, then step up to the
                shutter when it feels right.
              </p>
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Themes &amp; Seasonal Editions
              </h2>
              {renderSeasonalButtons()}
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Studio Classics
              </h2>
              {renderStudioButtons()}
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Card Format
              </h2>
              {renderLayoutButtons()}
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Film Stock
              </h2>
              {renderFilterButtons()}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#D6D0C4] bg-[#EAE5DA] px-8 py-4">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[#181715]">
                {finish.label} · {layout.shortLabel}
              </div>
              <div className="truncate text-xs text-[#57534C]">
                {filterPreset.label} film stock selected
              </div>
            </div>
            <button
              type="button"
              onClick={onStartShooting}
              className="tactile-btn inline-flex min-h-[48px] flex-shrink-0 items-center gap-2.5 rounded-full border border-[#181715] bg-[#181715] px-7 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <span>Start Taking Photos</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
