import { ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { FOOTER_LINK_GROUPS, INFO_PAGES } from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';

interface SiteFooterProps {
  activePage?: InfoPageId | null;
  onOpenInfoPage: (page: InfoPageId) => void;
  onEnterBooth?: () => void;
  onGoHome?: () => void;
}

const KOMA_CHARS = ['K', 'O', 'M', 'A'];
const BOOTH_CHARS = ['B', 'o', 'o', 't', 'h'];
const TOTAL_CHARS = KOMA_CHARS.length + BOOTH_CHARS.length;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

/**
 * Shared darkroom editorial footer featuring a clean studio link directory
 * above a scroll-driven 35mm film-advance & Leica rangefinder focus animation
 * on the monolithic KOMA Booth wordmark.
 */
export function SiteFooter({
  activePage = null,
  onOpenInfoPage,
  onEnterBooth,
  onGoHome,
}: SiteFooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const topSprocketsRef = useRef<HTMLDivElement | null>(null);
  const bottomSprocketsRef = useRef<HTMLDivElement | null>(null);
  const komaGroupRef = useRef<HTMLSpanElement | null>(null);
  const boothGroupRef = useRef<HTMLSpanElement | null>(null);
  const ghostKomaRef = useRef<HTMLSpanElement | null>(null);
  const ghostBoothRef = useRef<HTMLSpanElement | null>(null);
  const focusNotchRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const applyVisualProgress = (rawP: number) => {
      const p = clamp01(rawP);
      const eased = easeOutCubic(p);

      // 1. Subtle 35mm film sprocket advance tied to scroll direction
      const sprocketShift = -p * 56;
      if (topSprocketsRef.current) {
        topSprocketsRef.current.style.transform = `translate3d(${sprocketShift.toFixed(
          2,
        )}px, 0, 0)`;
      }
      if (bottomSprocketsRef.current) {
        bottomSprocketsRef.current.style.transform = `translate3d(${(
          sprocketShift * 0.85
        ).toFixed(2)}px, 0, 0)`;
      }

      // 2. Opposing split-image horizontal convergence ("KOMA" from left, "Booth" from right)
      const splitOffset = (1 - eased) * 26;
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

      // 3. Leica rangefinder secondary double-image patch that snaps into focus & dissolves at p -> 1
      const ghostShift = (1 - eased) * 34;
      const ghostOpacity = Math.sin(p * Math.PI) * 0.34 * (1 - p * 0.65);
      if (ghostKomaRef.current) {
        ghostKomaRef.current.style.transform = `translate3d(${ghostShift.toFixed(
          2,
        )}px, ${((1 - eased) * 10).toFixed(2)}px, 0)`;
        ghostKomaRef.current.style.opacity = ghostOpacity.toFixed(3);
      }
      if (ghostBoothRef.current) {
        ghostBoothRef.current.style.transform = `translate3d(${(-ghostShift).toFixed(
          2,
        )}px, ${((1 - eased) * -8).toFixed(2)}px, 0)`;
        ghostBoothRef.current.style.opacity = ghostOpacity.toFixed(3);
      }

      // 4. Staggered per-letter darkroom curtain rise out of crisp aperture mask
      for (let i = 0; i < TOTAL_CHARS; i++) {
        const el = charRefs.current[i];
        if (!el) continue;
        const start = (i / (TOTAL_CHARS - 1)) * 0.34;
        const span = 0.66;
        const localT = clamp01((p - start) / span);
        const charEased = easeOutCubic(localT);
        const yPct = (1 - charEased) * 105;
        const scale = 1 + (1 - charEased) * 0.06;
        const opacity = 0.12 + charEased * 0.88;
        el.style.transform = `translate3d(0, ${yPct.toFixed(
          2,
        )}%, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
      }

      // 5. Vermilion rangefinder center registration mark illuminates cleanly upon focus lock
      if (focusNotchRef.current) {
        const locked = clamp01((p - 0.72) / 0.28);
        focusNotchRef.current.style.opacity = (0.22 + locked * 0.78).toFixed(3);
        focusNotchRef.current.style.transform = `scaleX(${(
          0.35 +
          locked * 0.65
        ).toFixed(3)})`;
      }
    };

    if (prefersReducedMotion) {
      applyVisualProgress(1);
      return;
    }

    const computeTargetProgress = (): number => {
      const rect = footerEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const docHeight = document.documentElement.scrollHeight;
      const scrolledToBottom = window.scrollY + vh >= docHeight - 6;
      if (scrolledToBottom) return 1;

      const travel = Math.max(140, Math.min(rect.height * 0.92, vh * 0.62));
      const entered = vh - rect.top;
      return clamp01(entered / travel);
    };

    let currentP = computeTargetProgress();
    let targetP = currentP;
    let rafId = 0;

    applyVisualProgress(currentP);

    const animate = () => {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0015) {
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
  }, [activePage]);

  const wordmarkContent = (
    <div className="relative py-5 sm:py-7">
      {/* Advancing 35mm Film Sprocket Track (Top) */}
      <div
        aria-hidden="true"
        className="mb-4 overflow-hidden sm:mb-5"
      >
        <div
          ref={topSprocketsRef}
          className="flex w-[116%] items-center gap-4 will-change-transform sm:gap-6"
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 flex-1 rounded-[1.5px] bg-[#F4F1EA]/12 sm:h-2"
            />
          ))}
        </div>
      </div>

      {/* Monolithic Container-Scaled Rangefinder Wordmark */}
      <div
        className="relative overflow-hidden py-1"
        style={{ containerType: 'inline-size' }}
      >
        {/* Subtle Rangefinder Split-Image Focus Ghost Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center whitespace-nowrap font-editorial leading-[0.94] tracking-[0.005em]"
          style={{ fontSize: 'clamp(44px, 19.2cqw, 196px)' }}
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

        {/* Crisp Primary Aperture-Masked Letterpress Wordmark */}
        <div
          aria-label="KOMA Booth"
          className="relative flex select-none items-center justify-center whitespace-nowrap font-editorial leading-[0.94] tracking-[0.005em] text-[#F4F1EA]"
          style={{ fontSize: 'clamp(44px, 19.2cqw, 196px)' }}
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

      {/* Advancing 35mm Film Sprocket Track (Bottom) + Center Vermilion Focus Registration Mark */}
      <div
        aria-hidden="true"
        className="relative mt-4 overflow-hidden sm:mt-5"
      >
        <div
          ref={bottomSprocketsRef}
          className="flex w-[116%] items-center gap-4 will-change-transform sm:gap-6"
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 flex-1 rounded-[1.5px] bg-[#F4F1EA]/12 sm:h-2"
            />
          ))}
        </div>
        <div className="mt-3 flex justify-center">
          <span
            ref={focusNotchRef}
            className="block h-[2px] w-12 rounded-full bg-[#D9381E] will-change-transform"
            style={{ opacity: 0.25 }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <footer
      ref={footerRef}
      className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]"
    >
      <div className="mx-auto w-full max-w-5xl px-6 pt-10 pb-6 sm:pt-14 sm:pb-8 lg:px-8">
        {/* Clean Top Row: Open Booth Action + 3-Column Studio Link Directory */}
        <div className="grid grid-cols-1 items-start gap-8 border-b border-[#F4F1EA]/12 pb-8 sm:gap-10 lg:grid-cols-12 lg:pb-10">
          {onEnterBooth && (
            <div className="lg:col-span-4">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(false);
                  onEnterBooth();
                }}
                className="group tactile-btn inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#F4F1EA]/28 bg-transparent px-5 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#181715] cursor-pointer"
              >
                <span>Open the Booth</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          )}

          <nav
            aria-label="Footer navigation"
            className={`grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 ${
              onEnterBooth ? 'lg:col-span-8' : 'lg:col-span-12'
            }`}
          >
            {FOOTER_LINK_GROUPS.map((group) => (
              <div key={group.id}>
                <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8980]">
                  {group.heading}
                </h3>
                <ul className="mt-3 space-y-2.5">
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
                          className={`inline-flex items-center gap-2 text-sm transition-colors cursor-pointer ${
                            isActive
                              ? 'font-medium text-[#F4F1EA]'
                              : 'text-[#C4BEB4] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#D9381E]"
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

        {/* Scroll-Driven Rangefinder & 35mm Film-Advance Wordmark */}
        <div className="pt-4 sm:pt-6">
          {onGoHome ? (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Return to KOMA Booth home"
              className="block w-full cursor-pointer transition-opacity hover:opacity-90"
            >
              {wordmarkContent}
            </button>
          ) : (
            wordmarkContent
          )}
        </div>

        {/* Minimal Copyright Line */}
        <div className="mt-4 border-t border-[#F4F1EA]/12 pt-4 sm:mt-6">
          <p className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
            © {new Date().getFullYear()} KOMA BOOTH
          </p>
        </div>
      </div>
    </footer>
  );
}
