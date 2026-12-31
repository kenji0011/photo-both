import { ArrowUpRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { BoothLaunchPreset } from './KioskEntrance';
import { SeasonalDepthOverlay } from './SeasonalDepthOverlay';

interface NewYearIntroOverlayProps {
  onDismiss: () => void;
  onTryNewYear: (preset: BoothLaunchPreset) => void;
}

const SAMPLE_STRIP_PHOTOS = [
  '/sample/pose-1.jpg',
  '/sample/pose-2.jpg',
  '/sample/pose-3.jpg',
  '/sample/pose-4.jpg',
];

/**
 * First-visit-only celebratory New Year 2027 showcase overlay that fans out the
 * new Midnight Gold New Year photocard alongside collector editions on arrival,
 * then persists a `localStorage` flag so it never repeats on future visits.
 */
export function NewYearIntroOverlay({
  onDismiss,
  onTryNewYear,
}: NewYearIntroOverlayProps) {
  const [closing, setClosing] = useState(false);
  useBodyScrollLock(true);

  const handleClose = (then?: () => void) => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      onDismiss();
      then?.();
    }, 220);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ny-intro-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0E1018]/82 px-4 py-6 backdrop-blur-md transition-opacity duration-220 ease-out ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`relative w-full max-w-[540px] overflow-hidden rounded-[28px] border border-[#F2CF7E]/25 bg-[#11131D] px-6 pt-7 pb-7 text-center text-[#F8F2E4] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] transition-transform duration-220 ease-out sm:px-9 sm:pt-9 sm:pb-8 ${
          closing ? 'scale-[0.97]' : 'scale-100'
        }`}
      >
        {/* Soft champagne-gold ambient radial sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 54% at 50% 28%, rgba(242, 207, 126, 0.16) 0%, transparent 72%)',
          }}
        />

        {/* Close button */}
        <button
          type="button"
          onClick={() => handleClose()}
          aria-label="Close New Year greeting"
          className="absolute top-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F8F2E4]/16 bg-[#1B1E2E] text-[#F8F2E4]/80 transition-colors hover:border-[#F2CF7E]/50 hover:text-[#F8F2E4] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        {/* Choreographed 3-Card Fan-Out Showcase */}
        <div
          aria-hidden="true"
          className="relative mx-auto flex h-[236px] w-full max-w-[330px] items-center justify-center sm:h-[268px]"
        >
          {/* Floating champagne gold sparkles */}
          <svg
            viewBox="0 0 24 24"
            className="animate-ny-spark pointer-events-none absolute top-3 left-6 h-4 w-4 text-[#F2CF7E]"
          >
            <path
              fill="currentColor"
              d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1 Z"
            />
          </svg>
          <svg
            viewBox="0 0 24 24"
            className="animate-ny-spark pointer-events-none absolute top-7 right-7 h-3 w-3 text-[#F8F2E4]"
            style={{ animationDelay: '700ms' }}
          >
            <path
              fill="currentColor"
              d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1 Z"
            />
          </svg>

          {/* Left fanned collector card: Cinema Ticket */}
          <div className="animate-ny-card-left absolute left-4 flex h-[196px] w-[72px] flex-col justify-between overflow-hidden rounded-[6px] border border-[#631418]/40 bg-[#FAF4E8] p-1.5 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.75)] sm:left-5 sm:h-[222px] sm:w-[82px]">
            <div className="grid flex-1 grid-rows-4 gap-1">
              {SAMPLE_STRIP_PHOTOS.map((src) => (
                <div
                  key={`l-${src}`}
                  className="overflow-hidden rounded-[1.5px] bg-[#161513]"
                >
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
            <span className="mt-1 block text-center font-editorial text-[6.5px] italic text-[#631418]">
              Cinema
            </span>
            <SeasonalDepthOverlay
              motif="cinema"
              canvasWidth={600}
              canvasHeight={1830}
              baseMargin={40}
            />
          </div>

          {/* Right fanned collector card: Spring Sakura */}
          <div className="animate-ny-card-right absolute right-4 flex h-[196px] w-[72px] flex-col justify-between overflow-hidden rounded-[6px] border border-[#D16C84]/35 bg-[#F6E7EA] p-1.5 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.75)] sm:right-5 sm:h-[222px] sm:w-[82px]">
            <div className="grid flex-1 grid-rows-4 gap-1">
              {SAMPLE_STRIP_PHOTOS.map((src) => (
                <div
                  key={`r-${src}`}
                  className="overflow-hidden rounded-[1.5px] bg-[#161513]"
                >
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
            <span className="mt-1 block text-center font-editorial text-[6.5px] italic text-[#3B252B]">
              Sakura
            </span>
            <SeasonalDepthOverlay
              motif="spring"
              canvasWidth={600}
              canvasHeight={1830}
              baseMargin={40}
            />
          </div>

          {/* Center Hero Card: New Year 2027 Midnight Gold */}
          <div className="animate-ny-card-center relative z-10 flex h-[222px] w-[84px] flex-col justify-between overflow-hidden rounded-[7px] border border-[#F2CF7E]/55 bg-[#11131D] p-2 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.9),0_0_0_1px_rgba(242,207,126,0.22)] sm:h-[252px] sm:w-[96px]">
            <div className="grid flex-1 grid-rows-4 gap-1 pt-1">
              {SAMPLE_STRIP_PHOTOS.map((src) => (
                <div
                  key={`c-${src}`}
                  className="overflow-hidden rounded-[2px] border border-[#F2CF7E]/25 bg-[#161513]"
                >
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
            <span className="mt-1.5 block text-center font-mono text-[6px] tracking-[0.12em] text-[#F2CF7E]">
              2027
            </span>
            <SeasonalDepthOverlay
              motif="newyear"
              canvasWidth={600}
              canvasHeight={1830}
              baseMargin={40}
            />
          </div>
        </div>

        {/* Editorial New Year Greeting Copy */}
        <div className="relative z-10 mt-5">
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold tracking-[0.16em] text-[#F2CF7E] uppercase">
            <span
              aria-hidden="true"
              className="inline-block h-px w-4 bg-[#F2CF7E]/70"
            />
            <span>Happy New Year · 2027</span>
            <span
              aria-hidden="true"
              className="inline-block h-px w-4 bg-[#F2CF7E]/70"
            />
          </div>

          <h2
            id="ny-intro-title"
            className="mt-2 font-editorial text-[32px] leading-[1.06] text-[#FAF9F6] sm:text-[38px]"
          >
            A new year, <span className="italic text-[#F2CF7E]">framed.</span>
          </h2>

          <p className="mx-auto mt-2.5 max-w-sm text-sm leading-[1.6] text-[#C7B58C]">
            Celebrate 2027 with our new Midnight Gold photocard edition — paired
            with 19 studio &amp; collector cards right in your browser.
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                handleClose(() =>
                  onTryNewYear({
                    finish: 'season-newyear',
                    filter: 'kodak-gold',
                  }),
                )
              }
              className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#F2CF7E] bg-[#F2CF7E] px-6 text-xs font-semibold text-[#11131D] hover:bg-[#F7DC9B] cursor-pointer sm:w-auto"
            >
              <span>Try New Year 2027 card</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => handleClose()}
              className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#F8F2E4]/20 bg-transparent px-5 text-xs font-medium text-[#F8F2E4] hover:border-[#F8F2E4]/45 hover:bg-[#F8F2E4]/8 cursor-pointer sm:w-auto"
            >
              <span>Explore KOMA Booth</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
