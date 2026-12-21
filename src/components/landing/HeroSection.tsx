import { useEffect, useRef, useState } from 'react';
import { computeNormalizedParallax } from '../../lib/landingScroll';
import { smoothScrollToElement } from '../../lib/smoothScroll';
import type { FilterId, PaperFinishId } from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { PolaroidIcon } from '../PolaroidIcon';
import { SampleStrip } from '../SampleStrip';

interface HeroSectionProps {
  onEnter: (preset?: { finish?: PaperFinishId; filter?: FilterId }) => void;
}

/**
 * Architectural Editorial Paper Hero featuring single-line Newsreader display
 * typography, subtle contact-sheet geometry, and a centered, scroll-parallax
 * live SampleStrip that cycles photocard finishes on click.
 */
export function HeroSection({ onEnter }: HeroSectionProps) {
  const [selectedFinish, setSelectedFinish] =
    useState<PaperFinishId>('seoul-white');
  const sectionRef = useRef<HTMLElement | null>(null);
  const stripLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || typeof window === 'undefined') return;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedQuery.matches) return;

    let rafId: number | null = null;

    const updateParallax = () => {
      rafId = null;
      const viewportH = window.innerHeight || 800;
      const rect = sectionEl.getBoundingClientRect();
      if (rect.bottom < -40 || rect.top > viewportH + 40) return;

      const progress = computeNormalizedParallax(
        rect.top,
        rect.height,
        viewportH,
      );

      if (stripLayerRef.current) {
        const yNum = progress * -14;
        stripLayerRef.current.style.transform =
          Math.abs(yNum) < 0.05 ? '' : `translate3d(0, ${yNum.toFixed(2)}px, 0)`;
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="landing-snap-stage relative overflow-x-clip bg-[#F4F1EA] pt-[60px]"
    >
      {/* Subtle masked architectural contact-sheet hairlines */}
      <div
        aria-hidden="true"
        className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-85"
        style={{
          maskImage:
            'radial-gradient(ellipse 78% 72% at 68% 46%, black 12%, transparent 82%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 72% at 68% 46%, black 12%, transparent 82%)',
        }}
      />

      <div className="relative mx-auto flex min-h-[calc(100dvh-60px)] w-full max-w-6xl flex-col items-center justify-center gap-10 px-5 py-8 sm:px-8 sm:py-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-8">
        {/* Left: Single-Line Editorial Display Lockup & Primary Actions */}
        <div className="flex w-full flex-col items-start text-left lg:col-span-7">
          <h1 className="animate-hero-rise whitespace-nowrap font-editorial text-[clamp(2.95rem,5.4vw,5.25rem)] leading-[0.92] font-normal tracking-[-0.028em] text-[#181715]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p
            className="animate-hero-rise mt-4 max-w-[430px] text-[15px] leading-[1.55] text-[#57534C] sm:mt-4.5 sm:text-base"
            style={{ animationDelay: '80ms' }}
          >
            Your own photo booth, right on your screen. Pick a classic or
            collector frame, shoot with 15 analog film stocks, and save crisp
            strips or Live clips privately on your device.
          </p>

          <div
            className="animate-hero-rise mt-7 flex w-full flex-wrap items-center justify-start gap-2.5 sm:w-auto sm:gap-3"
            style={{ animationDelay: '150ms' }}
          >
            <HoverTip text="Browse all 19 collector and studio photocards">
              <a
                href="#light-table"
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollToElement(document.getElementById('light-table'));
                }}
                className="tactile-btn inline-flex min-h-[50px] items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium tracking-[0.01em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[52px] sm:px-7 sm:text-[15px]"
              >
                <PolaroidIcon className="h-4 w-4 flex-shrink-0" />
                <span>Choose your photocard</span>
              </a>
            </HoverTip>

            <button
              type="button"
              onClick={() => {
                onEnter();
              }}
              className="tactile-btn inline-flex min-h-[50px] items-center justify-center whitespace-nowrap rounded-full border border-[#181715]/16 bg-[#EAE5DA]/85 px-6 text-sm font-medium text-[#181715] hover:border-[#181715]/55 hover:bg-[#EAE5DA] cursor-pointer sm:min-h-[52px] sm:px-7 sm:text-[15px]"
            >
              <span>Step inside</span>
            </button>
          </div>
        </div>

        {/* Right: Clean Centered Scroll-Parallax Live SampleStrip */}
        <div
          className="animate-hero-rise flex w-full items-center justify-center lg:col-span-5"
          style={{ animationDelay: '120ms' }}
        >
          <div ref={stripLayerRef}>
            <SampleStrip
              finishId={selectedFinish}
              onSelectFinish={setSelectedFinish}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
