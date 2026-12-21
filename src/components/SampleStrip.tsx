import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { PAPER_FINISHES } from '../lib/finishes';
import { playToggleClick } from '../lib/sound';
import type { PaperFinishId } from '../types/booth';

const LazySeasonalDepthOverlay = lazy(() =>
  import('./SeasonalDepthOverlay').then((m) => ({
    default: m.SeasonalDepthOverlay,
  })),
);

const SAMPLE_FINISHES: PaperFinishId[] = [
  'seoul-white',
  'edition-cinema',
  'edition-cafe',
  'edition-valentine',
  'edition-y2k',
  'edition-press',
  'edition-midnight',
  'season-christmas',
  'season-autumn',
  'season-spring',
  'season-summer',
  'matcha-sage',
  'blush-rose',
  'espresso-walnut',
  'olive-contact',
  'obsidian',
];

const SAMPLE_PHOTOS = [
  { code: '01A', src: '/sample/pose-1.jpg', alt: 'Warm analog photobooth smile' },
  { code: '02A', src: '/sample/pose-2.jpg', alt: 'Playful peace sign pose' },
  { code: '03A', src: '/sample/pose-3.jpg', alt: 'Candid laughing frame' },
  { code: '04A', src: '/sample/pose-4.jpg', alt: 'Celebratory pose frame' },
];

/**
 * Interactive tilted archival 4-cut sample strip pinned with translucent matte tape.
 * Separates outer hover-tilt motion from inner click-press & theme transitions so
 * hovering, clicking, and cycling themes stay silky smooth with zero transform conflicts.
 */
export function SampleStrip() {
  const [finishIdx, setFinishIdx] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [quartzDate] = useState(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `'${yy} ${mm} ${dd}`;
  });

  const finishId = SAMPLE_FINISHES[finishIdx];
  const finish = PAPER_FINISHES[finishId];
  const stripBtnRef = useRef<HTMLButtonElement | null>(null);
  const [stripBox, setStripBox] = useState({ width: 240, height: 784 });

  // Measure unrotated layout box (`offsetWidth`/`offsetHeight`) because the parent
  // wrapper uses `rotate(-2deg)`, which skews `getBoundingClientRect()` width.
  useEffect(() => {
    const el = stripBtnRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setStripBox((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h },
        );
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const overlayHeight = Math.round(
    600 * (stripBox.height / Math.max(1, stripBox.width)),
  );

  const cycleFinish = () => {
    playToggleClick(false, true);
    setHasInteracted(true);
    setFinishIdx((i) => (i + 1) % SAMPLE_FINISHES.length);
  };

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Outer Tilt & Smooth Desktop Hover Layer (separate from button active scale!) */}
      <div className="group relative flex flex-col items-center -rotate-2 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-rotate-[0.75deg] hover:-translate-y-1.5 will-change-transform">
        {/* Translucent matte masking tape pinned neatly across top edge */}
        <div
          aria-hidden="true"
          className="matte-tape pointer-events-none relative z-20 -mb-2.5 h-5 w-20 sm:h-6 sm:w-24"
        />

        {/* Inner Interactive Photocard Surface (smooth press scale + cardstock color crossfade) */}
        <button
          ref={stripBtnRef}
          type="button"
          onClick={cycleFinish}
          aria-label={`Tap to preview photocard finish (currently ${finish.label})`}
          className="strip-paper-lift relative z-10 w-[184px] sm:w-[222px] lg:w-[240px] rounded-[2px] p-2.5 pb-3.5 sm:p-3 sm:pb-4 text-left transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.22,1.12,0.36,1)] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181715] cursor-pointer"
          style={{
            backgroundColor: finish.paperHex,
            color: finish.inkHex,
          }}
        >
          {/* Olive Contact Sheet sprocket strip (smooth opacity crossfade instead of abrupt pop) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-3 left-1 right-1 flex justify-between transition-opacity duration-300 ease-out ${
              finish.hasSprockets ? 'opacity-100' : 'opacity-0'
            }`}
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

          {/* 3D Foreground Seasonal Depth Overlay with smooth in-place fade & micro-scale */}
          {finish.seasonalMotif && (
            <div
              key={finish.seasonalMotif}
              className="animate-soft-fade pointer-events-none absolute inset-0 z-20"
            >
              <Suspense fallback={null}>
                <LazySeasonalDepthOverlay
                  motif={finish.seasonalMotif}
                  canvasWidth={600}
                  canvasHeight={overlayHeight}
                  baseMargin={40}
                />
              </Suspense>
            </div>
          )}

          <div className="relative z-10 space-y-1 sm:space-y-1.5">
            {SAMPLE_PHOTOS.map((frame, index) => (
              <div key={frame.code} className="relative">
                <div
                  className="relative aspect-[4/3] w-full overflow-hidden border bg-[#D8D1C4] transition-colors duration-300"
                  style={{
                    borderColor: finish.photoBorderHex,
                    boxShadow: finish.isDark
                      ? 'inset 0 2px 6px rgba(0,0,0,0.45)'
                      : 'inset 0 2px 5px rgba(24,18,12,0.16)',
                  }}
                >
                  <img
                    src={frame.src}
                    alt={frame.alt}
                    width={800}
                    height={597}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover"
                  />

                  {index === 3 && (
                    <span
                      className="pointer-events-none absolute right-1.5 bottom-1 font-mono text-[8px] font-semibold tracking-wider tabular-nums transition-colors duration-300 sm:text-[9px]"
                      style={{
                        color: finish.quartzDateHex,
                        textShadow: '0 1px 2px rgba(20,10,4,0.65)',
                      }}
                    >
                      {quartzDate}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex justify-end">
                  <span
                    className="font-mono text-[7.5px] leading-none tracking-widest tabular-nums transition-colors duration-300 sm:text-[8px]"
                    style={{ color: finish.mutedInkHex }}
                  >
                    {frame.code}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            className="relative z-10 mt-2 flex h-10 flex-col items-center justify-center border-t pt-1.5 text-center transition-colors duration-300 sm:h-11"
            style={{
              borderColor: finish.isDark
                ? 'rgba(244,241,234,0.16)'
                : 'rgba(24,23,21,0.14)',
            }}
          >
            <p
              key={`brand-${finish.id}`}
              className="animate-soft-fade font-editorial text-base italic leading-none sm:text-lg"
            >
              {finish.seasonalMotif === 'cinema' ? 'koma studio.' : 'Koma Booth'}
            </p>
            <p
              key={`stamp-${finish.id}`}
              className="animate-soft-fade mt-0.5 h-3 truncate font-mono text-[7.5px] uppercase tracking-[0.14em] transition-colors duration-300"
              style={{ color: finish.mutedInkHex }}
            >
              {finish.editionStamp ?? finish.shortLabel}
            </p>
          </div>
        </button>
      </div>

      {/* Hand-drawn doodle clicking hand hint centered over the photocard */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 ${
          hasInteracted ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="relative h-14 w-14 sm:h-16 sm:w-16">
          {/* Comic click-burst rays pulsing on tap */}
          <svg
            viewBox="0 0 64 64"
            className="animate-doodle-spark absolute -top-2 -left-2 h-8 w-8"
          >
            <g
              stroke="#181715"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            >
              <path d="M18 14 L10 6" />
              <path d="M27 10 L27 2" />
              <path d="M12 24 L3 24" />
            </g>
          </svg>

          {/* Sketchy ink-doodle pointing hand */}
          <svg
            viewBox="0 0 72 72"
            className="animate-doodle-tap h-full w-full drop-shadow-[0_2px_0_rgba(24,23,21,0.14)]"
          >
            <g
              fill="#FAF8F2"
              stroke="#181715"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Pointing index finger + rounded sketchy palm */}
              <path d="M24 14 C24 9, 32 9, 32 14 L32 30 C35 28, 41 29, 41 34 C44 32, 49 34, 49 39 C52 38, 56 41, 56 46 L55 54 C54 62, 46 66, 36 66 C26 66, 20 60, 18 52 L14 41 C12 36, 17 32, 21 35 L24 38 Z" />
              {/* Knuckle sketch creases */}
              <path d="M32 30 L32 40" fill="none" strokeWidth="2.1" />
              <path d="M41 34 L41 42" fill="none" strokeWidth="2.1" />
              <path d="M49 39 L48 45" fill="none" strokeWidth="2.1" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
