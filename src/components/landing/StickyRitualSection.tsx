import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { DEMO_STICKER_SVGS, type DemoStickerId } from '../../lib/demoStickers';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import {
  computeFrameDevelopOpacity,
  computePrinterActiveStep,
  computePrinterExtrudePct,
  computePrinterRunwayProgress,
  computePrinterStageProgress,
} from '../../lib/printerScroll';
import { PROGRAMMATIC_SCROLL_END_EVENT } from '../../lib/smoothScroll';
import type { FilterId, PaperFinishId } from '../../types/booth';
import { LivePhotoIcon } from '../LivePhotoIcon';
import { SlidingPill } from '../SlidingIndicator';

const LazySeasonalDepthOverlay = lazy(() =>
  import('../SeasonalDepthOverlay').then((m) => ({
    default: m.SeasonalDepthOverlay,
  })),
);

interface StickyRitualSectionProps {
  onEnter: (preset?: { finish?: PaperFinishId; filter?: FilterId }) => void;
}

type RitualStepIdx = 0 | 1 | 2;

const RITUAL_STEPS: {
  idx: RitualStepIdx;
  id: string;
  title: string;
  body: string;
}[] = [
  {
    idx: 0,
    id: 'card',
    title: 'Pick your photocard',
    body: 'Choose from studio classics, Cinema Ticket stubs, Midnight Film, and seasonal frames while previewing how your camera sits inside each layout before the first countdown starts.',
  },
  {
    idx: 1,
    id: 'shoot',
    title: 'Pose and capture',
    body: 'Switch across 15 analog film stocks, set a 3s, 5s, 10s, or Manual shutter pace, try live Face AR props, and buffer an automatic 1.5-second Live motion burst before every snap.',
  },
  {
    idx: 2,
    id: 'print',
    title: 'Customize and save locally',
    body: 'Watch your finished strip feed out of the dispenser, place vector stickers and quartz dates, then save full-resolution PNG strips, looping GIFs, or 9:16 Story clips directly on your device.',
  },
];

const STAGE_FINISHES: PaperFinishId[] = [
  'seoul-white',
  'edition-cinema',
  'edition-midnight',
  'season-spring',
  'olive-contact',
];

const STAGE_FILTERS: { id: FilterId; label: string }[] = [
  { id: 'raw', label: 'RAW' },
  { id: 'ilford-bw', label: 'B&W' },
  { id: 'kodak-gold', label: 'GOLD' },
  { id: 'cinestill-800t', label: '800T' },
];

const STRIP_FRAMES = [
  { code: '01A', src: '/sample/pose-1.jpg', alt: 'Frame 01 warm studio smile' },
  { code: '02A', src: '/sample/pose-2.jpg', alt: 'Frame 02 peace sign pose' },
  { code: '03A', src: '/sample/pose-3.jpg', alt: 'Frame 03 candid laugh' },
  { code: '04A', src: '/sample/pose-4.jpg', alt: 'Frame 04 celebratory pose' },
];

const DEMO_STICKERS: {
  id: DemoStickerId;
  label: string;
  left: string;
  top: string;
  rot: number;
}[] = [
  { id: 'sparkle-star', label: 'Sparkle', left: '16%', top: '12%', rot: -10 },
  { id: 'heart-sketch', label: 'Heart', left: '84%', top: '38%', rot: 12 },
  { id: 'santa-hat', label: 'Santa', left: '54%', top: '61%', rot: -6 },
];

function DemoStickerIcon({
  stickerId,
  className = 'h-7 w-7',
}: {
  stickerId: DemoStickerId;
  className?: string;
}) {
  return (
    <svg
      viewBox="-50 -50 100 100"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: DEMO_STICKER_SVGS[stickerId] }}
    />
  );
}

function CardstockSwatchPillBar({
  selectedId,
  onSelect,
}: {
  selectedId: PaperFinishId;
  onSelect: (id: PaperFinishId) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, selectedId);

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label="Preview cardstock finishes on emerging print"
      className="relative inline-flex min-h-[42px] items-center gap-0.5 rounded-full border border-[#181715]/14 bg-[#F4F1EA] p-1"
    >
      <SlidingPill
        rect={pillRect}
        className="bg-[#FAF9F6] ring-1 ring-[#181715]/80 shadow-[0_2px_6px_-2px_rgba(24,23,21,0.22)]"
      />
      {STAGE_FINISHES.map((id) => {
        const preset = PAPER_FINISHES[id];
        const selected = selectedId === id;
        return (
          <button
            key={id}
            type="button"
            data-pill-key={id}
            onClick={() => onSelect(id)}
            aria-label={`Preview ${preset.label}`}
            aria-pressed={selected}
            title={preset.label}
            className="group relative z-10 inline-flex h-[32px] w-[38px] items-center justify-center rounded-full active:scale-[0.92] cursor-pointer"
          >
            <span
              className={`block h-[17px] w-[25px] rounded-[3px] border border-[#181715]/22 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                selected
                  ? 'scale-[1.06]'
                  : 'scale-100 group-hover:scale-[1.12]'
              }`}
              style={{ backgroundColor: preset.paperHex }}
            />
          </button>
        );
      })}
    </div>
  );
}

function FilmFilterPillBar({
  selectedId,
  onSelect,
}: {
  selectedId: FilterId;
  onSelect: (id: FilterId) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, selectedId);

  return (
    <div
      ref={trackRef}
      className="relative inline-flex items-center rounded-full border border-[#181715]/14 bg-[#F4F1EA] p-0.5"
    >
      <SlidingPill rect={pillRect} className="bg-[#181715]" />
      {STAGE_FILTERS.map((f) => {
        const active = selectedId === f.id;
        return (
          <button
            key={f.id}
            type="button"
            data-pill-key={f.id}
            onClick={() => onSelect(f.id)}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center rounded-full px-3.5 font-mono text-[11px] font-medium transition-colors duration-200 cursor-pointer ${
              active
                ? 'text-[#F4F1EA]'
                : 'text-[#57534C] hover:text-[#181715]'
            }`}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}

const MOBILE_STEP_TABS: { idx: RitualStepIdx; label: string }[] = [
  { idx: 0, label: 'Pick card' },
  { idx: 1, label: 'Pose & film' },
  { idx: 2, label: 'Stickers' },
];

function MobileRitualStepTabs({
  activeStep,
  onSelect,
}: {
  activeStep: RitualStepIdx;
  onSelect: (step: RitualStepIdx) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, activeStep);

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label="How KOMA Booth works steps"
      className="relative grid w-full max-w-[320px] grid-cols-3 rounded-full border border-[#181715]/12 bg-[#EAE5DA] p-1"
    >
      <SlidingPill rect={pillRect} className="bg-[#181715]" />
      {MOBILE_STEP_TABS.map((tab) => {
        const active = activeStep === tab.idx;
        return (
          <button
            key={tab.idx}
            type="button"
            role="tab"
            aria-selected={active}
            data-pill-key={tab.idx}
            onClick={() => onSelect(tab.idx)}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center rounded-full px-2.5 text-xs leading-none font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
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
 * Centerpiece scroll-driven KOMA Thermal Photo Printer ritual:
 * - On desktop (lg+): scrolling through a pinned 260vh matte-stone studio theater
 *   smoothly feeds a live 4-cut photocard strip out of the 3-layer darkroom dispenser
 *   with damped motorized roller physics while each step's editorial headline, copy,
 *   and live controls glide smoothly in with directional staggered focus-pull motion.
 * - On mobile (< lg): clean stacked ritual steps with interactive controls.
 */
export function StickyRitualSection({ onEnter }: StickyRitualSectionProps) {
  const [activeStep, setActiveStep] = useState<RitualStepIdx>(0);
  const [mobileStep, setMobileStep] = useState<RitualStepIdx>(0);
  const [isDispenseComplete, setIsDispenseComplete] = useState(false);

  // Live interactive strip customization state
  const [cardThemeId, setCardThemeId] = useState<PaperFinishId>('seoul-white');
  const [demoFilterId, setDemoFilterId] = useState<FilterId>('raw');
  const [activeStickers, setActiveStickers] = useState<DemoStickerId[]>([
    'sparkle-star',
  ]);
  const [liveLoop, setLiveLoop] = useState(false);
  const [liveOffset, setLiveOffset] = useState(0);
  const [quartzDate] = useState(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `'${yy} ${mm} ${dd}`;
  });

  const runwayRef = useRef<HTMLElement | null>(null);
  const extrudeRef = useRef<HTMLDivElement | null>(null);
  const stripSettleRef = useRef<HTMLDivElement | null>(null);
  const railFillRef = useRef<HTMLSpanElement | null>(null);
  const stickerLayerRef = useRef<HTMLDivElement | null>(null);
  const frameImgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const cardFinish = PAPER_FINISHES[cardThemeId];
  const demoFilter = FILM_FILTERS[demoFilterId];

  useEffect(() => {
    if (!liveLoop || typeof window === 'undefined') return;
    let inView = true;
    const el = runwayRef.current;
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '120px 0px', threshold: 0 },
      );
      io.observe(el);
    }

    const id = window.setInterval(() => {
      if (!inView || document.hidden) return;
      setLiveOffset((n) => (n + 1) % STRIP_FRAMES.length);
    }, 360);
    return () => {
      window.clearInterval(id);
      io?.disconnect();
    };
  }, [liveLoop]);

  // Smooth exponentially damped rAF scroll printer loop (silky even on notched mouse wheels)
  useEffect(() => {
    const sectionEl = runwayRef.current;
    if (!sectionEl || typeof window === 'undefined') return;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let targetProgress = 0;
    let displayProgress = 0;
    let rafId: number | null = null;
    let lastMs = 0;

    const writePrinterDom = (p: number, reduced: boolean) => {
      const effP = reduced ? 1 : p;

      if (extrudeRef.current) {
        const yPct = computePrinterExtrudePct(effP);
        extrudeRef.current.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
      }

      for (let i = 0; i < STRIP_FRAMES.length; i++) {
        const img = frameImgRefs.current[i];
        if (!img) continue;
        const op = reduced ? 1 : computeFrameDevelopOpacity(effP, i);
        img.style.opacity = op.toFixed(3);
      }

      if (stickerLayerRef.current) {
        const stickerReveal = reduced
          ? 1
          : Math.max(0, Math.min(1, (effP - 0.66) / 0.16));
        stickerLayerRef.current.style.opacity = stickerReveal.toFixed(3);
      }

      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${Math.max(
          0.05,
          effP,
        ).toFixed(4)})`;
      }

      const nextStep = computePrinterActiveStep(p);
      setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
      const complete = effP >= 0.95;
      setIsDispenseComplete((prev) => (prev === complete ? prev : complete));
    };

    const tick = (now: number) => {
      rafId = null;
      const reduced = reducedQuery.matches;
      const dt =
        lastMs > 0
          ? Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000))
          : 1 / 60;
      lastMs = now;

      if (reduced) {
        displayProgress = targetProgress;
      } else {
        // Silky motorized roller smoothing (eliminates wheel-click stepping)
        const alpha = 1 - Math.exp(-dt / 0.08);
        displayProgress += (targetProgress - displayProgress) * alpha;
      }

      const settled = Math.abs(targetProgress - displayProgress) < 0.0005;
      if (settled) {
        displayProgress = targetProgress;
        writePrinterDom(displayProgress, reduced);
        lastMs = 0;
        return;
      }

      writePrinterDom(displayProgress, reduced);
      rafId = window.requestAnimationFrame(tick);
    };

    const readTarget = (immediate = false) => {
      // Skip mid-flight step/blur React updates during programmatic button jumps
      // across #ritual so long glides stay locked at 60fps; sync immediately on arrival.
      if (
        !immediate &&
        document.documentElement.dataset.programmaticScroll === 'true'
      ) {
        return;
      }

      const rect = sectionEl.getBoundingClientRect();
      const rawRunway = computePrinterRunwayProgress(
        rect.top,
        rect.height,
        window.innerHeight || 800,
      );
      targetProgress = computePrinterStageProgress(rawRunway);
      if (immediate) {
        displayProgress = targetProgress;
        writePrinterDom(displayProgress, reducedQuery.matches);
        return;
      }
      if (rafId === null) {
        lastMs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScrollOrResize = () => readTarget(false);
    const onProgrammaticScrollEnd = () => readTarget(true);

    readTarget(true);
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    window.addEventListener(
      PROGRAMMATIC_SCROLL_END_EVENT,
      onProgrammaticScrollEnd,
    );

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener(
        PROGRAMMATIC_SCROLL_END_EVENT,
        onProgrammaticScrollEnd,
      );
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSelectCardTheme = (id: PaperFinishId) => {
    if (id === cardThemeId) return;
    setCardThemeId(id);
    const el = stripSettleRef.current;
    if (el) {
      el.classList.remove('animate-duo-paper-settle');
      void el.offsetWidth;
      el.classList.add('animate-duo-paper-settle');
    }
  };

  const handleToggleSticker = (id: DemoStickerId) => {
    setActiveStickers((prev) => {
      if (prev.includes(id)) {
        return prev.filter((s) => s !== id);
      }
      return [...prev, id];
    });
  };

  const handleSelectFilter = (id: FilterId) => {
    setDemoFilterId(id);
  };

  const renderStepControls = (stepIdx: RitualStepIdx) => {
    if (stepIdx === 0) {
      return (
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <CardstockSwatchPillBar
            selectedId={cardThemeId}
            onSelect={handleSelectCardTheme}
          />

          <button
            type="button"
            onClick={() => {
              onEnter({ finish: cardThemeId });
            }}
            className="inline-flex min-h-[38px] items-center gap-1 py-2 text-[13px] leading-none font-medium text-[#181715] underline decoration-[#181715]/35 underline-offset-[0.22em] transition-colors hover:decoration-[#181715] cursor-pointer"
          >
            <span className="trim-cap">Use {cardFinish.shortLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      );
    }

    if (stepIdx === 1) {
      return (
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <FilmFilterPillBar
            selectedId={demoFilterId}
            onSelect={handleSelectFilter}
          />

          <button
            type="button"
            onClick={() => {
              onEnter({ filter: demoFilterId });
            }}
            className="inline-flex min-h-[38px] items-center gap-1 py-2 text-[13px] leading-none font-medium text-[#181715] underline decoration-[#181715]/35 underline-offset-[0.22em] transition-colors hover:decoration-[#181715] cursor-pointer"
          >
            <span className="trim-cap">Shoot with {demoFilter.label}</span>
            <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      );
    }

    return (
      <div className="mt-7 flex flex-wrap items-center gap-3.5">
        <div className="inline-flex items-center gap-2">
          {DEMO_STICKERS.map((s) => {
            const on = activeStickers.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleToggleSticker(s.id)}
                aria-label={`Toggle ${s.label} sticker`}
                aria-pressed={on}
                title={`Toggle ${s.label}`}
                className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors after:absolute after:-inset-1 after:content-[''] active:scale-[0.95] cursor-pointer ${
                  on
                    ? 'border-[#181715] bg-[#F4F1EA]'
                    : 'border-[#181715]/16 bg-transparent hover:border-[#181715]/45'
                }`}
              >
                <DemoStickerIcon stickerId={s.id} className="h-5.5 w-5.5" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setLiveLoop((v) => !v);
          }}
          aria-pressed={liveLoop}
          className={`tactile-btn inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors cursor-pointer ${
            liveLoop
              ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
              : 'border-[#181715]/18 bg-[#F4F1EA] text-[#181715] hover:border-[#181715]/55'
          }`}
        >
          <LivePhotoIcon active={liveLoop} className="h-4 w-4 flex-shrink-0" />
          <span>Live Photo</span>
        </button>
      </div>
    );
  };

  return (
    <section
      id="ritual"
      ref={runwayRef}
      className="relative scroll-mt-[60px] border-t border-[#181715]/10 bg-[#EAE5DA] lg:h-[340vh] lg:scroll-mt-0"
    >
      {/* ===================== DESKTOP (lg+): PINNED 100dvh STUDIO PRINTER THEATER ===================== */}
      <div className="hidden lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:w-full lg:flex-col lg:justify-between lg:gap-6 lg:overflow-hidden lg:pt-[76px] lg:pb-6">
        {/* Subtle studio architectural grid + warm enlarger spotlight behind the printer */}
        <div
          aria-hidden="true"
          className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-65"
          style={{
            maskImage:
              'radial-gradient(ellipse 75% 75% at 32% 54%, black 15%, transparent 82%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 75% at 32% 54%, black 15%, transparent 82%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[54%] left-[29%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(250, 248, 242, 0.72) 0%, rgba(250, 248, 242, 0) 70%)',
          }}
        />

        {/* Clean standalone header row (clear of the 60px transparent navbar) */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl items-end justify-between gap-6 px-8">
          <h2 className="font-editorial text-[clamp(2.3rem,4.2vw,3.35rem)] leading-[1.03] tracking-[-0.02em] text-[#181715]">
            Three steps from card to print.
          </h2>
          <button
            type="button"
            onClick={() => {
              onEnter();
            }}
            className="group tactile-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-7 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
          >
            <span>Step inside</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </button>
        </div>

        {/* Center 12-Column Split: Enlarged KOMA Photo Printer + Monumental Staggered Descriptions */}
        <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-12 items-center gap-12 px-8 xl:gap-16">
          {/* LEFT: Enlarged 3-Layer KOMA Darkroom Thermal Photo Dispenser + Scroll-Emerging 4-Cut Strip */}
          <div className="col-span-5 flex flex-col items-center justify-center">
            <div className="relative flex w-[332px] flex-col items-center xl:w-[368px]">
              {/* LAYER 3 (z-20, IN FRONT of emerging photocard): Matte Darkroom Charcoal Printer Hood */}
              <div
                aria-hidden="true"
                className="relative z-20 w-full rounded-t-[12px] border-x border-t border-[#181715] bg-[#161513] px-5 pt-3.5 pb-2.5 shadow-[inset_0_1px_0_rgba(244,241,234,0.12)]"
              >
                <div className="flex flex-col items-center">
                  {/* Warm brass KOMA index bar */}
                  <span
                    className={`mb-2 h-[2.5px] w-9 rounded-full transition-colors duration-300 ${
                      isDispenseComplete ? 'bg-[#E5C478]/60' : 'bg-[#E5C478]'
                    }`}
                  />
                  <div className="flex w-full items-center justify-center gap-2.5">
                    <span className="h-2 w-1.5 rounded-[1px] bg-[#C4BEB4]/30" />
                    <div
                      className={`h-[1.5px] flex-1 rounded-full transition-colors duration-300 ${
                        isDispenseComplete
                          ? 'bg-[#F4F1EA]/16'
                          : 'bg-[#E5C478]/45'
                      }`}
                    />
                    <span className="h-2 w-1.5 rounded-[1px] bg-[#C4BEB4]/30" />
                  </div>
                </div>

                {/* Upper-lip cast shadow directly onto emerging photocard */}
                <div className="pointer-events-none absolute top-full left-1/2 h-4 w-[258px] -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent xl:w-[278px]" />
              </div>

              {/* Emerging Paper Bay */}
              <div className="relative flex w-full justify-center">
                {/* LAYER 1 (z-0, BEHIND emerging photocard): Recessed Exit Hole & Lower Chin */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-1/2 z-0 w-full -translate-x-1/2"
                >
                  <div className="rounded-b-[13px] border-x border-b border-[#181715] bg-[#161513] px-3.5 pt-0 pb-3 shadow-[0_8px_18px_-4px_rgba(22,21,19,0.3),0_22px_38px_-12px_rgba(22,21,19,0.24)]">
                    <div
                      className={`mx-auto h-3 w-[258px] rounded-b-[4px] border-x border-b bg-[#040403] shadow-[inset_0_3px_6px_rgba(0,0,0,0.98)] transition-colors duration-300 xl:w-[278px] ${
                        isDispenseComplete
                          ? 'border-[#F4F1EA]/14'
                          : 'border-[#E5C478]/45'
                      }`}
                    />
                  </div>
                </div>

                {/* LAYER 2 (z-10, CLIPPED FLUSH TO SLOT OPENING): Enlarged Emerging 4-Cut Strip */}
                <div className="relative z-10 w-full overflow-hidden pt-0.5 pb-7">
                  <div
                    ref={extrudeRef}
                    className="mx-auto w-[min(230px,max(168px,calc((100dvh-292px)*0.328)))] will-change-transform"
                    style={{ transform: 'translate3d(0, -74%, 0)' }}
                  >
                    <div
                      ref={stripSettleRef}
                      className="strip-paper-lift relative flex aspect-[600/1830] w-full flex-col rounded-b-[2px] px-[7.3%] pt-[2.2%] pb-[2.2%] transition-[background-color,color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        backgroundColor: cardFinish.paperHex,
                        color: cardFinish.inkHex,
                      }}
                    >
                      {cardFinish.hasSprockets && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-3 left-[4px] right-[4px] flex justify-between"
                        >
                          <div className="flex flex-col justify-between py-2">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <span
                                key={i}
                                className="block h-2.5 w-1.5 rounded-[1px] bg-[#121410]"
                              />
                            ))}
                          </div>
                          <div className="flex flex-col justify-between py-2">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <span
                                key={i}
                                className="block h-2.5 w-1.5 rounded-[1px] bg-[#121410]"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {cardFinish.seasonalMotif && (
                        <div
                          key={cardFinish.seasonalMotif}
                          className="animate-soft-fade pointer-events-none absolute inset-0 z-20 overflow-hidden"
                        >
                          <Suspense fallback={null}>
                            <LazySeasonalDepthOverlay
                              motif={cardFinish.seasonalMotif}
                              canvasWidth={600}
                              canvasHeight={1830}
                              baseMargin={40}
                            />
                          </Suspense>
                        </div>
                      )}

                      <div className="relative z-10 flex flex-col gap-[4.5px]">
                        {STRIP_FRAMES.map((frame, index) => {
                          const liveFrame =
                            STRIP_FRAMES[
                              (index + (liveLoop ? liveOffset : 0)) %
                                STRIP_FRAMES.length
                            ];
                          return (
                            <div key={frame.code} className="relative">
                              <div
                                className="relative aspect-[4/3] w-full overflow-hidden border bg-[#262421] transition-colors duration-300"
                                style={{
                                  borderColor: cardFinish.photoBorderHex,
                                }}
                              >
                                <img
                                  ref={(el) => {
                                    frameImgRefs.current[index] = el;
                                  }}
                                  src={liveFrame.src}
                                  alt={frame.alt}
                                  width={600}
                                  height={450}
                                  decoding="async"
                                  className="h-full w-full object-cover transition-[filter] duration-250"
                                  style={{ filter: demoFilter.cssFilter }}
                                />
                                {demoFilter.previewTint && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                    style={{
                                      backgroundColor: demoFilter.previewTint,
                                    }}
                                  />
                                )}
                                {index === 3 && (
                                  <span
                                    className="pointer-events-none absolute right-2 bottom-1 font-mono text-[9px] font-semibold tracking-wider tabular-nums"
                                    style={{
                                      color: cardFinish.quartzDateHex,
                                      textShadow: '0 1px 2px rgba(20,10,4,0.7)',
                                    }}
                                  >
                                    {quartzDate}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div
                        ref={stickerLayerRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-30"
                        style={{ opacity: 0 }}
                      >
                        {DEMO_STICKERS.map((s) => {
                          if (!activeStickers.includes(s.id)) return null;
                          return (
                            <div
                              key={s.id}
                              className="absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(20,17,14,0.28)]"
                              style={{
                                left: s.left,
                                top: s.top,
                                transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
                              }}
                            >
                              <div className="animate-sticker-pop">
                                <DemoStickerIcon
                                  stickerId={s.id}
                                  className="h-9 w-9"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div
                        className="relative z-10 mt-auto flex flex-1 flex-col items-center justify-center border-t pt-2 text-center transition-colors duration-300"
                        style={{
                          borderColor: cardFinish.isDark
                            ? 'rgba(244,241,234,0.16)'
                            : 'rgba(24,23,21,0.14)',
                        }}
                      >
                        <span className="font-editorial text-base italic leading-none sm:text-lg">
                          {cardFinish.seasonalMotif === 'cinema'
                            ? 'koma studio.'
                            : 'Koma Booth'}
                        </span>
                        <span
                          className="mt-1 max-w-full truncate font-mono text-[7.5px] uppercase tracking-[0.14em]"
                          style={{ color: cardFinish.mutedInkHex }}
                        >
                          {cardFinish.editionStamp ?? cardFinish.shortLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Clean Number-Free Progress Hairline + Monumental Smoothly Switching Descriptions */}
          <div className="col-span-7 flex items-center gap-10">
            {/* Whisper-clean vertical hairline progress rail (zero numbers, zero dots) */}
            <div
              aria-hidden="true"
              className="relative h-56 w-[2px] flex-shrink-0 overflow-hidden rounded-full bg-[#181715]/12"
            >
              <span
                ref={railFillRef}
                className="block h-full w-full origin-top bg-[#D9381E] will-change-transform"
                style={{ transform: 'scaleY(0.05)' }}
              />
            </div>

            {/* Overlapping Stage: Silky Directional Staggered Focus-Pull Switching */}
            <div className="grid min-h-[340px] flex-1 grid-cols-1 grid-rows-1 items-center">
              {RITUAL_STEPS.map((step) => {
                const isActive = activeStep === step.idx;
                const isPast = step.idx < activeStep;
                const hiddenOffset = isPast ? '-26px' : '26px';

                return (
                  <div
                    key={step.id}
                    aria-hidden={!isActive}
                    className={`col-start-1 row-start-1 ${
                      isActive ? 'pointer-events-auto z-10' : 'pointer-events-none z-0'
                    }`}
                  >
                    {/* Stagger 1 (0ms): Monumental Editorial Headline */}
                    <h3
                      className="font-editorial text-[clamp(2.85rem,4.5vw,4.15rem)] leading-[0.98] tracking-[-0.025em] text-[#181715] transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? 'translate3d(0, 0, 0)'
                          : `translate3d(0, ${hiddenOffset}, 0)`,
                        filter: isActive ? 'blur(0px)' : 'blur(4px)',
                        transitionDelay: isActive ? '40ms' : '0ms',
                      }}
                    >
                      {step.title}
                    </h3>

                    {/* Stagger 2 (+75ms): Crisp High-Contrast Editorial Prose */}
                    <p
                      className="mt-5 max-w-lg text-[17px] leading-[1.6] text-[#181715]/78 transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] xl:text-[19px]"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? 'translate3d(0, 0, 0)'
                          : `translate3d(0, ${hiddenOffset}, 0)`,
                        filter: isActive ? 'blur(0px)' : 'blur(3px)',
                        transitionDelay: isActive ? '110ms' : '0ms',
                      }}
                    >
                      {step.body}
                    </p>

                    {/* Stagger 3 (+145ms): Contextual Tactile Controls */}
                    <div
                      className="transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? 'translate3d(0, 0, 0)'
                          : `translate3d(0, ${hiddenOffset}, 0)`,
                        transitionDelay: isActive ? '175ms' : '0ms',
                      }}
                    >
                      {renderStepControls(step.idx)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="h-1" />
      </div>

      {/* ===================== MOBILE & TABLET (< lg): LIVE INTERACTIVE MINI-PRINTER RITUAL ===================== */}
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-18 lg:hidden">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="font-editorial text-[clamp(2.15rem,6vw,3rem)] leading-[1.04] tracking-[-0.02em] text-[#181715]">
            Three steps from card to print.
          </h2>
          <button
            type="button"
            onClick={() => {
              onEnter();
            }}
            className="group tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:self-auto"
          >
            <span>Step inside</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-8 flex flex-col items-center gap-6 rounded-[24px] border border-[#181715]/10 bg-[#F4F1EA]/85 p-5 sm:p-7">
          {/* Compact Live KOMA Thermal Dispenser + Emerging 4-Cut Preview */}
          <div className="flex w-[216px] flex-col items-center">
            <div
              aria-hidden="true"
              className="relative z-20 w-full rounded-t-[10px] border-x border-t border-[#181715] bg-[#161513] px-4 pt-2.5 pb-2 shadow-[inset_0_1px_0_rgba(244,241,234,0.12)]"
            >
              <div className="flex flex-col items-center">
                <span className="mb-1.5 h-[2px] w-7 rounded-full bg-[#E5C478]" />
                <div className="h-[1.5px] w-full rounded-full bg-[#E5C478]/40" />
              </div>
              <div className="pointer-events-none absolute top-full left-1/2 h-3 w-[166px] -translate-x-1/2 bg-gradient-to-b from-black/50 to-transparent" />
            </div>

            <div className="relative flex w-full justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 z-0 w-full -translate-x-1/2"
              >
                <div className="rounded-b-[10px] border-x border-b border-[#181715] bg-[#161513] px-3 pt-0 pb-2 shadow-[0_12px_24px_-10px_rgba(22,21,19,0.28)]">
                  <div className="mx-auto h-2 w-[166px] rounded-b-[3px] border-x border-b border-[#F4F1EA]/14 bg-[#040403]" />
                </div>
              </div>

              <div className="relative z-10 w-full overflow-hidden pt-0.5 pb-3">
                <div
                  className="strip-paper-lift relative mx-auto flex aspect-[600/1830] w-[144px] flex-col rounded-b-[2px] px-[7.3%] pt-[2.2%] pb-[2.2%] transition-[background-color,color] duration-400"
                  style={{
                    backgroundColor: cardFinish.paperHex,
                    color: cardFinish.inkHex,
                  }}
                >
                  {cardFinish.hasSprockets && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-2 left-[3px] right-[3px] flex justify-between"
                    >
                      <div className="flex flex-col justify-between py-1">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <span
                            key={i}
                            className="block h-2 w-1 rounded-[1px] bg-[#121410]"
                          />
                        ))}
                      </div>
                      <div className="flex flex-col justify-between py-1">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <span
                            key={i}
                            className="block h-2 w-1 rounded-[1px] bg-[#121410]"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {cardFinish.seasonalMotif && (
                    <div
                      key={cardFinish.seasonalMotif}
                      className="animate-soft-fade pointer-events-none absolute inset-0 z-20 overflow-hidden"
                    >
                      <Suspense fallback={null}>
                        <LazySeasonalDepthOverlay
                          motif={cardFinish.seasonalMotif}
                          canvasWidth={600}
                          canvasHeight={1830}
                          baseMargin={40}
                        />
                      </Suspense>
                    </div>
                  )}

                  <div className="relative z-10 flex flex-col gap-[3px]">
                    {STRIP_FRAMES.map((frame, index) => {
                      const liveFrame =
                        STRIP_FRAMES[
                          (index + (liveLoop ? liveOffset : 0)) %
                            STRIP_FRAMES.length
                        ];
                      return (
                        <div
                          key={frame.code}
                          className="relative aspect-[4/3] w-full overflow-hidden border bg-[#262421]"
                          style={{ borderColor: cardFinish.photoBorderHex }}
                        >
                          <img
                            src={liveFrame.src}
                            alt={frame.alt}
                            width={400}
                            height={300}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-[filter] duration-250"
                            style={{ filter: demoFilter.cssFilter }}
                          />
                          {demoFilter.previewTint && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                              style={{ backgroundColor: demoFilter.previewTint }}
                            />
                          )}
                          {index === 3 && (
                            <span
                              className="pointer-events-none absolute right-1 bottom-0.5 font-mono text-[7px] font-semibold tracking-wider tabular-nums"
                              style={{
                                color: cardFinish.quartzDateHex,
                                textShadow: '0 1px 2px rgba(20,10,4,0.7)',
                              }}
                            >
                              {quartzDate}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30"
                  >
                    {DEMO_STICKERS.map((s) => {
                      if (!activeStickers.includes(s.id)) return null;
                      return (
                        <div
                          key={s.id}
                          className="absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(20,17,14,0.28)]"
                          style={{
                            left: s.left,
                            top: s.top,
                            transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
                          }}
                        >
                          <div className="animate-sticker-pop">
                            <DemoStickerIcon stickerId={s.id} className="h-6 w-6" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className="relative z-10 mt-auto flex flex-1 flex-col items-center justify-center border-t pt-1 text-center"
                    style={{
                      borderColor: cardFinish.isDark
                        ? 'rgba(244,241,234,0.16)'
                        : 'rgba(24,23,21,0.14)',
                    }}
                  >
                    <span className="font-editorial text-xs italic leading-none">
                      {cardFinish.seasonalMotif === 'cinema'
                        ? 'koma studio.'
                        : 'Koma Booth'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <MobileRitualStepTabs
            activeStep={mobileStep}
            onSelect={setMobileStep}
          />

          <article
            key={RITUAL_STEPS[mobileStep].id}
            className="animate-panel-swap w-full text-left"
          >
            <h3 className="font-editorial text-[28px] leading-tight text-[#181715]">
              {RITUAL_STEPS[mobileStep].title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#181715]/78">
              {RITUAL_STEPS[mobileStep].body}
            </p>
            {renderStepControls(mobileStep)}
          </article>
        </div>
      </div>
    </section>
  );
}
