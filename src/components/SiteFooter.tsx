import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FOOTER_LINK_GROUPS, INFO_PAGE_NAV } from '../lib/infoPageRoutes';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';

interface SiteFooterProps {
  activePage?: InfoPageId | null;
  onOpenInfoPage: (page: InfoPageId) => void;
  onEnterBooth?: () => void;
  onGoHome?: () => void;
}

const FRAME_CODES = ['01A', '02A', '03A'];
const FOCUS_SCALE_MARKS = [
  '0.7m',
  '1.0m',
  '1.5m',
  '2.0m',
  '3.0m',
  '5.0m',
  '10m',
  '∞',
];
const SPROCKET_PITCH_PX = 44;
const FOCUS_MARK_PITCH_PX = 68;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Compact darkroom editorial footer pairing a scroll-velocity-reactive horizontal
 * 35mm filmstrip marquee of KOMA Booth with a live Leica rangefinder focus-pull
 * animation: scrolling (even at the very bottom of the page) winds the film reel,
 * glides the distance scale under the vermilion needle, splits the amber/vermilion
 * rangefinder ghosts with soft optical blur, and racks cleanly back into sharp focus
 * as momentum settles.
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
  const ghostAmberTrackRef = useRef<HTMLDivElement | null>(null);
  const ghostRedTrackRef = useRef<HTMLDivElement | null>(null);
  const firstHalfRef = useRef<HTMLDivElement | null>(null);
  const topSprocketsRef = useRef<HTMLDivElement | null>(null);
  const bottomSprocketsRef = useRef<HTMLDivElement | null>(null);
  const bracketsRef = useRef<HTMLDivElement | null>(null);
  const focusScaleRef = useRef<HTMLDivElement | null>(null);
  const focusNotchRef = useRef<HTMLSpanElement | null>(null);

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
    const focusLoopWidth = FOCUS_SCALE_MARKS.length * FOCUS_MARK_PITCH_PX;
    let offsetX = 0;
    let direction = -1; // -1 glides left (scroll down), +1 glides right (scroll up)
    const baseSpeed = 28; // calm ambient 35mm reel drift (px/sec)
    let boostVelocity = 0; // inertial scroll-impulse velocity (px/sec)
    let smoothedSkew = 0;
    let smoothedDefocus = 0;
    let lastTime = performance.now();
    let currentScrollY = window.scrollY;
    let lastScrollY = currentScrollY;
    let lastDirectInputMs = 0;
    let lastTouchX: number | null = null;
    let lastTouchY: number | null = null;
    let rafId = 0;
    let inView = false;
    let lastFilterCss = 'none';

    // Cached layout geometry — updated only on resize/RO, NEVER inside rAF ticks
    let footerTop = 0;
    let footerHeight = 320;
    let viewportH = window.innerHeight || 800;
    let docHeight = document.documentElement.scrollHeight;

    const measureGeometry = () => {
      viewportH = window.innerHeight || 800;
      docHeight = document.documentElement.scrollHeight;
      const rect = footerEl.getBoundingClientRect();
      footerTop = rect.top + window.scrollY;
      footerHeight = Math.max(120, rect.height);
      const measuredHalf = firstHalfEl.getBoundingClientRect().width;
      if (measuredHalf > 100) {
        halfWidth = measuredHalf;
      }
    };

    measureGeometry();

    const getFooterVisibilityDefocus = (): number => {
      const rectTop = footerTop - currentScrollY;
      const entered = viewportH - rectTop;
      if (entered <= 0) return 1;
      const revealSpan = Math.max(120, Math.min(footerHeight * 0.85, viewportH * 0.55));
      if (currentScrollY + viewportH >= docHeight - 6) return 0;
      return clamp(1 - entered / revealSpan, 0, 1);
    };

    const startLoop = () => {
      if (!inView || document.hidden || rafId !== 0) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const addImpulse = (delta: number) => {
      if (delta === 0) return;
      const dir = delta > 0 ? -1 : 1;
      direction = dir;
      const impulse = Math.min(260, Math.abs(delta) * 2.9);
      boostVelocity = clamp(boostVelocity + dir * impulse, -1350, 1350);
    };

    const onWheel = (e: WheelEvent) => {
      if (!inView) return;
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
      const dy = lastTouchY - currY;
      const dx = lastTouchX - currX;
      lastTouchX = currX;
      lastTouchY = currY;

      if (!inView) return;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(delta) > 0.5) {
        lastDirectInputMs = performance.now();
        addImpulse(delta * 2.0);
      }
    };

    const onTouchEnd = () => {
      lastTouchX = null;
      lastTouchY = null;
    };

    const onScroll = () => {
      currentScrollY = window.scrollY;
      const dy = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;
      if (performance.now() - lastDirectInputMs < 40) return;
      if (inView && Math.abs(dy) > 0.5) {
        addImpulse(dy * 1.5);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          inView = Boolean(entry?.isIntersecting);
          if (inView) {
            measureGeometry();
            startLoop();
          } else {
            stopLoop();
          }
        },
        { rootMargin: '120px 0px', threshold: 0 },
      );
      io.observe(footerEl);
    } else {
      inView = true;
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measureGeometry);
      resizeObserver.observe(firstHalfEl);
      resizeObserver.observe(footerEl);
      resizeObserver.observe(document.documentElement);
    } else {
      window.addEventListener('resize', measureGeometry);
    }

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Frame-rate-independent exponential damping
      boostVelocity *= Math.exp(-dt * 3.4);
      if (Math.abs(boostVelocity) < 0.5) boostVelocity = 0;

      const totalVelocity = direction * baseSpeed + boostVelocity;
      offsetX += totalVelocity * dt;

      // Seamless infinite horizontal loop wrap
      while (offsetX <= -halfWidth) offsetX += halfWidth;
      while (offsetX > 0) offsetX -= halfWidth;

      // Combine entry focus-reveal defocus + live scroll-burst velocity defocus
      const velocityDefocus = clamp(Math.abs(boostVelocity) / 420, 0, 1);
      const entryDefocus = getFooterVisibilityDefocus();
      const targetDefocus = Math.max(velocityDefocus, entryDefocus);
      smoothedDefocus +=
        (targetDefocus - smoothedDefocus) * Math.min(1, dt * 11);

      // Subtle kinetic film-reel slant proportional to burst speed
      const targetSkew = clamp(boostVelocity * 0.007, -6.5, 6.5);
      smoothedSkew += (targetSkew - smoothedSkew) * Math.min(1, dt * 14);

      // 1. Primary wordmark track (racks softly into tack-sharp 0px focus as speed settles)
      const blurPx = smoothedDefocus * 3.2;
      trackEl.style.transform = `translate3d(${offsetX.toFixed(
        2,
      )}px, 0, 0) skewX(${smoothedSkew.toFixed(2)}deg)`;
      const nextFilterCss =
        blurPx < 0.08 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
      if (nextFilterCss !== lastFilterCss) {
        lastFilterCss = nextFilterCss;
        trackEl.style.filter = nextFilterCss;
      }

      // 2. Dual Leica rangefinder split-image ghost tracks (amber + vermilion)
      const splitPx = smoothedDefocus * 26;
      const splitY = smoothedDefocus * 5;
      const ghostOpacity = smoothedDefocus * 0.52;
      const dirSign = boostVelocity === 0 ? direction : Math.sign(boostVelocity);

      if (ghostAmberTrackRef.current) {
        ghostAmberTrackRef.current.style.transform = `translate3d(${(
          offsetX -
          dirSign * splitPx
        ).toFixed(2)}px, ${(-splitY).toFixed(2)}px, 0) skewX(${smoothedSkew.toFixed(
          2,
        )}deg)`;
        ghostAmberTrackRef.current.style.opacity =
          ghostOpacity < 0.01 ? '0' : ghostOpacity.toFixed(3);
      }

      if (ghostRedTrackRef.current) {
        ghostRedTrackRef.current.style.transform = `translate3d(${(
          offsetX +
          dirSign * splitPx
        ).toFixed(2)}px, ${splitY.toFixed(2)}px, 0) skewX(${smoothedSkew.toFixed(
          2,
        )}deg)`;
        ghostRedTrackRef.current.style.opacity =
          ghostOpacity < 0.01 ? '0' : (ghostOpacity * 0.92).toFixed(3);
      }

      // 3. Synchronized 35mm film sprocket wrap
      let sprocketX = offsetX % SPROCKET_PITCH_PX;
      if (sprocketX > 0) sprocketX -= SPROCKET_PITCH_PX;
      const sprocketTransform = `translate3d(${sprocketX.toFixed(2)}px, 0, 0)`;
      if (topSprocketsRef.current) {
        topSprocketsRef.current.style.transform = sprocketTransform;
      }
      if (bottomSprocketsRef.current) {
        bottomSprocketsRef.current.style.transform = sprocketTransform;
      }

      // 4. Leica lens distance scale gliding in lockstep under center vermilion needle
      if (focusScaleRef.current) {
        let scaleX = (offsetX * 0.55) % focusLoopWidth;
        if (scaleX > 0) scaleX -= focusLoopWidth;
        focusScaleRef.current.style.transform = `translate3d(${scaleX.toFixed(
          2,
        )}px, 0, 0)`;
      }

      // 5. Corner L-brackets tighten crisply into focus lock + telemetry status flips
      const focusLock = 1 - smoothedDefocus;
      if (bracketsRef.current) {
        const bScale = 1 + smoothedDefocus * 0.032;
        bracketsRef.current.style.opacity = (0.28 + focusLock * 0.52).toFixed(
          3,
        );
        bracketsRef.current.style.transform = `scale(${bScale.toFixed(4)})`;
      }

      if (focusNotchRef.current) {
        focusNotchRef.current.style.opacity = (0.4 + focusLock * 0.6).toFixed(
          3,
        );
        focusNotchRef.current.style.transform = `scaleX(${(
          0.65 +
          focusLock * 0.55
        ).toFixed(3)})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureGeometry);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      io?.disconnect();
      resizeObserver?.disconnect();
      stopLoop();
    };
  }, [activePage]);

  const renderTrackHalf = (prefix: string, ghostColorClass?: string) => (
    <div className="flex flex-shrink-0 items-center">
      {FRAME_CODES.map((code) => (
        <div
          key={`${prefix}-${code}`}
          className="flex flex-shrink-0 items-center"
        >
          <span
            className={`whitespace-nowrap px-5 font-editorial text-[76px] leading-[0.94] tracking-[0.005em] sm:px-8 sm:text-[128px] lg:px-10 lg:text-[164px] ${
              ghostColorClass ?? 'text-[#F4F1EA]'
            }`}
          >
            KOMA <span className="italic">Booth</span>
          </span>
          <span
            aria-hidden="true"
            className={`flex flex-col items-center gap-1.5 px-2 sm:px-3 ${
              ghostColorClass ? 'opacity-0' : ''
            }`}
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
    <div className="relative py-5 sm:py-6">
      <div
        className="relative overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(90deg, transparent 0%, black 7%, black 93%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, black 7%, black 93%, transparent 100%)',
        }}
      >
        {/* Top Synchronized 35mm Sprocket Track */}
        <div aria-hidden="true" className="mb-3 overflow-hidden sm:mb-4">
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

        {/* Framed Viewfinder Gate + Horizontal Rangefinder Wordmark */}
        {reducedMotion ? (
          <div className="py-2 text-center font-editorial text-[68px] leading-[0.94] text-[#F4F1EA] sm:text-[128px] lg:text-[164px]">
            KOMA <span className="italic">Booth</span>
          </div>
        ) : (
          <div className="relative py-3 sm:py-4">
            {/* Viewfinder Corner L-Brackets (tighten smoothly onto focus lock) */}
            <div
              ref={bracketsRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1 inset-y-0.5 z-10 will-change-transform sm:inset-x-2"
            >
              <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t border-l border-[#F4F1EA]/45" />
              <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t border-r border-[#F4F1EA]/45" />
              <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[#F4F1EA]/45" />
              <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-[#F4F1EA]/45" />
            </div>

            <div className="relative overflow-hidden py-1">
              {/* Leica Rangefinder Split-Image Amber Ghost Track */}
              <div
                ref={ghostAmberTrackRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-1 left-0 flex w-max select-none items-center will-change-transform"
                style={{ opacity: 0 }}
              >
                <div className="flex flex-shrink-0 items-center">
                  {renderTrackHalf('ga1', 'text-[#E5C478]')}
                </div>
                <div className="flex flex-shrink-0 items-center">
                  {renderTrackHalf('ga2', 'text-[#E5C478]')}
                </div>
              </div>

              {/* Leica Rangefinder Split-Image Vermilion Ghost Track */}
              <div
                ref={ghostRedTrackRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-1 left-0 flex w-max select-none items-center will-change-transform"
                style={{ opacity: 0 }}
              >
                <div className="flex flex-shrink-0 items-center">
                  {renderTrackHalf('gr1', 'text-[#D9381E]')}
                </div>
                <div className="flex flex-shrink-0 items-center">
                  {renderTrackHalf('gr2', 'text-[#D9381E]')}
                </div>
              </div>

              {/* Crisp Primary 35mm Wordmark Track */}
              <div
                ref={trackRef}
                aria-label="KOMA Booth"
                className="relative flex w-max select-none items-center will-change-transform"
              >
                <div
                  ref={firstHalfRef}
                  className="flex flex-shrink-0 items-center"
                >
                  {renderTrackHalf('a')}
                </div>
                <div
                  aria-hidden="true"
                  className="flex flex-shrink-0 items-center"
                >
                  {renderTrackHalf('b')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Synchronized 35mm Sprocket Track */}
        <div aria-hidden="true" className="mt-3 overflow-hidden sm:mt-4">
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
      </div>

      {/* Compact Leica Focus Distance Ring Gliding Under Vermilion Center Needle */}
      {!reducedMotion && (
        <div aria-hidden="true" className="mt-3.5 flex flex-col items-center">
          <span
            ref={focusNotchRef}
            className="mb-1 block h-[2px] w-9 rounded-full bg-[#D9381E] will-change-transform"
            style={{ opacity: 0.95 }}
          />
          <div
            className="relative w-full max-w-md overflow-hidden"
            style={{
              maskImage:
                'linear-gradient(90deg, transparent 0%, black 14%, black 86%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, black 14%, black 86%, transparent 100%)',
            }}
          >
            <div
              ref={focusScaleRef}
              className="flex w-max items-center font-mono text-[9.5px] tracking-[0.14em] text-[#9A948B] tabular-nums will-change-transform"
            >
              {[0, 1, 2].map((dup) => (
                <div key={dup} className="flex flex-shrink-0 items-center">
                  {FOCUS_SCALE_MARKS.map((mark) => (
                    <span
                      key={`${dup}-${mark}`}
                      className="flex flex-shrink-0 flex-col items-center gap-1"
                      style={{ width: `${FOCUS_MARK_PITCH_PX}px` }}
                    >
                      <span className="h-1.5 w-px bg-[#F4F1EA]/28" />
                      <span>{mark}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <footer
      ref={footerRef}
      className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]"
    >
      <div className="mx-auto w-full max-w-5xl px-5 pt-9 pb-6 sm:px-8 sm:pt-11 sm:pb-7">
        {/* Top Row: Open Booth Action + Clean 3-Column Studio Link Directory */}
        <div className="grid grid-cols-1 items-start gap-7 border-b border-[#F4F1EA]/12 pb-7 sm:gap-8 lg:grid-cols-12 lg:pb-9">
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
                <span>Open the booth</span>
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
                <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#A8A298]">
                  {group.heading}
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {group.pages.map((pageId) => {
                    const meta = INFO_PAGE_NAV[pageId];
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
                          className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
                            isActive
                              ? 'text-[#F4F1EA]'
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

        {/* Scroll-Reactive Horizontal 35mm Marquee + Leica Rangefinder Focus Pull */}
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
