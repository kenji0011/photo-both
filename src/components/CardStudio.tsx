import {
  Camera,
  CameraOff,
  FlipHorizontal2,
  SwitchCamera,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { useIsDesktop } from '../hooks/useMediaQuery';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import type { StudioHintsController } from '../hooks/useStudioHints';
import { FILM_FILTERS } from '../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../lib/finishes';
import { LAYOUTS, LAYOUT_ORDER, getEffectiveLayout } from '../lib/layouts';
import type {
  FacingMode,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../types/booth';
import { HoverTip } from './HoverTip';
import { SeasonalDepthOverlay } from './SeasonalDepthOverlay';
import { SlidingPill, SlidingTabUnderline } from './SlidingIndicator';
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

type DeskTab = 'seasonal' | 'studio' | 'layout';

const ALL_FINISH_ORDER: PaperFinishId[] = [
  ...SEASONAL_FINISH_ORDER,
  ...STUDIO_FINISH_ORDER,
];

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

function DesktopDeskPillTabs({
  activeTab,
  onSelect,
}: {
  activeTab: DeskTab;
  onSelect: (tab: DeskTab) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, activeTab);

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label="Photocard customization categories"
      className="relative grid grid-cols-3 rounded-full border border-[#181715]/12 bg-[#EAE5DA] p-1"
    >
      <SlidingPill rect={pillRect} className="bg-[#181715]" />
      {(
        [
          { id: 'seasonal', label: 'Collector' },
          { id: 'studio', label: 'Classics' },
          { id: 'layout', label: 'Format' },
        ] as const
      ).map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            data-pill-key={tab.id}
            aria-selected={active}
            onClick={() => onSelect(tab.id)}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center rounded-full px-3 text-xs leading-none font-medium transition-colors duration-200 cursor-pointer ${
              active
                ? 'text-[#F4F1EA]'
                : 'text-[#57534C] hover:text-[#181715]'
            }`}
          >
            <span className="trim-cap">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Step 1: Interactive Photocard Gallery & Zero-Scroll Tabbed Studio Desk.
 * Pairs a warm stone contact-sheet preview stage (with live webcam in frame 01
 * and quick ←/→ card stepping) with a zero-scroll SlidingPill desk
 * (`Collector | Classics | Format`) using crisp rectangular cardstock chips.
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
  const isDesktop = useIsDesktop();
  const layout = LAYOUTS[layoutId];
  const geom = getEffectiveLayout(layoutId, finishId);
  const finish = PAPER_FINISHES[finishId];
  const filterPreset = FILM_FILTERS[filterId];

  const [camPreviewOn, setCamPreviewOn] = useState(true);
  const [facingMode, setFacingMode] = useState<FacingMode>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [activeTab, setActiveTab] = useState<DeskTab>(() =>
    finish.category === 'seasonal' ? 'seasonal' : 'studio',
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardSettleRef = useRef<HTMLDivElement | null>(null);
  const mobileTabBarRef = useRef<HTMLDivElement | null>(null);
  const mobileTabRect = useSlidingIndicator(mobileTabBarRef, activeTab);
  const stageSize = useMeasuredSize(stageRef, { width: 320, height: 320 });

  const fittedCard = computeFittedSize(
    stageSize.width,
    stageSize.height,
    geom.canvasWidth,
    geom.canvasHeight,
    isDesktop ? 24 : 14,
  );

  const {
    videoRef,
    status: cameraStatus,
    retry: retryCamera,
  } = useCamera({
    active: camPreviewOn,
    facingMode,
  });

  const triggerCardSettle = useCallback(() => {
    const el = cardSettleRef.current;
    if (!el) return;
    el.classList.remove('animate-duo-paper-settle');
    void el.offsetWidth;
    el.classList.add('animate-duo-paper-settle');
  }, []);

  const handleToggleFacing = () => {
    hints?.markSeen('card-cam-preview');
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setIsMirrored(next === 'user');
  };

  const handlePickFinish = useCallback(
    (id: PaperFinishId) => {
      if (id === finishId) return;
      hints?.markSeen('card-select');
      onFinishChange(id);
      triggerCardSettle();
    },
    [finishId, hints, onFinishChange, triggerCardSettle],
  );

  const handlePickLayout = useCallback(
    (id: LayoutId) => {
      if (id === layoutId) return;
      hints?.markSeen('card-select');
      onLayoutChange(id);
      triggerCardSettle();
    },
    [hints, layoutId, onLayoutChange, triggerCardSettle],
  );

  const stepFinish = useCallback(
    (delta: number) => {
      const idx = ALL_FINISH_ORDER.indexOf(finishId);
      const safeIdx = idx >= 0 ? idx : 0;
      const nextId =
        ALL_FINISH_ORDER[
          (safeIdx + delta + ALL_FINISH_ORDER.length) % ALL_FINISH_ORDER.length
        ];
      handlePickFinish(nextId);
      const nextCat = PAPER_FINISHES[nextId].category;
      if (activeTab !== 'layout') {
        setActiveTab(nextCat === 'seasonal' ? 'seasonal' : 'studio');
      }
    },
    [activeTab, finishId, handlePickFinish],
  );

  // Subtle keyboard left/right card stepping while on Step 1
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepFinish(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepFinish(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepFinish]);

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

  const activeFinishIndex = useMemo(
    () => Math.max(0, ALL_FINISH_ORDER.indexOf(finishId)),
    [finishId],
  );

  const renderCollectorGrid = () => (
    <div className="grid grid-cols-2 gap-2.5">
      {SEASONAL_FINISH_ORDER.map((id) => {
        const preset = PAPER_FINISHES[id];
        const active = finishId === id;
        return (
          <HoverTip
            key={id}
            text={preset.tagline.replace(/\s*·\s*/g, ', ')}
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => handlePickFinish(id)}
              aria-pressed={active}
              className={`group flex min-h-[64px] w-full items-center gap-3 rounded-[14px] border px-3 py-2 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.975] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] shadow-[inset_0_0_0_1px_#181715]'
                  : 'border-[#181715]/12 bg-[#FAF9F6] hover:border-[#181715]/45 hover:bg-white'
              }`}
            >
              {preset.seasonalMotif && (
                <ThemePreviewThumb motif={preset.seasonalMotif} active={active} />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-[#181715]">
                  {preset.shortLabel}
                </div>
                <div className="mt-0.5 truncate font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#57534C]">
                  {preset.isDark ? 'Darkroom stock' : 'Collector stock'}
                </div>
              </div>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const renderClassicsGrid = () => (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {STUDIO_FINISH_ORDER.map((id) => {
        const preset = PAPER_FINISHES[id];
        const active = finishId === id;
        return (
          <HoverTip
            key={id}
            text={preset.tagline}
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => handlePickFinish(id)}
              aria-pressed={active}
              className={`group flex min-h-[56px] w-full flex-col items-start justify-center gap-2 rounded-[14px] border px-3 py-2.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.975] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#EAE5DA] shadow-[inset_0_0_0_1px_#181715]'
                  : 'border-[#181715]/12 bg-[#FAF9F6] hover:border-[#181715]/45 hover:bg-white'
              }`}
            >
              {/* Rectangular archival cardstock chip (zero circular dot motifs) */}
              <span
                className="flex h-5 w-8 items-center justify-between rounded-[3px] border border-[#181715]/22 px-0.5 transition-transform duration-200 group-hover:scale-[1.06]"
                style={{ backgroundColor: preset.paperHex }}
              >
                {preset.hasSprockets && (
                  <>
                    <span className="h-2.5 w-[3px] rounded-[0.5px] bg-[#121410]" />
                    <span className="h-2.5 w-[3px] rounded-[0.5px] bg-[#121410]" />
                  </>
                )}
              </span>
              <span className="w-full truncate text-xs font-medium text-[#181715]">
                {preset.shortLabel}
              </span>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const renderFormatGrid = () => (
    <div className="grid grid-cols-2 gap-2.5">
      {LAYOUT_ORDER.map((id) => {
        const def = LAYOUTS[id];
        const active = layoutId === id;
        return (
          <HoverTip key={id} text={def.description} className="flex w-full">
            <button
              type="button"
              onClick={() => handlePickLayout(id)}
              aria-pressed={active}
              className={`flex min-h-[68px] w-full items-center gap-3.5 rounded-[14px] border px-4 py-3 text-left transition-[transform,border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.975] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#181715]/12 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]/45 hover:bg-white'
              }`}
            >
              <LayoutMiniIcon layoutId={id} />
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium">
                  {def.shortLabel}
                </div>
                <div
                  className={`mt-0.5 font-mono text-[10px] tracking-[0.06em] ${
                    active ? 'text-[#F4F1EA]/72' : 'text-[#57534C]'
                  }`}
                >
                  {def.slotCount} {def.slotCount === 1 ? 'shot' : 'shots'},{' '}
                  {def.aspectLabel}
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
      {/* LIVE PHOTOCARD GALLERY STAGE (Warm Matte Stone + Architectural Grid + Spotlight) */}
      <section className="relative flex min-h-[250px] flex-1 flex-col items-center overflow-hidden bg-[#EAE5DA] px-4 py-3 lg:px-10 lg:py-8">
        <div
          aria-hidden="true"
          className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-70"
          style={{
            maskImage:
              'radial-gradient(ellipse 76% 74% at 50% 50%, black 18%, transparent 86%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 76% 74% at 50% 50%, black 18%, transparent 86%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(250, 248, 242, 0.78) 0%, rgba(250, 248, 242, 0) 70%)',
          }}
        />

        {/* Dedicated First-Timer Tip Slot Above Stage */}
        {activeHint && hints && (
          <div className="relative z-20 mb-2 flex w-full flex-shrink-0 justify-center lg:mb-3">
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
          className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center"
        >
          {/* Non-remounting settle wrapper (no permanent will-change layer so card stays tack-sharp) */}
          <div
            ref={cardSettleRef}
            onAnimationEnd={() =>
              cardSettleRef.current?.classList.remove('animate-duo-paper-settle')
            }
          >
            <div
              className="strip-paper-lift relative overflow-hidden rounded-[2px] transition-[width,height,background-color,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${fittedCard.width & ~1}px`,
                height: `${fittedCard.height & ~1}px`,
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

              {/* Olive Contact Sheet sprocket strip */}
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

              {/* Vintage Cinema Ticket Stub Header Preview */}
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

              {/* Card Footer Preview */}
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
        </div>

        {/* Quiet Camera Preview Controls tucked in bottom-right of stage */}
        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5 sm:right-5 sm:bottom-4">
          {camPreviewOn && cameraStatus === 'ready' && (
            <>
              <HoverTip
                text={isMirrored ? 'Mirror preview is on' : 'Mirror preview is off'}
              >
                <button
                  type="button"
                  onClick={() => {
                    hints?.markSeen('card-cam-preview');
                    setIsMirrored((m) => !m);
                  }}
                  aria-label="Mirror camera preview"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    isMirrored
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/14 bg-[#F4F1EA] text-[#181715] hover:border-[#181715]/45'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </HoverTip>
              <HoverTip text="Switch between front and rear camera">
                <button
                  type="button"
                  onClick={handleToggleFacing}
                  aria-label="Flip front or rear camera"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA] text-[#181715] hover:border-[#181715]/45 cursor-pointer"
                >
                  <SwitchCamera className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </HoverTip>
            </>
          )}

          <HoverTip
            text={
              camPreviewOn
                ? 'Pause camera preview inside your photocard'
                : 'Turn on camera preview inside your photocard'
            }
          >
            <button
              type="button"
              onClick={() => {
                hints?.markSeen('card-cam-preview');
                setCamPreviewOn((v) => !v);
              }}
              aria-label={
                camPreviewOn ? 'Hide camera preview' : 'Show camera preview'
              }
              className="tactile-btn inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-3.5 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
            >
              {camPreviewOn ? (
                <>
                  <CameraOff
                    className="h-3.5 w-3.5 text-[#57534C]"
                    strokeWidth={1.75}
                  />
                  <span className="hidden sm:inline">Pause cam</span>
                </>
              ) : (
                <>
                  <Camera
                    className="h-3.5 w-3.5 text-[#D9381E]"
                    strokeWidth={1.75}
                  />
                  <span>Camera preview</span>
                </>
              )}
            </button>
          </HoverTip>
        </div>
      </section>

      {/* Mount ONLY the active viewport's selector desk */}
      {!isDesktop ? (
        <section className="flex flex-shrink-0 flex-col border-t border-[#181715]/12 bg-[#F4F1EA]">
          <div
            ref={mobileTabBarRef}
            className="relative grid grid-cols-3 border-b border-[#181715]/10"
          >
            <SlidingTabUnderline rect={mobileTabRect} />
            {(
              [
                { id: 'seasonal', label: 'Collector' },
                { id: 'studio', label: 'Classics' },
                { id: 'layout', label: 'Format' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-pill-key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[42px] text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    active ? 'text-[#181715]' : 'text-[#57534C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-[164px] overflow-y-auto px-4 py-3 koma-scroll">
            <div key={activeTab} className="animate-panel-swap">
              {activeTab === 'seasonal' && renderCollectorGrid()}
              {activeTab === 'studio' && renderClassicsGrid()}
              {activeTab === 'layout' && renderFormatGrid()}
            </div>
          </div>

          <div className="border-t border-[#181715]/12 bg-[#EAE5DA] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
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
      ) : (
        <aside className="flex w-[460px] flex-shrink-0 flex-col border-l border-[#181715]/12 bg-[#F4F1EA] lg:min-h-0 xl:w-[500px]">
          {/* Standalone Header + Counter + Zero-Scroll SlidingPill Category Tabs */}
          <div className="flex flex-shrink-0 flex-col gap-4 border-b border-[#181715]/10 px-6 pt-6 pb-4">
            <div className="flex items-baseline justify-between gap-3">
              <h1 className="font-editorial text-[34px] leading-none tracking-[-0.02em] text-[#181715]">
                Choose your photocard
              </h1>
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#57534C] tabular-nums">
                {String(activeFinishIndex + 1).padStart(2, '0')} /{' '}
                {String(ALL_FINISH_ORDER.length).padStart(2, '0')}
              </span>
            </div>

            <DesktopDeskPillTabs
              activeTab={activeTab}
              onSelect={setActiveTab}
            />
          </div>

          {/* Spacious Zero-Clip Tab Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 koma-scroll">
            <div key={activeTab} className="animate-panel-swap">
              {activeTab === 'seasonal' && renderCollectorGrid()}
              {activeTab === 'studio' && renderClassicsGrid()}
              {activeTab === 'layout' && renderFormatGrid()}
            </div>
          </div>

          {/* Anchored Selection Summary & Primary Launch CTA */}
          <div className="flex items-center justify-between gap-4 border-t border-[#181715]/12 bg-[#EAE5DA] px-6 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {/* Crisp rectangular paper chip preview (zero circular dots) */}
              <span
                aria-hidden="true"
                className="flex h-9 w-6.5 flex-shrink-0 items-center justify-between rounded-[3px] border border-[#181715]/22 px-0.5 shadow-[0_2px_6px_-2px_rgba(24,23,21,0.18)] transition-colors duration-300"
                style={{ backgroundColor: finish.paperHex }}
              >
                {finish.hasSprockets && (
                  <>
                    <span className="h-3 w-[2px] rounded-[0.5px] bg-[#121410]" />
                    <span className="h-3 w-[2px] rounded-[0.5px] bg-[#121410]" />
                  </>
                )}
              </span>

              <div className="min-w-0">
                <div className="truncate font-editorial text-[20px] leading-none text-[#181715]">
                  {finish.label}
                </div>
                <div className="flex items-baseline gap-2 text-xs leading-none text-[#57534C]">
                  <span className="trim-cap inline-block flex-shrink-0 rounded-full border border-[#181715]/12 bg-[#F4F1EA] px-2 py-[4px] text-xs leading-none font-medium text-[#181715]">
                    {layout.shortLabel}
                  </span>
                  <span className="whitespace-nowrap leading-none tabular-nums">
                    {layout.slotCount} {layout.slotCount === 1 ? 'shot' : 'shots'},{' '}
                    {layout.aspectLabel}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartShooting}
              className="group tactile-btn inline-flex min-h-[48px] flex-shrink-0 items-center justify-center gap-2.5 rounded-full border border-[#181715] bg-[#181715] px-7 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <Camera className="h-4 w-4" strokeWidth={1.75} />
              <span>Start taking photos</span>
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
