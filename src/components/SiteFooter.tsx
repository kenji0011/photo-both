import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FOOTER_LINK_GROUPS, INFO_PAGES } from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';

interface SiteFooterProps {
  activePage?: InfoPageId | null;
  headerVariant?: 'landing' | 'info';
  onOpenInfoPage: (page: InfoPageId) => void;
  onEnterBooth?: () => void;
  onGoHome?: () => void;
}

const KOMA_CHARS = ['K', 'O', 'M', 'A'];
const BOOTH_CHARS = ['B', 'o', 'o', 't', 'h'];
const TOTAL_CHARS = KOMA_CHARS.length + BOOTH_CHARS.length;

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

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Shared darkroom editorial footer with a pinned sticky scroll-runway finale:
 * reaching the footer pins the darkroom stage so continuing to scroll winds the
 * 35mm sprockets, glides the Leica distance scale across the focus mark, and
 * racks the split-image KOMA Booth wordmark smoothly into tack-sharp focus.
 */
export function SiteFooter({
  activePage = null,
  headerVariant = 'landing',
  onOpenInfoPage,
  onEnterBooth,
  onGoHome,
}: SiteFooterProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  const runwayRef = useRef<HTMLElement | null>(null);
  const topSprocketsRef = useRef<HTMLDivElement | null>(null);
  const bottomSprocketsRef = useRef<HTMLDivElement | null>(null);
  const wordmarkBlurRef = useRef<HTMLDivElement | null>(null);
  const komaGroupRef = useRef<HTMLSpanElement | null>(null);
  const boothGroupRef = useRef<HTMLSpanElement | null>(null);
  const ghostKomaRef = useRef<HTMLSpanElement | null>(null);
  const ghostBoothRef = useRef<HTMLSpanElement | null>(null);
  const bracketsRef = useRef<HTMLDivElement | null>(null);
  const focusScaleRef = useRef<HTMLDivElement | null>(null);
  const focusNotchRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const scrollCueRef = useRef<HTMLSpanElement | null>(null);
  const lockedCueRef = useRef<HTMLSpanElement | null>(null);
  const frameReadoutRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const runwayEl = runwayRef.current;
    if (!runwayEl || typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    setReducedMotion(prefersReduced);

    const applyVisualProgress = (rawP: number) => {
      const p = clamp01(rawP);
      const eased = easeOutCubic(p);
      const smooth = easeInOutQuad(p);

      // 1. 35mm film sprocket advance (240px smooth mechanical wind across the gate)
      const sprocketShift = -p * 220;
      if (topSprocketsRef.current) {
        topSprocketsRef.current.style.transform = `translate3d(${sprocketShift.toFixed(
          2,
        )}px, 0, 0)`;
      }
      if (bottomSprocketsRef.current) {
        bottomSprocketsRef.current.style.transform = `translate3d(${(
          sprocketShift * 0.92
        ).toFixed(2)}px, 0, 0)`;
      }

      // 2. Optical rack-focus sharpening (subtle 4px lens blur -> tack-sharp 0px)
      if (wordmarkBlurRef.current) {
        const blurPx = Math.max(0, (1 - smooth) * 3.8);
        wordmarkBlurRef.current.style.filter =
          blurPx < 0.08 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
      }

      // 3. Dramatic opposing split-horizontal convergence ("KOMA" <- -> "Booth")
      const splitOffset = (1 - eased) * 52;
      if (komaGroupRef.current) {
        komaGroupRef.current.style.transform = `translate3d(${(-splitOffset).toFixed(
          2,
        )}px, 0, 0)`;
      }
      if (boothGroupRef.current) {
        boothGroupRef.current.style.transform = `translate3d(${splitOffset.toFixed(
          2,
        )}px, 0, 0)`;
      }

      // 4. Leica rangefinder double-image amber & vermilion ghosts converging to dead-zero!
      const ghostShift = (1 - smooth) * 76;
      const ghostVertical = (1 - smooth) * 18;
      // Clearly visible throughout the focus pull, then snaps to 0 opacity right at focus lock
      const ghostOpacity =
        p < 0.05
          ? 0.34
          : Math.max(0, (1 - Math.pow(p, 1.35)) * 0.48);
      if (ghostKomaRef.current) {
        ghostKomaRef.current.style.transform = `translate3d(${ghostShift.toFixed(
          2,
        )}px, ${ghostVertical.toFixed(2)}px, 0)`;
        ghostKomaRef.current.style.opacity = ghostOpacity.toFixed(3);
      }
      if (ghostBoothRef.current) {
        ghostBoothRef.current.style.transform = `translate3d(${(-ghostShift).toFixed(
          2,
        )}px, ${(-ghostVertical * 0.85).toFixed(2)}px, 0)`;
        ghostBoothRef.current.style.opacity = ghostOpacity.toFixed(3);
      }

      // 5. Cascading per-letter darkroom rise + gentle settle rotation & scale
      for (let i = 0; i < TOTAL_CHARS; i++) {
        const el = charRefs.current[i];
        if (!el) continue;
        const start = (i / (TOTAL_CHARS - 1)) * 0.42;
        const span = 0.56;
        const localT = clamp01((p - start) / span);
        const charEased = easeOutCubic(localT);

        // Start visibly peeking/staggered so user immediately sees it's alive & ready to animate
        const yPct = (1 - charEased) * 86;
        const rotDeg = (1 - charEased) * (i % 2 === 0 ? -5.5 : 5.5);
        const scale = 1 + (1 - charEased) * 0.12;
        const opacity = 0.22 + charEased * 0.78;
        el.style.transform = `translate3d(0, ${yPct.toFixed(
          2,
        )}%, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
      }

      // 6. Leica lens focus distance ring gliding across the vermilion center needle
      if (focusScaleRef.current) {
        const ringShift = (0.5 - smooth) * 140;
        focusScaleRef.current.style.transform = `translate3d(${ringShift.toFixed(
          2,
        )}px, 0, 0)`;
      }

      // 7. Viewfinder corner L-brackets tighten cleanly onto the focused wordmark
      if (bracketsRef.current) {
        const lockT = clamp01((p - 0.35) / 0.65);
        const bracketScale = 1.07 - easeOutCubic(lockT) * 0.07;
        bracketsRef.current.style.opacity = (0.14 + lockT * 0.72).toFixed(3);
        bracketsRef.current.style.transform = `scale(${bracketScale.toFixed(
          4,
        )})`;
      }

      // 8. Center vermilion focus notch + scroll progress hairline + status label
      const isLocked = p >= 0.9;
      if (focusNotchRef.current) {
        const lockedGlow = clamp01((p - 0.75) / 0.25);
        focusNotchRef.current.style.opacity = (0.38 + lockedGlow * 0.62).toFixed(
          3,
        );
        focusNotchRef.current.style.transform = `scaleX(${(
          0.45 +
          lockedGlow * 0.85
        ).toFixed(3)})`;
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = isLocked ? '0' : '1';
      }
      if (lockedCueRef.current) {
        lockedCueRef.current.style.opacity = isLocked ? '1' : '0';
      }
      if (frameReadoutRef.current) {
        const frameNum = Math.min(4, Math.floor(p * 3.99) + 1);
        frameReadoutRef.current.textContent = `0${frameNum}A · 35MM`;
      }
    };

    if (prefersReduced) {
      applyVisualProgress(1);
      return;
    }

    const computeTargetProgress = (): number => {
      const rect = runwayEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const stickyOffset =
        headerVariant === 'info' ? 106 : window.innerWidth >= 768 ? 56 : 88;
      const stickyHeight = Math.max(360, vh - stickyOffset);
      const runwayTravel = Math.max(1, rect.height - stickyHeight);
      const scrolledIntoRunway = stickyOffset - rect.top;

      // Once user reaches the very bottom of the document, lock crisply to 1.0
      const docHeight = document.documentElement.scrollHeight;
      if (window.scrollY + vh >= docHeight - 4) return 1;

      return clamp01(scrolledIntoRunway / runwayTravel);
    };

    let currentP = computeTargetProgress();
    let targetP = currentP;
    let rafId = 0;

    applyVisualProgress(currentP);

    const animate = () => {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0012) {
        currentP = targetP;
        applyVisualProgress(currentP);
        rafId = 0;
        return;
      }
      currentP += diff * 0.14;
      applyVisualProgress(currentP);
      rafId = window.requestAnimationFrame(animate);
    };

    const scheduleUpdate = () => {
      targetP = computeTargetProgress();
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activePage, headerVariant]);

  const wordmarkStage = (
    <div className="relative w-full py-2 sm:py-4">
      {/* Subtle Optical Telemetry Header above Film Gate */}
      <div
        aria-hidden="true"
        className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8980] sm:mb-4"
      >
        <span ref={frameReadoutRef} className="tabular-nums">
          01A · 35MM
        </span>

        <div className="relative h-4 w-36 text-right">
          <span
            ref={scrollCueRef}
            className="absolute inset-0 flex items-center justify-end text-[#C4BEB4] transition-opacity duration-200"
          >
            Scroll to focus ↓
          </span>
          <span
            ref={lockedCueRef}
            className="absolute inset-0 flex items-center justify-end gap-1.5 text-[#F4F1EA] transition-opacity duration-200"
            style={{ opacity: 0 }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E]" />
            <span>In Focus</span>
          </span>
        </div>
      </div>

      {/* Advancing 35mm Film Sprocket Track (Top) */}
      <div aria-hidden="true" className="mb-4 overflow-hidden sm:mb-5">
        <div
          ref={topSprocketsRef}
          className="flex w-[145%] items-center gap-4 will-change-transform sm:gap-6"
        >
          {Array.from({ length: 30 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 flex-1 rounded-[1.5px] bg-[#F4F1EA]/14 sm:h-2"
            />
          ))}
        </div>
      </div>

      {/* Framed Rangefinder Aperture Stage */}
      <div className="relative px-3 py-4 sm:px-6 sm:py-6">
        {/* Corner L-Brackets that tighten smoothly onto focus lock */}
        <div
          ref={bracketsRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ opacity: 0.2 }}
        >
          <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-[#F4F1EA]/45" />
          <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-[#F4F1EA]/45" />
          <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[#F4F1EA]/45" />
          <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-[#F4F1EA]/45" />
        </div>

        {/* Monolithic Container-Scaled Rangefinder Wordmark */}
        <div
          className="relative overflow-hidden py-1"
          style={{ containerType: 'inline-size' }}
        >
          {/* Leica Rangefinder Split-Image Double-Ghost Layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex select-none items-center justify-center whitespace-nowrap font-editorial leading-[0.94] tracking-[0.005em]"
            style={{ fontSize: 'clamp(42px, 18.8cqw, 190px)' }}
          >
            <span
              ref={ghostKomaRef}
              className="inline-block text-[#E5C478] will-change-transform"
              style={{ opacity: 0 }}
            >
              KOMA
            </span>
            <span className="inline-block w-[0.22em]" />
            <span
              ref={ghostBoothRef}
              className="inline-block italic text-[#D9381E] will-change-transform"
              style={{ opacity: 0 }}
            >
              Booth
            </span>
          </div>

          {/* Primary Aperture-Masked Letterpress Wordmark (racks smoothly into focus) */}
          <div
            ref={wordmarkBlurRef}
            aria-label="KOMA Booth"
            className="relative flex select-none items-center justify-center whitespace-nowrap font-editorial leading-[0.94] tracking-[0.005em] text-[#F4F1EA]"
            style={{ fontSize: 'clamp(42px, 18.8cqw, 190px)' }}
          >
            <span
              ref={komaGroupRef}
              className="inline-flex will-change-transform"
            >
              {KOMA_CHARS.map((ch, i) => (
                <span
                  key={`koma-${i}`}
                  className="inline-block overflow-hidden pb-[0.06em]"
                >
                  <span
                    ref={(el) => {
                      charRefs.current[i] = el;
                    }}
                    className="inline-block will-change-transform"
                  >
                    {ch}
                  </span>
                </span>
              ))}
            </span>

            <span className="inline-block w-[0.22em]" aria-hidden="true" />

            <span
              ref={boothGroupRef}
              className="inline-flex italic will-change-transform"
            >
              {BOOTH_CHARS.map((ch, idx) => {
                const globalIdx = KOMA_CHARS.length + idx;
                const isLast = idx === BOOTH_CHARS.length - 1;
                return (
                  <span
                    key={`booth-${idx}`}
                    className={`inline-block overflow-hidden pb-[0.06em] pr-[0.06em] ${
                      isLast ? '' : '-mr-[0.06em]'
                    }`}
                  >
                    <span
                      ref={(el) => {
                        charRefs.current[globalIdx] = el;
                      }}
                      className="inline-block will-change-transform"
                    >
                      {ch}
                    </span>
                  </span>
                );
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Advancing 35mm Film Sprocket Track (Bottom) */}
      <div aria-hidden="true" className="mt-4 overflow-hidden sm:mt-5">
        <div
          ref={bottomSprocketsRef}
          className="flex w-[145%] items-center gap-4 will-change-transform sm:gap-6"
        >
          {Array.from({ length: 30 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 flex-1 rounded-[1.5px] bg-[#F4F1EA]/14 sm:h-2"
            />
          ))}
        </div>
      </div>

      {/* Leica Lens Distance Focus Scale + Center Vermilion Registration Needle */}
      <div aria-hidden="true" className="mt-4 flex flex-col items-center">
        <span
          ref={focusNotchRef}
          className="mb-1.5 block h-[2px] w-10 rounded-full bg-[#D9381E] will-change-transform"
          style={{ opacity: 0.45 }}
        />
        <div className="relative w-full max-w-md overflow-hidden">
          <div
            ref={focusScaleRef}
            className="flex items-center justify-center gap-7 font-mono text-[10px] tracking-[0.14em] text-[#7A756D] tabular-nums will-change-transform sm:gap-9"
          >
            {FOCUS_SCALE_MARKS.map((mark) => (
              <span key={mark} className="flex flex-col items-center gap-1">
                <span className="h-1.5 w-px bg-[#F4F1EA]/25" />
                <span>{mark}</span>
              </span>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-[#161513] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-[#161513] to-transparent" />
        </div>
      </div>
    </div>
  );

  return (
    <footer
      ref={runwayRef}
      className={`relative border-t border-[#181715] bg-[#161513] text-[#F4F1EA] overflow-x-clip ${
        reducedMotion ? '' : 'h-[210svh] sm:h-[220svh]'
      }`}
    >
      {/* Sticky Darkroom Stage — Pins When Reached So Users Can Scroll Through the Animation */}
      <div
        className={
          reducedMotion
            ? 'mx-auto flex w-full max-w-5xl flex-col justify-between px-6 pt-10 pb-6 sm:pt-14 sm:pb-8 lg:px-8'
            : headerVariant === 'info'
              ? 'sticky top-[106px] mx-auto flex h-[calc(100svh-106px)] min-h-[460px] w-full max-w-5xl flex-col justify-between overflow-hidden px-5 pt-6 pb-5 sm:px-8 md:pt-8 md:pb-7'
              : 'sticky top-[88px] mx-auto flex h-[calc(100svh-88px)] min-h-[480px] w-full max-w-5xl flex-col justify-between overflow-hidden px-5 pt-7 pb-5 sm:px-8 md:top-14 md:h-[calc(100svh-56px)] md:pt-10 md:pb-7'
        }
      >
        {/* Top Row: Open Booth Action + Clean 3-Column Studio Link Directory */}
        <div className="grid grid-cols-1 items-start gap-6 border-b border-[#F4F1EA]/12 pb-6 sm:gap-8 lg:grid-cols-12 lg:pb-8">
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

        {/* Center: Scroll-Driven Rangefinder & 35mm Film-Advance Wordmark Stage */}
        <div className="flex flex-1 items-center justify-center">
          {onGoHome ? (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Return to KOMA Booth home"
              className="block w-full cursor-pointer transition-opacity hover:opacity-95"
            >
              {wordmarkStage}
            </button>
          ) : (
            wordmarkStage
          )}
        </div>

        {/* Bottom Copyright Line + Subtle Scroll-Progress Focus Hairline */}
        <div className="relative border-t border-[#F4F1EA]/12 pt-3.5 sm:pt-4">
          <span
            ref={progressBarRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 block h-px w-full origin-left bg-[#D9381E]/75 will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
          <p className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
            © {new Date().getFullYear()} KOMA BOOTH
          </p>
        </div>
      </div>
    </footer>
  );
}
