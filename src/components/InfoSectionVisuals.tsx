import { Download, Film, Share2, ShieldCheck, Smartphone } from 'lucide-react';
import { StickerSvg } from './StickerSvg';

/**
 * Miniature visual previews for the 5 steps on `#/how-to-guide` so users can
 * scan the full booth workflow visually without reading dense paragraphs.
 */
export function GuideStepVisual({ step }: { step: string }) {
  switch (step) {
    /* 01 — Choose your photocard */
    case '01':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[132px] items-center justify-center overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 px-4"
        >
          <div className="relative flex items-end justify-center gap-2.5">
            {/* Left card: Obsidian */}
            <div className="flex h-[88px] w-[58px] -rotate-6 flex-col justify-between rounded-[4px] border border-black/20 bg-[#141414] p-1.5 shadow-[0_8px_18px_-8px_rgba(24,23,21,0.45)]">
              <div className="grid flex-1 grid-rows-2 gap-1">
                <div className="overflow-hidden rounded-[1.5px]">
                  <img
                    src="/sample/pose-1.jpg"
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover grayscale"
                  />
                </div>
                <div className="overflow-hidden rounded-[1.5px]">
                  <img
                    src="/sample/pose-2.jpg"
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover grayscale"
                  />
                </div>
              </div>
              <span className="mt-1 text-center font-mono text-[6px] tracking-[0.08em] text-[#A09B92]">
                4-CUT
              </span>
            </div>

            {/* Center hero card: Seoul White */}
            <div className="z-10 flex h-[98px] w-[68px] flex-col justify-between rounded-[4px] border border-[#181715]/15 bg-[#FAF9F6] p-1.5 shadow-[0_12px_22px_-10px_rgba(24,23,21,0.4)]">
              <div className="flex-1 overflow-hidden rounded-[2px]">
                <img
                  src="/sample/pose-3.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="mt-1.5 text-center font-editorial text-[8px] italic text-[#181715]">
                Koma
              </span>
            </div>

            {/* Right card: Cinema Ticket */}
            <div className="flex h-[88px] w-[58px] rotate-6 flex-col justify-between rounded-[4px] border border-[#631418]/40 bg-[#FAF4E8] p-1.5 shadow-[0_8px_18px_-8px_rgba(99,20,24,0.35)]">
              <span className="text-center font-editorial text-[6.5px] italic text-[#631418]">
                Theater
              </span>
              <div className="my-1 flex-1 overflow-hidden rounded-[1.5px] border border-[#631418]/30">
                <img
                  src="/sample/pose-4.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="text-center font-mono text-[6px] tracking-[0.08em] text-[#631418]">
                CINEMA
              </span>
            </div>
          </div>
        </div>
      );

    /* 02 — Pose, filter & capture */
    case '02':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[132px] items-center justify-center gap-4 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          {/* Mini viewfinder */}
          <div className="relative h-[94px] w-[124px] overflow-hidden rounded-[8px] border border-[#F4F1EA]/18">
            <img
              src="/sample/pose-2.jpg"
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span className="absolute top-1.5 left-1.5 rounded-[2px] bg-[#161513]/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.08em] text-[#F4F1EA]">
              3s · LIVE
            </span>
            <span className="absolute right-1.5 bottom-1.5 rounded-[2px] bg-[#161513]/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.06em] text-[#E5C478]">
              KODAK GOLD
            </span>
          </div>

          {/* Concave red Leica shutter button */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#F4F1EA]/30 bg-[#22201D] p-1">
              <span className="h-full w-full rounded-full bg-[#D9381E] shadow-[inset_0_2px_4px_rgba(0,0,0,0.35)]" />
            </div>
            <span className="font-mono text-[8.5px] tracking-[0.1em] text-[#A8A298]">
              SHUTTER
            </span>
          </div>
        </div>
      );

    /* 03 — Customize at the print desk */
    case '03':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[132px] items-center justify-center gap-4 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 px-4"
        >
          {/* Emerging strip with stickers + quartz date */}
          <div className="relative flex h-[102px] w-[78px] flex-col justify-between rounded-[4px] border border-[#181715]/14 bg-[#FAF9F6] p-1.5 shadow-[0_10px_20px_-10px_rgba(24,23,21,0.35)]">
            <div className="relative h-[68px] w-full overflow-hidden rounded-[2px]">
              <img
                src="/sample/pose-1.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-1 bottom-1 font-mono text-[7px] font-semibold text-[#F06438] drop-shadow">
                &apos;26 12 31
              </span>
            </div>
            <span className="text-center font-editorial text-[8px] italic text-[#181715]">
              Best night
            </span>
            <span className="absolute -top-2 -right-2.5">
              <StickerSvg stickerId="sparkle-star" className="h-6 w-6" />
            </span>
            <span className="absolute bottom-5 -left-2.5">
              <StickerSvg stickerId="ribbon-bow" className="h-6 w-6" />
            </span>
          </div>

          <div className="flex flex-col gap-1.5 font-mono text-[9.5px] text-[#57534C]">
            <span className="rounded-[4px] border border-[#181715]/12 bg-[#FAF9F6] px-2 py-1 text-[#181715]">
              70 Stickers
            </span>
            <span className="rounded-[4px] border border-[#181715]/12 bg-[#FAF9F6] px-2 py-1">
              Date &amp; Note
            </span>
            <span className="rounded-[4px] border border-[#181715]/12 bg-[#FAF9F6] px-2 py-1">
              Grain &amp; Dust
            </span>
          </div>
        </div>
      );

    /* 04 — Duo Booth */
    case '04':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[132px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          <div className="flex items-center gap-1.5 rounded-[6px] bg-[#FAF9F6] p-1.5 shadow-[0_10px_20px_-10px_rgba(0,0,0,0.8)]">
            <div className="relative h-[66px] w-[76px] overflow-hidden rounded-[2px]">
              <img
                src="/sample/duo-you-2.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#161513]/75 px-1 py-0.5 font-mono text-[7px] text-[#FAF9F6]">
                HOST
              </span>
            </div>
            <div className="relative h-[66px] w-[76px] overflow-hidden rounded-[2px]">
              <img
                src="/sample/duo-friend-2.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#D9381E] px-1 py-0.5 font-mono text-[7px] text-[#FAF9F6]">
                YOUR TURN
              </span>
            </div>
          </div>
          <span className="font-mono text-[9.5px] tracking-[0.14em] text-[#E5C478] tabular-nums">
            CODE · 7X4-K9M
          </span>
        </div>
      );

    /* 05 — Export & share locally */
    case '05':
    default:
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[132px] items-center justify-center gap-2.5 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 px-4"
        >
          {[
            { icon: Download, label: 'PNG', sub: 'Full print' },
            { icon: Film, label: 'GIF', sub: 'Live loop' },
            { icon: Smartphone, label: '9:16', sub: 'Story clip' },
          ].map(({ icon: Icon, label, sub }) => (
            <div
              key={label}
              className="flex h-[84px] w-[72px] flex-col items-center justify-center gap-1 rounded-[10px] border border-[#181715]/12 bg-[#FAF9F6] shadow-[0_6px_14px_-8px_rgba(24,23,21,0.28)]"
            >
              <Icon className="h-4 w-4 text-[#181715]" strokeWidth={1.75} />
              <span className="font-mono text-[10.5px] font-semibold text-[#181715]">
                {label}
              </span>
              <span className="font-mono text-[8.5px] text-[#57534C]">
                {sub}
              </span>
            </div>
          ))}
        </div>
      );
  }
}

/**
 * Editorial visuals for the 3 chapters on `#/our-story` using real heritage
 * photography (`public/heritage/*`) and contact-sheet imagery.
 */
export function StoryChapterVisual({ index }: { index: string }) {
  if (index === '01') {
    return (
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-[16px] border border-[#181715]/12 bg-[#161513] p-3"
      >
        <div className="grid grid-cols-3 gap-2">
          {[
            { src: '/sample/pose-1.jpg', code: '01A' },
            { src: '/sample/pose-2.jpg', code: '02A' },
            { src: '/sample/pose-3.jpg', code: '03A' },
          ].map((frame) => (
            <div
              key={frame.code}
              className="relative aspect-[4/3] overflow-hidden rounded-[6px] border border-[#F4F1EA]/14"
            >
              <img
                src={frame.src}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#161513]/78 px-1.5 py-0.5 font-mono text-[8.5px] tracking-[0.1em] text-[#E5C478]">
                {frame.code}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[9.5px] tracking-[0.12em] text-[#A8A298]">
          <span>KOMA (コマ) · 35MM FRAME</span>
          <span>SAFETY FILM</span>
        </div>
      </div>
    );
  }

  if (index === '02') {
    return (
      <div
        aria-hidden="true"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {[
          { src: '/heritage/era-1925.jpg', year: '1925', place: 'New York' },
          { src: '/heritage/era-1990s.jpg', year: '1990s', place: 'Tokyo' },
          { src: '/heritage/era-2020s.jpg', year: '2020s', place: 'Seoul' },
          { src: '/heritage/era-today.jpg', year: 'Today', place: 'Browser' },
        ].map((era) => (
          <div
            key={era.year}
            className="overflow-hidden rounded-[12px] border border-[#181715]/10 bg-[#F4F1EA]"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#161513]">
              <img
                src={era.src}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-baseline justify-between px-2.5 py-1.5">
              <span className="font-mono text-[10px] font-semibold text-[#181715]">
                {era.year}
              </span>
              <span className="font-mono text-[9px] text-[#57534C]">
                {era.place}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-3 gap-2.5"
    >
      {[
        { icon: ShieldCheck, stat: '100%', label: 'On-device' },
        { icon: Download, stat: 'Zero', label: 'Watermarks' },
        { icon: Share2, stat: 'No', label: 'Sign-up' },
      ].map(({ icon: Icon, stat, label }) => (
        <div
          key={label}
          className="flex flex-col items-start justify-between gap-2 rounded-[14px] border border-[#181715]/10 bg-[#F4F1EA] p-3.5"
        >
          <Icon className="h-4 w-4 text-[#D9381E]" strokeWidth={1.75} />
          <div>
            <div className="font-editorial text-[24px] leading-none text-[#181715]">
              {stat}
            </div>
            <div className="mt-1 font-mono text-[10px] tracking-[0.08em] text-[#57534C] uppercase">
              {label}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
