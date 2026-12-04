import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FOOTER_LINK_GROUPS, INFO_PAGES } from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';

interface SiteFooterProps {
  activePage?: InfoPageId | null;
  onOpenInfoPage: (page: InfoPageId) => void;
  onEnterBooth?: () => void;
  onGoHome?: () => void;
}

const FRAME_CODES = ['01A', '02A', '03A'];
const SPROCKET_PITCH_PX = 44;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Compact darkroom editorial footer featuring a clean studio link directory
 * above a scroll-velocity-reactive horizontal 35mm filmstrip marquee of KOMA Booth.
 * Continues responding to mouse wheel and touch scroll impulses even after reaching
 * the very bottom of the page, accelerating smoothly and reversing with scroll direction.
 */
export function SiteFooter({
  activePage = null,
  onOpenInfoPage,
  onEnterBooth,
  onGoHome,
}: SiteFooterProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  const footerRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstHalfRef = useRef<HTMLDivElement | null>(null);
  const topSprocketsRef = useRef<HTMLDivElement | null>(null);
  const bottomSprocketsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const footerEl = footerRef.current;
    const trackEl = trackRef.current;
    const firstHalfEl = firstHalfRef.current;
    if (!footerEl || !trackEl || !firstHalfEl || typeof window === 'undefined') {
      return;
    }

    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    setReducedMotion(prefersReduced);
    if (prefersReduced) return;

    let halfWidth = Math.max(320, firstHalfEl.getBoundingClientRect().width);
    let offsetX = 0;
    let direction = -1; // -1 glides left (scroll down), +1 glides right (scroll up)
    const baseSpeed = 28; // gentle ambient darkroom reel drift (px/sec)
    let boostVelocity = 0; // inertial scroll-impulse velocity (px/sec)
    let smoothedSkew = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let lastDirectInputMs = 0;
    let lastTouchX: number | null = null;
    let lastTouchY: number | null = null;
    let rafId = 0;

    const isFooterVisible = (): boolean => {
      const rect = footerEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      return rect.top < vh + 120 && rect.bottom > -40;
    };

    const addImpulse = (delta: number) => {
      if (delta === 0) return;
      const dir = delta > 0 ? -1 : 1;
      direction = dir;
      const impulse = Math.min(240, Math.abs(delta) * 2.8);
      boostVelocity = clamp(boostVelocity + dir * impulse, -1350, 1350);
    };

    const onWheel = (e: WheelEvent) => {
      if (!isFooterVisible()) return;
      // Normalize line/page wheel modes cleanly to pixel-like impulses
      const unitScale = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 120 : 1;
      const primaryDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      lastDirectInputMs = performance.now();
      addImpulse(primaryDelta * unitScale);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0 || lastTouchY === null || lastTouchX === null) {
        return;
      }
      const currX = e.touches[0].clientX;
      const currY = e.touches[0].clientY;
      const dy = lastTouchY - currY; // positive when swiping up (scrolling down)
      const dx = lastTouchX - currX; // positive when swiping left
      lastTouchX = currX;
      lastTouchY = currY;

      if (!isFooterVisible()) return;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(delta) > 0.5) {
        lastDirectInputMs = performance.now();
        addImpulse(delta * 1.9);
      }
    };

    const onTouchEnd = () => {
      lastTouchX = null;
      lastTouchY = null;
    };

    const onScroll = () => {
      const nextY = window.scrollY;
      const dy = nextY - lastScrollY;
      lastScrollY = nextY;
      // Avoid double-counting when wheel/touchmove already delivered the impulse
      if (performance.now() - lastDirectInputMs < 40) return;
      if (isFooterVisible() && Math.abs(dy) > 0.5) {
        addImpulse(dy * 1.4);
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        const measured = firstHalfEl.getBoundingClientRect().width;
        if (measured > 100) {
          halfWidth = measured;
        }
      });
      resizeObserver.observe(firstHalfEl);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Frame-rate-independent exponential friction damping
      boostVelocity *= Math.exp(-dt * 3.8);
      if (Math.abs(boostVelocity) < 0.4) boostVelocity = 0;

      const totalVelocity = direction * baseSpeed + boostVelocity;
      offsetX += totalVelocity * dt;

      // Wrap seamlessly inside [-halfWidth, 0)
      while (offsetX <= -halfWidth) offsetX += halfWidth;
      while (offsetX > 0) offsetX -= halfWidth;

      // Subtle kinetic film-reel slant proportional to scroll burst velocity
      const targetSkew = clamp(boostVelocity * 0.0075, -7, 7);
      smoothedSkew += (targetSkew - smoothedSkew) * Math.min(1, dt * 14);

      trackEl.style.transform = `translate3d(${offsetX.toFixed(
        2,
      )}px, 0, 0) skewX(${smoothedSkew.toFixed(2)}deg)`;

      // Synchronized 35mm film sprocket wrap
      let sprocketX = offsetX % SPROCKET_PITCH_PX;
      if (sprocketX > 0) sprocketX -= SPROCKET_PITCH_PX;
      const sprocketTransform = `translate3d(${sprocketX.toFixed(2)}px, 0, 0)`;
      if (topSprocketsRef.current) {
        topSprocketsRef.current.style.transform = sprocketTransform;
      }
      if (bottomSprocketsRef.current) {
        bottomSprocketsRef.current.style.transform = sprocketTransform;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activePage]);

  const renderTrackHalf = (prefix: string) => (
    <div className="flex flex-shrink-0 items-center">
      {FRAME_CODES.map((code) => (
        <div
          key={`${prefix}-${code}`}
          className="flex flex-shrink-0 items-center"
        >
          <span className="whitespace-nowrap px-5 font-editorial text-[76px] leading-[0.94] tracking-[0.005em] text-[#F4F1EA] sm:px-8 sm:text-[128px] lg:px-10 lg:text-[168px]">
            KOMA <span className="italic">Booth</span>
          </span>
          <span
            aria-hidden="true"
            className="flex flex-col items-center gap-1.5 px-2 sm:px-3"
          >
            <span className="h-2 w-2 rounded-full bg-[#D9381E]" />
            <span className="font-mono text-[9px] tracking-[0.16em] text-[#8E8980] tabular-nums sm:text-[10px]">
              {code}
            </span>
          </span>
        </div>
      ))}
    </div>
  );

  const marqueeStrip = (
    <div className="relative overflow-hidden py-5 sm:py-7">
      {/* Top Synchronized 35mm Sprocket Track */}
      <div aria-hidden="true" className="mb-3.5 overflow-hidden sm:mb-4">
        <div
          ref={topSprocketsRef}
          className="flex w-[140%] items-center will-change-transform"
        >
          {Array.from({ length: 42 }).map((_, i) => (
            <span
              key={i}
              className="flex flex-shrink-0 justify-center"
              style={{ width: `${SPROCKET_PITCH_PX}px` }}
            >
              <span className="h-1.5 w-5 rounded-[1.5px] bg-[#F4F1EA]/15 sm:h-2 sm:w-6" />
            </span>
          ))}
        </div>
      </div>

      {/* Horizontal Scroll-Reactive 35mm Filmstrip Wordmark */}
      {reducedMotion ? (
        <div className="py-2 text-center font-editorial text-[68px] leading-[0.94] text-[#F4F1EA] sm:text-[128px] lg:text-[168px]">
          KOMA <span className="italic">Booth</span>
        </div>
      ) : (
        <div className="relative overflow-hidden py-1">
          <div
            ref={trackRef}
            aria-label="KOMA Booth"
            className="flex w-max select-none items-center will-change-transform"
          >
            <div ref={firstHalfRef} className="flex flex-shrink-0 items-center">
              {renderTrackHalf('a')}
            </div>
            <div aria-hidden="true" className="flex flex-shrink-0 items-center">
              {renderTrackHalf('b')}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Synchronized 35mm Sprocket Track */}
      <div aria-hidden="true" className="mt-3.5 overflow-hidden sm:mt-4">
        <div
          ref={bottomSprocketsRef}
          className="flex w-[140%] items-center will-change-transform"
        >
          {Array.from({ length: 42 }).map((_, i) => (
            <span
              key={i}
              className="flex flex-shrink-0 justify-center"
              style={{ width: `${SPROCKET_PITCH_PX}px` }}
            >
              <span className="h-1.5 w-5 rounded-[1.5px] bg-[#F4F1EA]/15 sm:h-2 sm:w-6" />
            </span>
          ))}
        </div>
      </div>

      {/* Soft Darkroom Edge Vignettes Covering Both Wordmark & Film Sprockets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#161513] to-transparent sm:w-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#161513] to-transparent sm:w-20"
      />
    </div>
  );

  return (
    <footer
      ref={footerRef}
      className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]"
    >
      <div className="mx-auto w-full max-w-5xl px-5 pt-10 pb-6 sm:px-8 sm:pt-12 sm:pb-8">
        {/* Top Row: Open Booth Action + Clean 3-Column Studio Link Directory */}
        <div className="grid grid-cols-1 items-start gap-7 border-b border-[#F4F1EA]/12 pb-8 sm:gap-8 lg:grid-cols-12 lg:pb-10">
          {onEnterBooth && (
            <div className="lg:col-span-4">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(false);
                  onEnterBooth();
                }}
                className="tactile-btn inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#F4F1EA]/28 bg-transparent px-4 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#181715] cursor-pointer sm:min-h-[42px] sm:px-5"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Open the Booth</span>
              </button>
            </div>
          )}

          <nav
            aria-label="Footer navigation"
            className={`grid grid-cols-3 gap-x-4 gap-y-5 sm:gap-x-6 ${
              onEnterBooth ? 'lg:col-span-8' : 'lg:col-span-12'
            }`}
          >
            {FOOTER_LINK_GROUPS.map((group) => (
              <div key={group.id}>
                <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8980]">
                  {group.heading}
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {group.pages.map((pageId) => {
                    const meta = INFO_PAGES[pageId];
                    const isActive = activePage === pageId;
                    return (
                      <li key={pageId}>
                        <a
                          href={meta.hash}
                          onClick={(e) => {
                            e.preventDefault();
                            playToggleClick(false);
                            onOpenInfoPage(pageId);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer sm:text-sm ${
                            isActive
                              ? 'font-medium text-[#F4F1EA]'
                              : 'text-[#C4BEB4] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#D9381E]"
                            />
                          )}
                          <span>{meta.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Scroll-Reactive Infinite Horizontal 35mm Wordmark Conveyor */}
        {onGoHome ? (
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Return to KOMA Booth home"
            className="block w-full cursor-pointer text-left transition-opacity hover:opacity-95"
          >
            {marqueeStrip}
          </button>
        ) : (
          marqueeStrip
        )}

        {/* Minimal Copyright Line */}
        <div className="border-t border-[#F4F1EA]/12 pt-4">
          <p className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
            © {new Date().getFullYear()} KOMA BOOTH
          </p>
        </div>
      </div>
    </footer>
  );
}
