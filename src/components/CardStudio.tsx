import {
  Camera,
  CameraOff,
  FlipHorizontal2,
  SwitchCamera,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import type { StudioHintsController } from '../hooks/useStudioHints';
import { FILM_FILTERS } from '../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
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
import { SlidingTabUnderline } from './SlidingIndicator';
import { StudioHintPill } from './StudioHintPill';
import { ThemePreviewThumb } from './ThemePreviewThumb';

interface CardStudioProps {
  layoutId: LayoutId;
  onLayoutChange: (layoutId: LayoutId) => void;
  finishId: PaperFinishId;
  onFinishChange: (finishId: PaperFinishId) => void;
  filterId: FilterId;
  muted: boolean;
  hints?: StudioHintsController;
  onStartShooting: () => void;
}

type MobileTab = 'seasonal' | 'studio' | 'layout';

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
  muted,
  hints,
  onStartShooting,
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
  const mobileTabBarRef = useRef<HTMLDivElement | null>(null);
  const mobileTabRect = useSlidingIndicator(mobileTabBarRef, mobileTab);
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
    hints?.markSeen('card-cam-preview');
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setIsMirrored(next === 'user');
  };

  const handlePickFinish = (id: PaperFinishId) => {
    playToggleClick(muted, true);
    hints?.markSeen('card-select');
    onFinishChange(id);
  };

  const handlePickLayout = (id: LayoutId) => {
    playToggleClick(muted, true);
    hints?.markSeen('card-select');
    onLayoutChange(id);
  };

  const activeHint =
    hints?.getActiveHint('select-card', [
      'card-select',
      ...(camPreviewOn && cameraStatus === 'ready'
        ? (['card-cam-preview'] as const)
        : []),
    ]) ?? null;

  const [quartzDate] = useState(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `'${yy} ${mm} ${dd}`;
  });

  const renderSeasonalButtons = () => (
    <div className="grid grid-cols-2 gap-2.5">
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
              className={`group flex min-h-[64px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                  : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
              }`}
            >
              {preset.seasonalMotif && (
                <ThemePreviewThumb motif={preset.seasonalMotif} active={active} />
              )}
              <div className="min-w-0 flex-1 pr-0.5">
                <div className="line-clamp-1 text-[13px] font-medium text-[#181715]">
                  {preset.shortLabel}
                </div>
                <div className="mt-0.5 line-clamp-1 text-[11px] text-[#57534C]">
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
              className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-full border px-3.5 py-2 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                  : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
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
              className={`flex min-h-[50px] w-full items-center gap-2.5 rounded-full border px-4 py-2 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#181715]/12 bg-[#F4F1EA] text-[#181715] hover:border-[#181715]/50'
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

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* LIVE PHOTOCARD PREVIEW STAGE (Generous gallery showcase on desktop) */}
      <section className="relative flex min-h-[250px] flex-1 flex-col items-center bg-[#EAE5DA]/80 px-4 py-3 lg:p-8">
        {/* Dedicated First-Timer Tip Slot Above Stage (ResizeObserver fits photocard cleanly beneath) */}
        {activeHint && hints && (
          <div className="mb-2 flex w-full flex-shrink-0 justify-center lg:mb-4">
            <StudioHintPill
              hint={activeHint}
              isTouchDevice={hints.isTouchDevice}
              tone="paper"
              variant="card"
              showHideAll={hints.hasSeenAny}
              muted={muted}
              onDismiss={hints.dismiss}
              onDismissAll={hints.dismissAll}
            />
          </div>
        )}
        <div
          ref={stageRef}
          className="flex min-h-0 w-full flex-1 items-center justify-center"
        >
          {/* Mathematically Fitted Interactive Photocard Preview */}
          <div
            className="strip-paper-lift relative overflow-hidden rounded-[2px] transition-[width,height,background-color,color] duration-300 ease-out"
            style={{
              width: `${fittedCard.width}px`,
              height: `${fittedCard.height}px`,
              backgroundColor: finish.paperHex,
              color: finish.inkHex,
              containerType: 'inline-size',
            }}
          >
            {/* Foreground 3D photo-overlapping seasonal artwork & canonical outline */}
            {finish.seasonalMotif && (
              <div
                key={finish.seasonalMotif}
                className="animate-soft-fade pointer-events-none absolute inset-0 z-20"
              >
                <SeasonalDepthOverlay
                  motif={finish.seasonalMotif}
                  canvasWidth={geom.canvasWidth}
                  canvasHeight={geom.canvasHeight}
                  baseMargin={Math.min(layout.slots[0].x, layout.slots[0].y)}
                />
              </div>
            )}

              {/* Olive Contact Sheet sprocket strip (canonical SVG, scale-invariant) */}
              {finish.hasSprockets && (
                <svg
                  viewBox={`0 0 ${geom.canvasWidth} ${geom.canvasHeight}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {Array.from(
                    {
                      length: Math.max(
                        1,
                        Math.floor((geom.canvasHeight - 54) / 54),
                      ),
                    },
                    (_, i) => {
                      const y = 24 + i * 54;
                      const rightX = geom.canvasWidth - 13 - 14;
                      return (
                        <g key={i} fill="#121410">
                          <rect x="13" y={y} width="14" height="22" rx="3" />
                          <rect
                            x={rightX}
                            y={y}
                            width="14"
                            height="22"
                            rx="3"
                          />
                        </g>
                      );
                    },
                  )}
                </svg>
              )}

              {/* Dedicated Vintage Cinema Ticket Stub Header Preview */}
              {finish.seasonalMotif === 'cinema' && geom.headerOffset > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-[10%] top-[2.2%] z-30 flex flex-col items-center justify-center text-center"
                  style={{
                    height: `${(geom.headerOffset / geom.canvasHeight) * 100}%`,
                    color: finish.inkHex,
                  }}
                >
                  <span
                    className="font-editorial italic leading-none"
                    style={{ fontSize: 'clamp(11px, 8.8cqw, 28px)' }}
                  >
                    Theater Show
                  </span>
                  <div
                    className="mt-[3%] grid w-full grid-cols-4 border font-mono"
                    style={{
                      borderColor: finish.inkHex,
                      fontSize: 'clamp(6px, 3.2cqw, 11px)',
                    }}
                  >
                    <div
                      className="border-r py-[2%] font-semibold"
                      style={{ borderColor: finish.inkHex }}
                    >
                      B2
                    </div>
                    <div
                      className="border-r py-[2%] font-semibold"
                      style={{ borderColor: finish.inkHex }}
                    >
                      0{layout.slotCount}
                    </div>
                    <div className="col-span-2 py-[2%] italic">Koma Cinema</div>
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
                      boxShadow: finish.isDark
                        ? 'inset 0 2px 6px rgba(0,0,0,0.45)'
                        : 'inset 0 2px 5px rgba(24,18,12,0.16)',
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
                          className="font-editorial opacity-45 tabular-nums"
                          style={{
                            color: finish.inkHex,
                            fontSize: 'clamp(11px, 9cqw, 28px)',
                          }}
                        >
                          0{idx + 1}
                        </span>
                      </div>
                    )}

                    {/* Preview quartz date stamp on last slot */}
                    {idx === layout.slots.length - 1 && (
                      <span
                        className="pointer-events-none absolute right-[4%] bottom-[4%] font-mono font-semibold tracking-wider tabular-nums"
                        style={{
                          color: finish.quartzDateHex,
                          fontSize: 'clamp(6px, 3.2cqw, 11px)',
                          textShadow: '0 1px 2px rgba(20,10,4,0.65)',
                        }}
                      >
                        {quartzDate}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Card Footer Preview (Matches Print Canvas Footer 1-to-1) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-[3%] z-30 flex flex-col items-center justify-center px-[6%] pt-[1%] text-center"
                style={{
                  top: `${(geom.footerY / geom.canvasHeight) * 100}%`,
                }}
              >
                <span
                  className="font-editorial italic leading-none"
                  style={{ fontSize: 'clamp(9px, 7cqw, 22px)' }}
                >
                  {finish.seasonalMotif === 'cinema'
                    ? 'koma studio.'
                    : 'Koma Booth'}
                </span>
                {finish.editionStamp && finish.seasonalMotif !== 'cinema' && (
                  <span
                    className="mt-[2%] truncate font-mono uppercase tracking-[0.14em]"
                    style={{
                      color: finish.mutedInkHex,
                      fontSize: 'clamp(5.5px, 2.9cqw, 10px)',
                    }}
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
                      hints?.markSeen('card-cam-preview');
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
                  hints?.markSeen('card-cam-preview');
                  setCamPreviewOn((v) => !v);
                }}
                aria-label={camPreviewOn ? 'Hide live camera preview' : 'Show live camera preview'}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-3.5 text-xs font-medium text-[#181715] transition-[transform,colors] duration-150 hover:border-[#181715] active:scale-[0.97] cursor-pointer"
              >
                {camPreviewOn ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5 text-[#57534C]" strokeWidth={1.75} />
                    <span className="hidden sm:inline">Pause cam</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5 text-[#D9381E]" strokeWidth={1.75} />
                    <span>Live preview</span>
                  </>
                )}
              </button>
            </HoverTip>
          </div>
        </section>

        {/* MOBILE: Clean 3-Tab Card Selector with Sliding Underline + Persistent CTA (< lg) */}
        <section className="flex flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:hidden">
          <div
            ref={mobileTabBarRef}
            className="relative grid grid-cols-3 border-b border-[#D6D0C4]"
          >
            <SlidingTabUnderline rect={mobileTabRect} />
            {(
              [
                { id: 'seasonal', label: 'Themes' },
                { id: 'studio', label: 'Classic' },
                { id: 'layout', label: 'Layout' },
              ] as const
            ).map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-pill-key={tab.id}
                  onClick={() => {
                    playToggleClick(muted);
                    setMobileTab(tab.id);
                  }}
                  className={`min-h-[42px] text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    active ? 'text-[#181715]' : 'text-[#57534C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-[148px] overflow-y-auto px-4 py-3 koma-scroll">
            <div key={mobileTab} className="animate-panel-swap">
              {mobileTab === 'seasonal' && renderSeasonalButtons()}
              {mobileTab === 'studio' && renderStudioButtons()}
              {mobileTab === 'layout' && renderLayoutButtons()}
            </div>
          </div>

          <div className="border-t border-[#D6D0C4] bg-[#EAE5DA] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onStartShooting}
              className="group tactile-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <Camera className="h-4 w-4" strokeWidth={1.75} />
              <span>Start taking photos</span>
            </button>
          </div>
        </section>

        {/* DESKTOP: Ergonomic Photocard Selection Desk matching Print Desk proportions (lg+) */}
        <aside className="hidden w-[460px] flex-shrink-0 flex-col border-l border-[#181715]/12 bg-[#F4F1EA] lg:flex lg:min-h-0 xl:w-[500px]">
          <div
            className="flex-1 space-y-5 overflow-y-auto px-6 pt-6 pb-7 koma-scroll"
            style={{
              maskImage:
                'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
            }}
          >
            <div>
              <h1 className="font-editorial text-4xl leading-none text-[#181715]">
                Choose your photocard
              </h1>
              <p className="mt-2 text-sm text-[#57534C]">
                Preview your card live with your camera, then step up to the
                shutter when it feels right.
              </p>
            </div>

            <div className="border-t border-[#181715]/10 pt-4">
              <h2 className="mb-2.5 text-[13px] font-medium text-[#181715]">
                Themes &amp; seasonal editions
              </h2>
              {renderSeasonalButtons()}
            </div>

            <div className="border-t border-[#181715]/10 pt-4">
              <h2 className="mb-2.5 text-[13px] font-medium text-[#181715]">
                Studio classics
              </h2>
              {renderStudioButtons()}
            </div>

            <div className="border-t border-[#181715]/10 pt-4">
              <h2 className="mb-2.5 text-[13px] font-medium text-[#181715]">
                Card format
              </h2>
              {renderLayoutButtons()}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#181715]/12 bg-[#EAE5DA] px-6 py-4">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[#181715]">
                {finish.label} — {layout.shortLabel}
              </div>
              <div className="truncate text-xs text-[#57534C]">
                {layout.slotCount} {layout.slotCount === 1 ? 'shot' : 'shots'},{' '}
                {layout.aspectLabel} framing
              </div>
            </div>
            <button
              type="button"
              onClick={onStartShooting}
              className="group tactile-btn inline-flex min-h-[48px] flex-shrink-0 items-center gap-2.5 rounded-full border border-[#181715] bg-[#181715] px-7 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <Camera className="h-4 w-4" strokeWidth={1.75} />
              <span>Start taking photos</span>
            </button>
          </div>
        </aside>
    </div>
  );
}
