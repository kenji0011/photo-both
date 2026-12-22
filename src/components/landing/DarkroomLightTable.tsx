import { ArrowLeft, ArrowRight, ArrowUpRight, Camera } from 'lucide-react';
import {
  Suspense,
  lazy,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { FILM_FILTERS, FILTER_ORDER } from '../../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
  type PaperFinishPreset,
} from '../../lib/finishes';
import {
  computeScatterSlots,
  createInitialScatterAssignment,
  swapExpandedCardAssignment,
} from '../../lib/lightTableScatter';
import type { FilterId, PaperFinishId } from '../../types/booth';
import { SlidingPill } from '../SlidingIndicator';
import { SubtleNumber } from '../SubtleNumber';

const LazySeasonalDepthOverlay = lazy(() =>
  import('../SeasonalDepthOverlay').then((m) => ({
    default: m.SeasonalDepthOverlay,
  })),
);

interface DarkroomLightTableProps {
  onEnter: (preset?: { finish?: PaperFinishId; filter?: FilterId }) => void;
}

type CategoryNavId = 'featured' | 'collector' | 'studio' | 'films';
type FilmPoseFilter = 'varied' | 0 | 1 | 2 | 3;

const CATEGORY_NAV_ITEMS: { id: CategoryNavId; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'collector', label: 'Collector' },
  { id: 'studio', label: 'Classics' },
  { id: 'films', label: 'Film stocks' },
];

const FEATURED_FINISHES: PaperFinishId[] = [
  'edition-cinema',
  'edition-midnight',
  'edition-cafe',
  'season-spring',
  'edition-valentine',
  'edition-y2k',
  'olive-contact',
  'seoul-white',
];

const FILM_SAMPLE_PHOTOS = [
  '/sample/pose-1.jpg',
  '/sample/pose-2.jpg',
  '/sample/pose-3.jpg',
  '/sample/pose-4.jpg',
];

const FILM_POSE_TABS: { id: FilmPoseFilter; label: string }[] = [
  { id: 'varied', label: 'All poses' },
  { id: 0, label: 'Pose 01' },
  { id: 1, label: 'Pose 02' },
  { id: 2, label: 'Pose 03' },
  { id: 3, label: 'Pose 04' },
];

function getFinishesForCategory(cat: Exclude<CategoryNavId, 'films'>): PaperFinishId[] {
  if (cat === 'featured') return FEATURED_FINISHES;
  if (cat === 'collector') return SEASONAL_FINISH_ORDER;
  return STUDIO_FINISH_ORDER;
}

/**
 * Full-resolution exact strip-3 (600×1432) photocard rendered natively at hero
 * inspection scale so the centered strip stays tack-sharp (scale 1.0) while
 * peripheral strips scale cleanly down around the darkroom table.
 */
const PhotocardStripArtwork = memo(function PhotocardStripArtwork({
  finish,
}: {
  finish: PaperFinishPreset;
}) {
  return (
    <div
      className="relative flex aspect-[600/1432] w-[min(244px,max(152px,min(54vw,calc((100svh-252px)*0.419))))] flex-col rounded-[2px] px-[7.3%] pt-[2.8%] pb-[2.4%] shadow-[0_34px_70px_-14px_rgba(0,0,0,0.92),0_14px_28px_-8px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.12)]"
      style={{
        backgroundColor: finish.paperHex,
        color: finish.inkHex,
      }}
    >
      {/* 35mm contact sheet sprocket holes */}
      {finish.hasSprockets && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-2.5 left-[5px] right-[5px] flex justify-between"
        >
          <div className="flex flex-col justify-between py-1.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <span
                key={i}
                className="block h-[11px] w-[6px] rounded-[1px] bg-[#121410]"
              />
            ))}
          </div>
          <div className="flex flex-col justify-between py-1.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <span
                key={i}
                className="block h-[11px] w-[6px] rounded-[1px] bg-[#121410]"
              />
            ))}
          </div>
        </div>
      )}

      {/* Authentic foreground seasonal/collector SVG depth layer aligned to 600×1432 */}
      {finish.seasonalMotif && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[2px]">
          <Suspense fallback={null}>
            <LazySeasonalDepthOverlay
              motif={finish.seasonalMotif}
              canvasWidth={600}
              canvasHeight={1432}
              baseMargin={40}
            />
          </Suspense>
        </div>
      )}

      {/* Three proportional 4:3 photo frames */}
      <div className="relative z-10 flex flex-col gap-[6px]">
        {['/sample/pose-1.jpg', '/sample/pose-2.jpg', '/sample/pose-3.jpg'].map(
          (src, idx) => (
            <div
              key={src}
              className="aspect-[4/3] w-full overflow-hidden border bg-[#262421]"
              style={{ borderColor: finish.photoBorderHex }}
            >
              <img
                src={src}
                alt={`${finish.label} sample frame ${idx + 1}`}
                width={800}
                height={600}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          ),
        )}
      </div>

      {/* Exact proportional footer band */}
      <div className="relative z-10 mt-auto flex flex-1 flex-col items-center justify-center text-center">
        <span className="block truncate font-editorial text-lg italic leading-none sm:text-xl">
          {finish.seasonalMotif === 'cinema' ? 'koma studio.' : 'Koma Booth'}
        </span>
        <span
          className="mt-1 block max-w-full truncate font-mono text-[7.5px] uppercase tracking-[0.14em]"
          style={{ color: finish.mutedInkHex }}
        >
          {finish.editionStamp ?? finish.shortLabel}
        </span>
      </div>
    </div>
  );
});

interface ExitingCardSnapshot {
  id: PaperFinishId;
  xPx: number;
  yPx: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
}

/**
 * Full-viewport Darkroom Light-Table Showcase (`#161513`, `data-nav-theme="dark"`):
 * anchored by a floating pill category navbar at the top (`Featured`, `Collector`,
 * `Classics`, `Film stocks`), displaying an enlarged razor-sharp center photocard
 * framed by interactive scattered strips with smooth zero-remount tab choreography.
 */
export function DarkroomLightTable({ onEnter }: DarkroomLightTableProps) {
  const [category, setCategory] = useState<CategoryNavId>('featured');
  const [filmPose, setFilmPose] = useState<FilmPoseFilter>('varied');
  const [selectedId, setSelectedId] = useState<PaperFinishId>(
    FEATURED_FINISHES[0],
  );
  const [retiringId, setRetiringId] = useState<PaperFinishId | null>(null);
  const [slotAssignment, setSlotAssignment] = useState<Record<string, number>>(
    () => createInitialScatterAssignment(FEATURED_FINISHES, FEATURED_FINISHES[0]),
  );
  const [exitingCards, setExitingCards] = useState<ExitingCardSnapshot[]>([]);
  const [enteringDelays, setEnteringDelays] = useState<Record<string, number>>(
    {},
  );
  const [tabTransitionSeq, setTabTransitionSeq] = useState(0);

  const navTrackRef = useRef<HTMLDivElement | null>(null);
  const navPillRect = useSlidingIndicator(navTrackRef, category);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const retireTimerRef = useRef<number | null>(null);
  const tabCleanupTimerRef = useRef<number | null>(null);

  const [stageSize, setStageSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const isFilmMode = category === 'films';
  const visibleFinishes = useMemo<PaperFinishId[]>(
    () => (category === 'films' ? FEATURED_FINISHES : getFinishesForCategory(category)),
    [category],
  );

  // Measure live stage dimensions so scattered perimeter strips always stay inside bounds
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof window === 'undefined') return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.w - rect.width) < 4 && Math.abs(prev.h - rect.height) < 4
            ? prev
            : { w: rect.width, h: rect.height },
        );
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [isFilmMode]);

  useEffect(() => {
    return () => {
      if (retireTimerRef.current !== null) {
        window.clearTimeout(retireTimerRef.current);
      }
      if (tabCleanupTimerRef.current !== null) {
        window.clearTimeout(tabCleanupTimerRef.current);
      }
    };
  }, []);

  const scatterSlotList = useMemo(
    () =>
      computeScatterSlots(
        Math.max(1, visibleFinishes.length - 1),
        stageSize.w,
        stageSize.h,
      ),
    [stageSize.h, stageSize.w, visibleFinishes.length],
  );

  const handleSelectCategory = (nextCat: CategoryNavId) => {
    if (nextCat === category) return;

    if (retireTimerRef.current !== null) {
      window.clearTimeout(retireTimerRef.current);
      retireTimerRef.current = null;
    }
    if (tabCleanupTimerRef.current !== null) {
      window.clearTimeout(tabCleanupTimerRef.current);
      tabCleanupTimerRef.current = null;
    }
    setRetiringId(null);

    if (nextCat === 'films') {
      setExitingCards([]);
      setEnteringDelays({});
      setCategory('films');
      return;
    }

    const nextList = getFinishesForCategory(nextCat);
    const nextFirstId = nextList[0];

    if (category === 'films') {
      // Returning from Film stocks: softly bloom all cards in with a gentle ripple
      const delays: Record<string, number> = {};
      nextList.forEach((id, idx) => {
        delays[id] = id === nextFirstId ? 0 : Math.min(180, 30 + idx * 18);
      });
      setExitingCards([]);
      setEnteringDelays(delays);
      setTabTransitionSeq((s) => s + 1);
      setSelectedId(nextFirstId);
      setSlotAssignment(createInitialScatterAssignment(nextList, nextFirstId));
      setCategory(nextCat);
      tabCleanupTimerRef.current = window.setTimeout(() => {
        tabCleanupTimerRef.current = null;
        setEnteringDelays({});
      }, 650);
      return;
    }

    // Uniform calm crossfade across every category tab switch (zero cross-screen morphing):
    // previous tab's cards fade smoothly out in place while the next tab's cards fade in.
    const prevList = getFinishesForCategory(category);

    const leavingSnapshots: ExitingCardSnapshot[] = [];
    for (const id of prevList) {
      if (id === selectedId) {
        leavingSnapshots.push({
          id,
          xPx: 0,
          yPx: 0,
          rotateDeg: 0,
          scale: 1,
          opacity: 1,
        });
      } else {
        const assignedIdx = slotAssignment[id] ?? 0;
        const slot = scatterSlotList[assignedIdx % scatterSlotList.length] ?? {
          xPx: 0,
          yPx: 0,
          rotateDeg: 0,
          scale: 0.45,
          opacity: 0.65,
        };
        leavingSnapshots.push({
          id,
          xPx: slot.xPx,
          yPx: slot.yPx,
          rotateDeg: slot.rotateDeg,
          scale: slot.scale,
          opacity: slot.opacity,
        });
      }
    }

    const delays: Record<string, number> = {};
    nextList.forEach((id, idx) => {
      delays[id] = id === nextFirstId ? 10 : Math.min(140, 25 + idx * 14);
    });

    setExitingCards(leavingSnapshots);
    setEnteringDelays(delays);
    setTabTransitionSeq((s) => s + 1);
    setSelectedId(nextFirstId);
    setSlotAssignment(createInitialScatterAssignment(nextList, nextFirstId));
    setCategory(nextCat);

    tabCleanupTimerRef.current = window.setTimeout(() => {
      tabCleanupTimerRef.current = null;
      setExitingCards([]);
      setEnteringDelays({});
    }, 620);
  };

  const selectCard = useCallback(
    (nextId: PaperFinishId) => {
      if (nextId === selectedId) return;
      const prevId = selectedId;
      setRetiringId(prevId);
      setSlotAssignment((prev) =>
        swapExpandedCardAssignment(prev, prevId, nextId),
      );
      setSelectedId(nextId);
      if (retireTimerRef.current !== null) {
        window.clearTimeout(retireTimerRef.current);
      }
      retireTimerRef.current = window.setTimeout(() => {
        retireTimerRef.current = null;
        setRetiringId(null);
      }, 640);
    },
    [selectedId],
  );

  const stepCard = useCallback(
    (delta: number) => {
      if (visibleFinishes.length <= 1) return;
      const idx = visibleFinishes.indexOf(selectedId);
      const safeIdx = idx >= 0 ? idx : 0;
      const nextIdx =
        (safeIdx + delta + visibleFinishes.length) % visibleFinishes.length;
      selectCard(visibleFinishes[nextIdx]);
    },
    [selectCard, selectedId, visibleFinishes],
  );

  const activeFinish = PAPER_FINISHES[selectedId] ?? PAPER_FINISHES[visibleFinishes[0]];
  const activeIndex = Math.max(0, visibleFinishes.indexOf(activeFinish.id));

  return (
    <section
      id="light-table"
      data-nav-theme="dark"
      className="landing-snap-stage relative flex min-h-[100svh] scroll-mt-0 flex-col justify-between overflow-hidden border-t border-[#F4F1EA]/10 bg-[#161513] py-8 text-[#F4F1EA] sm:py-10"
    >
      {/* Subtle darkroom contact-sheet grid */}
      <div
        aria-hidden="true"
        className="contact-sheet-grid-dark pointer-events-none absolute inset-0"
        style={{
          maskImage:
            'radial-gradient(ellipse 88% 82% at 50% 50%, black 22%, transparent 90%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 88% 82% at 50% 50%, black 22%, transparent 90%)',
        }}
      />

      {/* Top Centered Pill-Shaped Category Navbar */}
      <div className="relative z-40 mx-auto flex w-full max-w-6xl justify-center px-4 sm:px-8">
        <nav aria-label="Light table categories">
          <div
            ref={navTrackRef}
            className="relative inline-flex items-center rounded-full border border-[#F4F1EA]/15 bg-[#1F1D1A]/90 p-1 shadow-[0_12px_32px_-14px_rgba(0,0,0,0.75)] backdrop-blur-md"
          >
            <SlidingPill rect={navPillRect} className="bg-[#F4F1EA]" />
            {CATEGORY_NAV_ITEMS.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-pill-key={item.id}
                  aria-pressed={active}
                  onClick={() => handleSelectCategory(item.id)}
                  className={`relative z-10 inline-flex min-h-[34px] items-center justify-center rounded-full px-3.5 text-xs leading-none font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer sm:min-h-[36px] sm:px-5 sm:text-[13px] ${
                    active
                      ? 'text-[#181715]'
                      : 'text-[#C4BEB4] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="trim-cap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* ===================== CARDSTOCK ENLARGED & SCATTERED STAGE ===================== */}
      {!isFilmMode ? (
        <>
          <div
            ref={stageRef}
            tabIndex={0}
            aria-label="Interactive darkroom photocard showcase"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                stepCard(1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepCard(-1);
              }
            }}
            className="relative my-auto flex min-h-[520px] w-full flex-1 items-center justify-center outline-none"
          >
            <div className="relative flex h-full w-full items-center justify-center">
              {/* Softly dissolving exiting cards from the previous category */}
              {exitingCards.map((snap) => {
                const finish = PAPER_FINISHES[snap.id];
                return (
                  <div
                    key={`exit-${tabTransitionSeq}-${snap.id}`}
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${snap.xPx}px, ${snap.yPx}px, 0) rotate(${snap.rotateDeg}deg) scale(${snap.scale})`,
                      opacity: snap.opacity,
                      zIndex: 5,
                    }}
                    className="pointer-events-none absolute flex items-center justify-center"
                  >
                    <div className="animate-table-card-out">
                      <PhotocardStripArtwork finish={finish} />
                    </div>
                  </div>
                );
              })}

              {/* Live cards: shared cards glide smoothly; newly entering cards bloom in with micro-stagger */}
              {visibleFinishes.map((id) => {
                const finish = PAPER_FINISHES[id];
                const isSelected = id === activeFinish.id;
                const isRetiring = id === retiringId;
                const assignedSlotIdx = slotAssignment[id] ?? 0;
                const scatter = scatterSlotList[
                  assignedSlotIdx % scatterSlotList.length
                ] ?? {
                  xPx: 0,
                  yPx: 0,
                  rotateDeg: 0,
                  scale: 0.45,
                  opacity: 0.65,
                };

                const tx = isSelected ? 0 : scatter.xPx;
                const ty = isSelected ? 0 : scatter.yPx;
                const rot = isSelected ? 0 : scatter.rotateDeg;
                const sc = isSelected ? 1 : scatter.scale;
                const op = isSelected ? 1 : scatter.opacity;

                const enterDelay = enteringDelays[id];
                const isEntering = enterDelay !== undefined;

                // 3-tier physical table layering: exiting (5) < resting (10) < retiring (20) < arriving hero (35)
                const layerZ = isSelected ? 35 : isRetiring ? 20 : 10;
                const moveTransition = isSelected
                  ? 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 440ms cubic-bezier(0.22, 1, 0.36, 1)';

                return (
                  <div
                    key={`${category}-${id}`}
                    style={{
                      transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
                      opacity: op,
                      zIndex: layerZ,
                      transition: moveTransition,
                    }}
                    className="absolute flex items-center justify-center"
                  >
                    <div
                      className={isEntering ? 'animate-table-card-in' : undefined}
                      style={
                        isEntering
                          ? { animationDelay: `${enterDelay}ms` }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        tabIndex={isSelected ? -1 : 0}
                        aria-current={isSelected ? 'true' : undefined}
                        aria-label={
                          isSelected
                            ? `${finish.label} selected photocard`
                            : `Inspect ${finish.label} photocard`
                        }
                        title={isSelected ? undefined : `Inspect ${finish.label}`}
                        onClick={() => {
                          if (!isSelected) {
                            selectCard(id);
                          }
                        }}
                        className={`group relative select-none transition-transform duration-350 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                          isSelected
                            ? 'cursor-default'
                            : 'hover:scale-[1.08] cursor-pointer'
                        }`}
                      >
                        <PhotocardStripArtwork finish={finish} />
                        <span
                          className={`pointer-events-none absolute inset-x-0 -bottom-9 text-center font-sans text-sm font-medium whitespace-nowrap text-[#F4F1EA] transition-opacity duration-200 ${
                            isSelected
                              ? 'opacity-0'
                              : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          {finish.label}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Centered Navigation & Direct Launch Bar */}
          <div className="relative z-40 mx-auto flex w-full max-w-xl flex-col items-center gap-3 px-5">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => stepCard(-1)}
                aria-label="Previous photocard"
                className="group relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#F4F1EA]/18 bg-[#1F1D1A]/85 text-[#F4F1EA] backdrop-blur-md transition-[transform,border-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#F4F1EA] hover:text-[#181715] active:scale-[0.94] cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 scale-0 rounded-full bg-[#F4F1EA] opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100"
                />
                <ArrowLeft
                  className="relative z-10 h-4 w-4 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.2]"
                  strokeWidth={1.75}
                />
              </button>

              <div className="min-w-[180px] text-center">
                <p
                  key={activeFinish.id}
                  className="animate-text-swap font-editorial text-2xl leading-none text-[#F4F1EA] sm:text-[28px]"
                >
                  {activeFinish.label}
                </p>
                <p className="mt-1 font-mono text-[10px] tracking-[0.16em] text-[#A8A298] tabular-nums">
                  <SubtleNumber value={activeIndex + 1} padStart={2} /> /{' '}
                  {String(visibleFinishes.length).padStart(2, '0')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => stepCard(1)}
                aria-label="Next photocard"
                className="group relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#F4F1EA]/18 bg-[#1F1D1A]/85 text-[#F4F1EA] backdrop-blur-md transition-[transform,border-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#F4F1EA] hover:text-[#181715] active:scale-[0.94] cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 scale-0 rounded-full bg-[#F4F1EA] opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100"
                />
                <ArrowRight
                  className="relative z-10 h-4 w-4 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.2]"
                  strokeWidth={1.75}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onEnter({ finish: activeFinish.id });
              }}
              className="tactile-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-6 text-xs font-medium text-[#181715] transition-colors hover:bg-[#EAE5DA] cursor-pointer sm:text-[13px]"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Shoot with this card</span>
            </button>
          </div>
        </>
      ) : (
        /* ===================== FILM STOCKS CONTACT SHEET ===================== */
        <div
          key="films-mode"
          className="animate-light-table-mode relative mx-auto my-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-4 sm:px-8"
        >
          {/* Pose comparison hairline bar */}
          <div className="flex items-center justify-between gap-4 border-b border-[#F4F1EA]/12">
            <div
              role="tablist"
              aria-label="Compare sample pose across film stocks"
              className="flex min-w-0 items-center gap-5 overflow-x-auto koma-no-scrollbar sm:gap-6"
            >
              {FILM_POSE_TABS.map((tab) => {
                const active = filmPose === tab.id;
                return (
                  <button
                    key={String(tab.id)}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFilmPose(tab.id);
                    }}
                    className={`relative flex-shrink-0 py-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer sm:text-[13px] ${
                      active
                        ? 'text-[#F4F1EA]'
                        : 'text-[#A8A298] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[#F4F1EA] transition-transform duration-200 ${
                        active ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <span className="hidden flex-shrink-0 font-mono text-[11px] tracking-[0.14em] text-[#8E8980] tabular-nums sm:inline">
              {FILTER_ORDER.length} STOCKS
            </span>
          </div>

          <div className="mt-7 grid auto-rows-fr grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-6">
            {FILTER_ORDER.map((filterId, idx) => {
              const preset = FILM_FILTERS[filterId];
              const samplePhoto =
                filmPose === 'varied'
                  ? FILM_SAMPLE_PHOTOS[idx % FILM_SAMPLE_PHOTOS.length]
                  : FILM_SAMPLE_PHOTOS[filmPose];
              return (
                <button
                  key={filterId}
                  type="button"
                  onClick={() => {
                    onEnter({ filter: filterId });
                  }}
                  style={{ animationDelay: `${Math.min(220, idx * 16)}ms` }}
                  className="animate-table-card-in group flex h-full flex-col overflow-hidden rounded-[12px] border border-[#F4F1EA]/10 bg-[#1D1C19] text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,background-color] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:border-[#F4F1EA]/28 hover:bg-[#22201D] active:scale-[0.985] cursor-pointer"
                >
                  <div className="relative aspect-[4/4.4] w-full overflow-hidden bg-[#12110F]">
                    <img
                      src={samplePhoto}
                      alt={`${preset.label} analog film preview`}
                      width={400}
                      height={440}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-400 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-[1.04]"
                      style={{ filter: preset.cssFilter }}
                    />
                    {preset.previewTint && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                        style={{ backgroundColor: preset.previewTint }}
                      />
                    )}
                    <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-[3px] bg-[#161513]/82 px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.12em] text-[#F4F1EA]/90 tabular-nums">
                      ISO {preset.code}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                    <div>
                      <span className="block font-mono text-xs font-medium tracking-[0.08em] text-[#F4F1EA]">
                        {preset.label}
                      </span>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A8A298]">
                        {preset.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-end border-t border-[#F4F1EA]/10 pt-2.5">
                      <span className="inline-flex items-center gap-1 text-xs leading-none font-medium text-[#C4BEB4] opacity-75 transition-[opacity,transform,color] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] md:translate-y-0.5 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:text-[#F4F1EA] md:group-hover:opacity-100">
                        <span className="trim-cap">Shoot film</span>
                        <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
