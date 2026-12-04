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
  },
];

/**
 * Interactive visual 35mm filmstrip storytelling block for the Origin & Craft section.
 * Keeps copy concise and pairs each historical milestone with an era-graded photographic frame.
 */
export function HeritageShowcase() {
  const [activeIdx, setActiveIdx] = useState(3);
  const current = HERITAGE_ERAS[activeIdx];
  const eraTrackRef = useRef<HTMLDivElement | null>(null);
  const eraPillRect = useSlidingIndicator(eraTrackRef, current.id);

  const handleSelect = (idx: number) => {
    playToggleClick(false);
    setActiveIdx(idx);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
      {/* Top Concise Editorial Header + Interactive Era Pills */}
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
            In Japanese, <strong className="font-medium text-[#181715]">koma (コマ)</strong>{' '}
            means one frame on a roll of film. Tap any frame on the strip below
            to trace a century of self-portrait booths—rebuilt locally in your
            browser.
          </p>
        </div>
      </div>

      {/* Authentic 35mm Darkroom Filmstrip Visual Gallery */}
      <div className="mt-8 rounded-[6px] border border-[#181715] bg-[#161513] p-3 text-[#F4F1EA] shadow-[0_14px_32px_-12px_rgba(24,23,21,0.3)] sm:p-4">
        {/* Top 35mm Sprocket Perforation Track */}
        <div
          aria-hidden="true"
          className="mb-3 flex items-center justify-between gap-2 px-1"
        >
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="h-2.5 flex-1 rounded-[2px] bg-[#EAE5DA]/20"
            />
          ))}
        </div>

        {/* 4 Interactive Era Film Frames */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {HERITAGE_ERAS.map((era, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <button
                key={era.id}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`group relative overflow-hidden rounded-[2px] border text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-[#E5C478] ring-1 ring-[#E5C478]/80'
                    : 'border-[#F4F1EA]/15 opacity-70 hover:opacity-100 hover:border-[#F4F1EA]/40'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E0D0C]">
                  <img
                    src={era.photo}
                    alt={`${era.year} ${era.city} — ${era.headline}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    style={{ filter: era.cssFilter }}
                  />
                  {/* Subtle amber negative frame code */}
                  <span className="pointer-events-none absolute top-1.5 left-2 font-mono text-[9px] font-medium tracking-widest text-[#E5C478] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    {era.frameCode}
                  </span>
                </div>

                <div className="flex items-center justify-between bg-[#1D1B19] px-2.5 py-2">
                  <div>
                    <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#E5C478]">
                      {era.year}
                    </div>
                    <div className="text-xs font-medium text-[#F4F1EA]">
                      {era.city}
                    </div>
                  </div>
                  <span className="hidden font-mono text-[9px] uppercase tracking-wider text-[#A6A096] sm:inline">
                    {era.stockLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom 35mm Sprocket Perforation Track */}
        <div
          aria-hidden="true"
          className="mt-3 flex items-center justify-between gap-2 px-1"
        >
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="h-2.5 flex-1 rounded-[2px] bg-[#EAE5DA]/20"
            />
          ))}
        </div>
      </div>

      {/* Focused Editorial Era Card with Unified Sliding Pill Switcher & Prev/Next Controls */}
      <div className="mt-5 rounded-2xl border border-[#D6D0C4] bg-[#F4F1EA] p-5 shadow-[0_2px_0_rgba(24,23,21,0.06)] sm:p-6">
        {/* Top Row: Era Sliding Pill Switcher + Quiet Location/Frame Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6D0C4]/80 pb-4">
          <div
            ref={eraTrackRef}
            className="relative inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-1"
          >
            <SlidingPill rect={eraPillRect} className="bg-[#181715]" />
            {HERITAGE_ERAS.map((era, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={era.id}
                  type="button"
                  data-pill-key={era.id}
                  onClick={() => handleSelect(idx)}
                  className={`relative z-10 min-h-[30px] rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer sm:px-3.5 ${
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

          <div
            key={`meta-${current.id}`}
            className="animate-panel-swap inline-flex items-center gap-2"
          >
            <span className="inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA]/80 px-3 py-1 text-xs font-medium text-[#181715]">
              {current.city}
            </span>
            <span className="inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-2.5 py-1 font-mono text-[11px] font-medium text-[#57534C]">
              {current.frameCode}
            </span>
          </div>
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
              onClick={() =>
                handleSelect(
                  (activeIdx - 1 + HERITAGE_ERAS.length) % HERITAGE_ERAS.length,
                )
              }
              aria-label="Previous era"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-all duration-150 hover:border-[#181715] active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                handleSelect((activeIdx + 1) % HERITAGE_ERAS.length)
              }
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
