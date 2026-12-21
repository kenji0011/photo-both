import { Camera, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { DEMO_STICKER_SVGS, type DemoStickerId } from '../lib/demoStickers';
import { FILM_FILTERS } from '../lib/filters';
import { PAPER_FINISHES } from '../lib/finishes';
import {
  playShutterClick,
  playStickerPop,
  playToggleClick,
} from '../lib/sound';
import type { FilterId, PaperFinishId } from '../types/booth';
import { SlidingPill } from './SlidingIndicator';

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

const DEMO_THEMES: PaperFinishId[] = [
  'seoul-white',
  'edition-cinema',
  'season-christmas',
  'season-spring',
];

const DEMO_FILTERS: { id: FilterId; label: string }[] = [
  { id: 'raw', label: 'RAW' },
  { id: 'ilford-bw', label: 'B&W' },
  { id: 'kodak-gold', label: 'GOLD' },
];

const DEMO_POSES = [
  '/sample/pose-1.jpg',
  '/sample/pose-2.jpg',
  '/sample/pose-3.jpg',
  '/sample/pose-4.jpg',
];

const DEMO_STICKERS: {
  id: DemoStickerId;
  label: string;
  left: string;
  top: string;
  rot: number;
}[] = [
  { id: 'sparkle-star', label: 'Sparkle', left: '16%', top: '20%', rot: -10 },
  { id: 'heart-sketch', label: 'Heart', left: '84%', top: '24%', rot: 12 },
  { id: 'santa-hat', label: 'Santa', left: '52%', top: '17%', rot: -6 },
];

/**
 * Three tactile, matte-taped instant Polaroid prints showcasing the 3-step KOMA Booth
 * ritual—each housing a calm, hands-on micro-interaction right inside the photo window.
 */
export function RitualPolaroids() {
  // Polaroid 01 state: live photocard cardstock preview
  const [cardThemeId, setCardThemeId] = useState<PaperFinishId>('seoul-white');
  const cardFinish = PAPER_FINISHES[cardThemeId];

  // Polaroid 02 state: live film filter + interactive shutter snap
  const [demoFilterId, setDemoFilterId] = useState<FilterId>('kodak-gold');
  const [poseIdx, setPoseIdx] = useState(1);
  const [miniFlashKey, setMiniFlashKey] = useState(0);
  const demoFilter = FILM_FILTERS[demoFilterId];
  const filterPillRef = useRef<HTMLDivElement | null>(null);
  const filterPillRect = useSlidingIndicator(filterPillRef, demoFilterId);

  // Polaroid 03 state: interactive sticker toggles + live motion flipbook
  const [activeStickers, setActiveStickers] = useState<DemoStickerId[]>([
    'sparkle-star',
  ]);
  const [liveLoop, setLiveLoop] = useState(false);
  const [liveIdx, setLiveIdx] = useState(3);
  const [quartzDate] = useState(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `'${yy} ${mm} ${dd}`;
  });

  useEffect(() => {
    if (!liveLoop) return;
    const id = window.setInterval(() => {
      setLiveIdx((i) => (i + 1) % DEMO_POSES.length);
    }, 360);
    return () => window.clearInterval(id);
  }, [liveLoop]);

  const handleMiniSnap = () => {
    playShutterClick(false);
    setMiniFlashKey((k) => k + 1);
    setPoseIdx((i) => (i + 1) % DEMO_POSES.length);
  };

  const toggleDemoSticker = (id: DemoStickerId) => {
    setActiveStickers((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        playToggleClick(false);
        return prev.filter((s) => s !== id);
      }
      playStickerPop(false);
      return [...prev, id];
    });
  };

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
      {/* POLAROID 01 — PICK YOUR PHOTOCARD */}
      <article className="group relative mx-auto flex w-full max-w-[320px] flex-col items-center md:max-w-none">
        <div
          aria-hidden="true"
          className="matte-tape relative z-20 -mb-2.5 h-5 w-20 -rotate-2"
        />

        <div
          className="strip-paper-lift relative flex h-full w-full flex-col rounded-[3px] p-3.5 pb-6 transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:-rotate-1 md:group-hover:rotate-0 md:group-hover:-translate-y-1.5"
          style={{
            backgroundColor: cardFinish.paperHex,
            color: cardFinish.inkHex,
          }}
        >
          {/* Polaroid Photo Window */}
          <div
            className="relative aspect-[4/3] w-full overflow-hidden border bg-[#D8D1C4]"
            style={{ borderColor: cardFinish.photoBorderHex }}
          >
            <img
              src="/sample/pose-1.jpg"
              alt="Choose a classic or seasonal photocard"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />

            {/* Subtle thematic accent corner tag when testing a theme */}
            {cardFinish.editionStamp && (
              <span
                key={cardThemeId}
                className="animate-panel-swap pointer-events-none absolute top-2 left-2 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em]"
                style={{
                  backgroundColor: cardFinish.paperHex,
                  color: cardFinish.inkHex,
                }}
              >
                {cardFinish.shortLabel}
              </span>
            )}

            {/* Calm Floating Swatch Pill Bar */}
            <div className="absolute inset-x-0 bottom-2.5 flex justify-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F4F1EA]/25 bg-[#161513]/82 px-2.5 py-1.5">
                {DEMO_THEMES.map((id) => {
                  const preset = PAPER_FINISHES[id];
                  const selected = cardThemeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        playToggleClick(false, true);
                        setCardThemeId(id);
                      }}
                      aria-label={`Preview ${preset.label} cardstock`}
                      title={preset.label}
                      className={`relative h-5 w-5 rounded-full border transition-transform cursor-pointer after:absolute after:-inset-2 after:content-[''] hover:scale-110 active:scale-[0.97] ${
                        selected
                          ? 'scale-110 border-[#F4F1EA] ring-2 ring-[#F4F1EA]/60'
                          : 'border-[#F4F1EA]/40'
                      }`}
                      style={{ backgroundColor: preset.paperHex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Heavy Polaroid Bottom Chin Copy */}
          <div className="mt-4 flex flex-1 flex-col">
            <h3 className="font-editorial text-[28px] leading-tight">
              Pick your photocard
            </h3>
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: cardFinish.mutedInkHex }}
            >
              Browse studio classics, Cinema Ticket stubs, Midnight Film, and
              seasonal frames—previewing live with your camera before you shoot.
            </p>
          </div>
        </div>
      </article>

      {/* POLAROID 02 — POSE & CAPTURE */}
      <article className="group relative mx-auto flex w-full max-w-[320px] flex-col items-center md:max-w-none">
        <div
          aria-hidden="true"
          className="matte-tape relative z-20 -mb-2.5 h-5 w-20 rotate-1"
        />

        <div className="strip-paper-lift relative flex h-full w-full flex-col rounded-[3px] bg-[#FAF9F6] p-3.5 pb-6 text-[#181715] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:translate-y-2 md:rotate-[0.6deg] md:group-hover:translate-y-0.5 md:group-hover:rotate-0">
          {/* Polaroid Viewfinder Photo Window */}
          <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#181715]/12 bg-[#161513]">
            <img
              src={DEMO_POSES[poseIdx]}
              alt="Try a live film filter and shutter snap"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-all duration-200"
              style={{ filter: demoFilter.cssFilter }}
            />

            {demoFilter.previewTint && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                style={{ backgroundColor: demoFilter.previewTint }}
              />
            )}

            {/* Delicate viewfinder L-brackets */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5"
            >
              <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-[#F4F1EA]/70" />
              <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-[#F4F1EA]/70" />
              <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[#F4F1EA]/70" />
              <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-[#F4F1EA]/70" />
            </div>

            {/* Instant Mini Shutter Flash */}
            {miniFlashKey > 0 && (
              <div
                key={miniFlashKey}
                aria-hidden="true"
                className="animate-shutter-flash pointer-events-none absolute inset-0 bg-[#FAF9F6]"
              />
            )}

            {/* Calm Floating Film + Mini Shutter Bar with Sliding Filter Highlight */}
            <div className="absolute inset-x-0 bottom-2.5 flex justify-center">
              <div className="inline-flex items-center gap-1 rounded-full border border-[#F4F1EA]/25 bg-[#161513]/80 p-1">
                <div ref={filterPillRef} className="relative inline-flex items-center">
                  <SlidingPill rect={filterPillRect} className="bg-[#F4F1EA]" />
                  {DEMO_FILTERS.map((f) => {
                    const active = demoFilterId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-pill-key={f.id}
                        onClick={() => {
                          playToggleClick(false);
                          setDemoFilterId(f.id);
                        }}
                        className={`relative z-10 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition-colors duration-200 cursor-pointer ${
                          active
                            ? 'text-[#181715]'
                            : 'text-[#F4F1EA]/80 hover:text-[#F4F1EA]'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleMiniSnap}
                  aria-label="Test shutter snap"
                  title="Snap a pose"
                  className="relative ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#D9381E] text-[#FAF9F6] transition-transform after:absolute after:-inset-2 after:content-[''] hover:scale-105 active:scale-[0.97] cursor-pointer"
                >
                  <Camera className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Heavy Polaroid Bottom Chin Copy */}
          <div className="mt-4 flex flex-1 flex-col">
            <h3 className="font-editorial text-[28px] leading-tight text-[#181715]">
              Pose &amp; capture
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#57534C]">
              Snap 1 to 6 frames across 10 analog film stocks with countdowns,
              retakes, and an automatic 1.5-second live motion burst before
              every click.
            </p>
          </div>
        </div>
      </article>

      {/* POLAROID 03 — PRINT & SHARE */}
      <article className="group relative mx-auto flex w-full max-w-[320px] flex-col items-center md:max-w-none">
        <div
          aria-hidden="true"
          className="matte-tape relative z-20 -mb-2.5 h-5 w-20 rotate-2"
        />

        <div className="strip-paper-lift relative flex h-full w-full flex-col rounded-[3px] bg-[#FAF9F6] p-3.5 pb-6 text-[#181715] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform md:rotate-1 md:group-hover:rotate-0 md:group-hover:-translate-y-1.5">
          {/* Polaroid Print & Stickers Window */}
          <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#181715]/12 bg-[#D8D1C4]">
            <img
              src={DEMO_POSES[liveLoop ? liveIdx : 3]}
              alt="Decorate with stickers and export live strips"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />

            {/* Placed Interactive Demo Stickers */}
            {DEMO_STICKERS.map((s) => {
              if (!activeStickers.includes(s.id)) return null;
              return (
                <div
                  key={s.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(20,17,14,0.25)]"
                  style={{
                    left: s.left,
                    top: s.top,
                    transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
                  }}
                >
                  <div className="animate-sticker-pop">
                    <DemoStickerIcon stickerId={s.id} className="h-10 w-10" />
                  </div>
                </div>
              );
            })}

            {/* Quartz date stamp preview */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2 right-2.5 font-mono text-[10px] font-semibold tracking-wider text-[#F2622E] tabular-nums"
              style={{ textShadow: '0 1px 2px rgba(20,10,4,0.7)' }}
            >
              {quartzDate}
            </span>

            {/* Calm Floating Sticker & Live Motion Pill Bar */}
            <div className="absolute inset-x-0 bottom-2.5 flex justify-center">
              <div className="inline-flex items-center gap-1 rounded-full border border-[#F4F1EA]/25 bg-[#161513]/80 p-1">
                {DEMO_STICKERS.map((s) => {
                  const on = activeStickers.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleDemoSticker(s.id)}
                      aria-label={`Toggle ${s.label} sticker`}
                      title={`Toggle ${s.label} sticker`}
                      className={`relative inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors cursor-pointer after:absolute after:-inset-2 after:content-[''] active:scale-[0.97] ${
                        on
                          ? 'bg-[#F4F1EA]'
                          : 'bg-[#F4F1EA]/15 hover:bg-[#F4F1EA]/30'
                      }`}
                    >
                      <DemoStickerIcon stickerId={s.id} className="h-4 w-4" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(false);
                    setLiveLoop((v) => !v);
                  }}
                  className={`ml-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition-[colors,transform] active:scale-[0.97] cursor-pointer ${
                    liveLoop
                      ? 'bg-[#F4F1EA] text-[#181715]'
                      : 'text-[#F4F1EA]/85 hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                    <Pause
                      className={`icon-swap-layer col-start-1 row-start-1 h-2.5 w-2.5 ${
                        liveLoop ? 'is-active' : 'is-inactive'
                      }`}
                    />
                    <Play
                      className={`icon-swap-layer col-start-1 row-start-1 h-2.5 w-2.5 translate-x-[0.5px] ${
                        !liveLoop ? 'is-active' : 'is-inactive'
                      }`}
                    />
                  </span>
                  <span>LIVE</span>
                </button>
              </div>
            </div>
          </div>

          {/* Heavy Polaroid Bottom Chin Copy */}
          <div className="mt-4 flex flex-1 flex-col">
            <h3 className="font-editorial text-[28px] leading-tight text-[#181715]">
              Print &amp; share
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#57534C]">
              Drag stickers, zoom to inspect details, add captions and analog
              dates, then save crisp PNG strips, looping GIFs, or 9:16 Story
              clips.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
