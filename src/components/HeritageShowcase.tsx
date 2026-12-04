import { useState } from 'react';
import { playToggleClick } from '../lib/sound';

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
    photo: '/sample/pose-1.jpg',
    cssFilter: 'grayscale(1) contrast(1.28) sepia(0.14) brightness(0.98)',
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
    photo: '/sample/pose-2.jpg',
    cssFilter: 'contrast(1.14) saturate(0.88) hue-rotate(-6deg)',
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
    photo: '/sample/pose-3.jpg',
    cssFilter: 'brightness(1.09) contrast(0.92) saturate(0.94) sepia(0.06)',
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
    photo: '/sample/pose-4.jpg',
    cssFilter: 'contrast(1.06) saturate(1.14) sepia(0.16) brightness(1.03)',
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

      {/* Focused Single-Era Story Readout + Pill Switcher */}
      <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-[#F4F1EA] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534C]">
            <span>{current.year}</span>
            <span>·</span>
            <span>{current.city}</span>
            <span>·</span>
            <span>{current.stockLabel}</span>
          </div>
          <h3 className="mt-1 font-editorial text-2xl leading-snug text-[#181715]">
            {current.headline}
          </h3>
          <p className="mt-0.5 text-sm text-[#57534C]">{current.caption}</p>
        </div>

        <div className="inline-flex flex-shrink-0 items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-1">
          {HERITAGE_ERAS.map((era, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={era.id}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`min-h-[30px] rounded-full px-3 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#181715] text-[#F4F1EA]'
                    : 'text-[#57534C] hover:text-[#181715]'
                }`}
              >
                {era.year}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
