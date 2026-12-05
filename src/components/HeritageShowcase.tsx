import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { playToggleClick } from '../lib/sound';
import { SlidingPill } from './SlidingIndicator';

interface HeritageEra {
  id: string;
  year: string;
  city: string;
  frameCode: string;
  stockLabel: string;
  photo: string;
  cssFilter: string;
  headline: string;
  caption: string;
  /** Era-specific physical card/film palette evolving from 1925 dark celluloid to modern archival paper */
  cardBgHex: string;
  cardBorderHex: string;
  activeBorderHex: string;
  innerBorderHex: string;
  sprocketColor: string;
  sprocketActiveColor: string;
  yearColor: string;
  cityColor: string;
  stockColor: string;
  spotlightCss: string;
}

const HERITAGE_ERAS: HeritageEra[] = [
  {
    id: '1925',
    year: '1925',
    city: 'New York',
    frameCode: '01A',
    stockLabel: 'Silver B&W',
    photo: '/heritage/era-1925.jpg',
    cssFilter: 'contrast(1.04)',
    headline: 'The Curtain Ritual Begins',
    caption:
      'Anatol Josepho patents the Photomaton, bringing instant portrait strips to street corners.',
    cardBgHex: '#201A13',
    cardBorderHex: 'rgba(214, 186, 138, 0.22)',
    activeBorderHex: '#C9A467',
    innerBorderHex: 'rgba(214, 186, 138, 0.35)',
    sprocketColor: 'rgba(222, 200, 162, 0.2)',
    sprocketActiveColor: 'rgba(222, 200, 162, 0.36)',
    yearColor: '#D9B67C',
    cityColor: '#F2E7D3',
    stockColor: '#B5A286',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(196, 166, 118, 0.36) 0%, rgba(164, 134, 88, 0.12) 46%, transparent 72%)',
  },
  {
    id: '1990s',
    year: '1990s',
    city: 'Tokyo',
    frameCode: '02A',
    stockLabel: '1998 Cam',
    photo: '/heritage/era-1990s.jpg',
    cssFilter: 'contrast(1.03)',
    headline: 'Print-Club Keepsakes',
    caption:
      'Compact Tokyo booths turn playful multi-cut strips and stickers into souvenirs traded among friends.',
    cardBgHex: '#152124',
    cardBorderHex: 'rgba(164, 206, 208, 0.22)',
    activeBorderHex: '#E5B964',
    innerBorderHex: 'rgba(164, 206, 208, 0.32)',
    sprocketColor: 'rgba(186, 222, 224, 0.18)',
    sprocketActiveColor: 'rgba(186, 222, 224, 0.34)',
    yearColor: '#E5B964',
    cityColor: '#EAF2F2',
    stockColor: '#8FB0B3',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(218, 174, 98, 0.34) 0%, rgba(68, 138, 136, 0.14) 48%, transparent 74%)',
  },
  {
    id: '2020s',
    year: '2020s',
    city: 'Seoul',
    frameCode: '03A',
    stockLabel: 'Seoul Soft',
    photo: '/heritage/era-2020s.jpg',
    cssFilter: 'contrast(1.02)',
    headline: 'Minimalist 4-Cut Studios',
    caption:
      'Clean matte paper borders, warm archival color science, and curated seasonal frames take over.',
    cardBgHex: '#EAE3D8',
    cardBorderHex: 'rgba(24, 23, 21, 0.16)',
    activeBorderHex: '#8E7D68',
    innerBorderHex: 'rgba(24, 23, 21, 0.16)',
    sprocketColor: 'rgba(24, 23, 21, 0.12)',
    sprocketActiveColor: 'rgba(24, 23, 21, 0.22)',
    yearColor: '#8C6239',
    cityColor: '#181715',
    stockColor: '#6D655B',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(226, 194, 158, 0.42) 0%, rgba(226, 194, 158, 0.14) 46%, transparent 72%)',
  },
  {
    id: 'today',
    year: 'Today',
    city: 'KOMA Booth',
    frameCode: '04A',
    stockLabel: 'Kodak Gold',
    photo: '/heritage/era-today.jpg',
    cssFilter: 'contrast(1.02)',
    headline: 'Right Inside Your Browser',
    caption:
      'The same tactile darkroom ritual on desktop and mobile—zero apps, zero cloud uploads.',
    cardBgHex: '#FAF9F6',
    cardBorderHex: 'rgba(24, 23, 21, 0.14)',
    activeBorderHex: '#181715',
    innerBorderHex: 'rgba(24, 23, 21, 0.14)',
    sprocketColor: 'rgba(24, 23, 21, 0.1)',
    sprocketActiveColor: 'rgba(24, 23, 21, 0.2)',
    yearColor: '#D9381E',
    cityColor: '#181715',
    stockColor: '#57534C',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(229, 196, 120, 0.36) 0%, rgba(229, 196, 120, 0.12) 45%, transparent 72%)',
  },
];

const ERA_COUNT = HERITAGE_ERAS.length;
const VISIBLE_OFFSETS = [-2, -1, 0, 1, 2] as const;

function modIndex(n: number, len: number): number {
  return ((n % len) + len) % len;
}

/**
 * Computes the 3D cylindrical filmstrip transform, depth, and fade for each
 * frame relative to the center spotlight slot.
 */
function getFilmCellStyle(offset: number): React.CSSProperties {
  if (offset === 0) {
    return {
      transform: 'translate3d(-50%, -50%, 48px) rotateY(0deg) scale(1.04)',
      opacity: 1,
      zIndex: 30,
    };
  }
  const sign = offset > 0 ? 1 : -1;
  const abs = Math.abs(offset);
  if (abs === 1) {
    return {
      transform: `translate3d(calc(-50% + ${sign * 96}%), -50%, -38px) rotateY(${-sign * 24}deg) scale(0.89)`,
      opacity: 0.72,
      zIndex: 20,
    };
  }
  return {
    transform: `translate3d(calc(-50% + ${sign * 182}%), -50%, -115px) rotateY(${-sign * 42}deg) scale(0.75)`,
    opacity: 0.2,
    zIndex: 10,
  };
}

/**
 * Interactive 3D looping 35mm filmstrip storytelling block for the Origin & Craft section.
 * Adjacent film cells curve away in 3D perspective and fade softly into the paper background,
 * while the active center frame sits in a warm darkroom spotlight.
 */
export function HeritageShowcase() {
  // Monotonic virtual index powers seamless infinite looping without jump-back
  const [virtualIdx, setVirtualIdx] = useState(3);
  const [spotlightPulse, setSpotlightPulse] = useState(0);
  const activeIdx = modIndex(virtualIdx, ERA_COUNT);
  const current = HERITAGE_ERAS[activeIdx];
  const eraTrackRef = useRef<HTMLDivElement | null>(null);
  const eraPillRect = useSlidingIndicator(eraTrackRef, current.id);
  const swipeStartXRef = useRef<number | null>(null);

  const stepBy = (delta: number) => {
    if (delta === 0) return;
    playToggleClick(false);
    setVirtualIdx((prev) => prev + delta);
    setSpotlightPulse((p) => p + 1);
  };

  const handleSelectEraIndex = (targetIdx: number) => {
    let diff = modIndex(targetIdx - activeIdx, ERA_COUNT);
    if (diff > ERA_COUNT / 2) diff -= ERA_COUNT;
    stepBy(diff);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
      {/* Top Concise Editorial Header */}
      <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
            Origin &amp; Craft
          </p>
          <h2 className="mt-2 font-editorial text-4xl leading-tight text-[#181715] sm:text-5xl">
            Named after a single <span className="italic">35mm frame.</span>
          </h2>
        </div>

        <div className="lg:col-span-6">
          <p className="text-[15px] leading-relaxed text-[#57534C]">
            In Japanese,{' '}
            <strong className="font-medium text-[#181715]">koma (コマ)</strong>{' '}
            means one frame on a roll of film. Tap any frame on the strip below
            to trace a century of self-portrait booths—rebuilt locally in your
            browser.
          </p>
        </div>
      </div>

      {/* 3D Curved Looping 35mm Filmstrip with Faded Edges & Center Spotlight */}
      <div
        className="relative mt-8 overflow-hidden py-6 sm:py-9"
        onPointerDown={(e) => {
          swipeStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStartXRef.current === null) return;
          const dx = e.clientX - swipeStartXRef.current;
          swipeStartXRef.current = null;
          if (Math.abs(dx) > 42) {
            stepBy(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          swipeStartXRef.current = null;
        }}
        style={{
          maskImage:
            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.88) 12%, black 22%, black 78%, rgba(0,0,0,0.88) 88%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.88) 12%, black 22%, black 78%, rgba(0,0,0,0.88) 88%, transparent 100%)',
          touchAction: 'pan-y',
        }}
      >
        {/* Warm Darkroom Projector Spotlight Cone Behind Active Center Frame */}
        <div
          key={spotlightPulse}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-500 sm:h-[360px] sm:w-[440px]"
          style={{
            background: current.spotlightCss,
          }}
        />

        {/* 3D Perspective Stage */}
        <div
          className="relative mx-auto h-[270px] w-full sm:h-[310px]"
          style={{
            perspective: '1150px',
            transformStyle: 'preserve-3d',
          }}
        >
          {VISIBLE_OFFSETS.map((offset) => {
            const vSlot = virtualIdx + offset;
            const era = HERITAGE_ERAS[modIndex(vSlot, ERA_COUNT)];
            const isCenter = offset === 0;
            const isFar = Math.abs(offset) >= 2;

            return (
              <button
                key={vSlot}
                type="button"
                onClick={() => {
                  if (offset !== 0) stepBy(offset);
                }}
                aria-label={`${era.year} ${era.city} — ${era.headline}`}
                aria-current={isCenter ? 'true' : undefined}
                tabIndex={isFar ? -1 : 0}
                className={`group absolute top-1/2 left-1/2 w-[256px] select-none rounded-[5px] border px-2.5 py-2.5 text-left transition-[transform,opacity,box-shadow,border-color,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[310px] sm:px-3 sm:py-3 ${
                  isCenter
                    ? 'cursor-default shadow-[0_24px_48px_-14px_rgba(22,21,19,0.38),0_0_30px_-8px_rgba(229,196,120,0.36)]'
                    : isFar
                      ? 'pointer-events-none'
                      : 'cursor-pointer shadow-[0_14px_28px_-12px_rgba(22,21,19,0.28)] hover:opacity-95'
                }`}
                style={{
                  ...getFilmCellStyle(offset),
                  backgroundColor: era.cardBgHex,
                  borderColor: isCenter ? era.activeBorderHex : era.cardBorderHex,
                  backfaceVisibility: 'hidden',
                }}
              >
                {/* Top 35mm Sprocket Perforation Track */}
                <div
                  aria-hidden="true"
                  className="mb-2 flex items-center justify-between gap-2 px-0.5"
                >
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-2 flex-1 rounded-[1.5px] transition-colors duration-300"
                      style={{
                        backgroundColor: isCenter
                          ? era.sprocketActiveColor
                          : era.sprocketColor,
                      }}
                    />
                  ))}
                </div>

                {/* Inner Film Gate Frame */}
                <div
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border bg-[#0E0D0C] transition-colors duration-300"
                  style={{ borderColor: era.innerBorderHex }}
                >
                  <img
                    src={era.photo}
                    alt={`${era.year} ${era.city} — ${era.headline}`}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className={`h-full w-full object-cover transition-all duration-500 ${
                      isCenter
                        ? 'brightness-105'
                        : 'brightness-80 saturate-80 group-hover:brightness-95'
                    }`}
                    style={{ filter: era.cssFilter }}
                  />

                  {/* Subtle warm top spotlight sheen on active frame */}
                  {isCenter && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 18%, rgba(255, 244, 214, 0.16) 0%, transparent 62%)',
                      }}
                    />
                  )}

                  {/* Amber Negative Frame Code */}
                  <span className="pointer-events-none absolute top-1.5 left-2 font-mono text-[9px] font-medium tracking-widest text-[#E5C478] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    {era.frameCode}
                  </span>
                </div>

                {/* Film Margin Caption Bar */}
                <div className="mt-2 flex items-center justify-between px-0.5">
                  <div>
                    <div
                      className="font-mono text-[10px] font-semibold tracking-[0.12em]"
                      style={{ color: era.yearColor }}
                    >
                      {era.year}
                    </div>
                    <div
                      className="text-xs font-medium"
                      style={{ color: era.cityColor }}
                    >
                      {era.city}
                    </div>
                  </div>
                  <span
                    className="font-mono text-[9px] uppercase tracking-wider"
                    style={{ color: era.stockColor }}
                  >
                    {era.stockLabel}
                  </span>
                </div>

                {/* Bottom 35mm Sprocket Perforation Track */}
                <div
                  aria-hidden="true"
                  className="mt-2 flex items-center justify-between gap-2 px-0.5"
                >
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-2 flex-1 rounded-[1.5px] transition-colors duration-300"
                      style={{
                        backgroundColor: isCenter
                          ? era.sprocketActiveColor
                          : era.sprocketColor,
                      }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Editorial Era Card with Unified Sliding Pill Switcher & Prev/Next Controls */}
      <div className="mt-4 rounded-2xl border border-[#D6D0C4] bg-[#F4F1EA] p-4 shadow-[0_2px_0_rgba(24,23,21,0.06)] sm:p-6">
        {/* Top Row: Era Sliding Pill Switcher + Location Pill */}
        <div className="flex items-center justify-between gap-2 border-b border-[#D6D0C4]/80 pb-3.5 sm:gap-3 sm:pb-4">
          <div
            ref={eraTrackRef}
            className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-0.5 sm:p-1"
          >
            <SlidingPill rect={eraPillRect} className="bg-[#181715]" />
            {HERITAGE_ERAS.map((era, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={era.id}
                  type="button"
                  data-pill-key={era.id}
                  onClick={() => handleSelectEraIndex(idx)}
                  className={`relative z-10 min-h-[28px] whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors duration-200 cursor-pointer sm:min-h-[30px] sm:px-3.5 sm:text-xs ${
                    active
                      ? 'text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  {era.year}
                </button>
              );
            })}
          </div>

          <span
            key={`place-${current.id}`}
            className="animate-panel-swap inline-flex flex-shrink-0 items-center whitespace-nowrap rounded-full border border-[#D6D0C4] bg-[#EAE5DA]/80 px-2.5 py-1 text-[11px] font-medium text-[#181715] sm:px-3 sm:text-xs"
          >
            {current.city}
          </span>
        </div>

        {/* Bottom Editorial Copy + Prev/Next Round Pills */}
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div key={current.id} className="animate-panel-swap max-w-xl">
            <h3 className="font-editorial text-[30px] leading-tight text-[#181715] sm:text-[34px]">
              {current.headline}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57534C] sm:text-[15px]">
              {current.caption}
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Previous era"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-all duration-150 hover:border-[#181715] active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Next era"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#181715] bg-[#181715] text-[#F4F1EA] transition-all duration-150 hover:bg-[#262421] active:scale-95 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
