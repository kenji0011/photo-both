import { useEffect, useRef, useState } from 'react';
import {
  HERO_PRELOAD_IMAGES,
  computeTargetStartupProgress,
  getStartupStageLabel,
  preloadImageWithTimeout,
  waitForFontsWithTimeout,
} from '../lib/startupPreloader';

interface StartupPrinterLoaderProps {
  onComplete: () => void;
}

const MIN_PRINT_DURATION_MS = 760;
const HARD_MAX_WAIT_MS = 3200;
const READY_HOLD_MS = 160;
const EXIT_FADE_MS = 320;

function formatTodayQuartzStamp(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `'${yy} ${mm} ${dd}`;
}

/**
 * Full-screen analog startup loader where a matte darkroom thermal printer
 * physically extrudes a miniature KOMA 4-cut photocard in lockstep with real
 * font and hero portrait loading progress (0% -> 100%).
 *
 * Drives all 60fps progress animations via direct DOM refs (zero per-frame React re-renders).
 */
export function StartupPrinterLoader({ onComplete }: StartupPrinterLoaderProps) {
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [quartzDate] = useState(formatTodayQuartzStamp);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const extrudeRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const percentRef = useRef<HTMLSpanElement | null>(null);
  const stageRef = useRef<HTMLSpanElement | null>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Lock background scroll cleanly while the startup screen is visible
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const minDuration = reducedMotion ? 140 : MIN_PRINT_DURATION_MS;
    const startTime = performance.now();

    const state = {
      domReady: document.readyState !== 'loading',
      fontsReady: false,
      imagesLoaded: 0,
      totalImages: HERO_PRELOAD_IMAGES.length,
      allReady: false,
    };
    const decodedFlags = HERO_PRELOAD_IMAGES.map(() => false);

    let displayProgress = reducedMotion ? 0.45 : 0.04;
    let finishing = false;
    let rafId: number | null = null;
    let holdTimer: number | null = null;
    let exitTimer: number | null = null;
    let lastPercent = -1;
    let lastStageLabel = '';

    const applyProgressToDom = (p: number) => {
      const extrudeTranslatePct = -100 + p * 100;
      if (extrudeRef.current) {
        extrudeRef.current.style.transform = `translate3d(0, ${extrudeTranslatePct.toFixed(2)}%, 0)`;
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const percent = Math.round(p * 100);
      if (percent !== lastPercent) {
        lastPercent = percent;
        if (percentRef.current) {
          percentRef.current.textContent = `${String(percent).padStart(2, '0')}%`;
        }
        if (containerRef.current) {
          containerRef.current.setAttribute(
            'aria-label',
            `Loading KOMA Booth: ${percent}%`,
          );
        }
        if (percent >= 100) {
          setIsReady(true);
        }
      }

      const stageLabel = getStartupStageLabel(p);
      if (stageLabel !== lastStageLabel) {
        lastStageLabel = stageLabel;
        if (stageRef.current) {
          stageRef.current.textContent = stageLabel;
        }
      }

      // GPU-composited opacity reveal only (zero CSS filter animation cost)
      for (let i = 0; i < HERO_PRELOAD_IMAGES.length; i++) {
        const imgEl = imgRefs.current[i];
        if (!imgEl) continue;
        const clearThreshold = (3 - i) * 0.21 + 0.08;
        const reveal = Math.max(0, Math.min(1, (p - clearThreshold) / 0.24));
        const targetOpacity = decodedFlags[i] ? 0.45 + reveal * 0.55 : 0.2;
        imgEl.style.opacity = targetOpacity.toFixed(3);
      }
    };

    const onDomReady = () => {
      state.domReady = true;
    };
    if (!state.domReady) {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    }

    const markAllReady = () => {
      state.domReady = true;
      state.fontsReady = true;
      state.imagesLoaded = state.totalImages;
      state.allReady = true;
    };

    // Hard safety cap so slow/offline networks can never stall startup
    const hardTimeoutId = window.setTimeout(markAllReady, HARD_MAX_WAIT_MS);

    // Real milestone 1: Web fonts (Newsreader, IBM Plex Sans, IBM Plex Mono)
    const fontsPromise = waitForFontsWithTimeout(1600).then(() => {
      if (cancelled) return;
      state.fontsReady = true;
    });

    // Real milestone 2: Preload & decode all 4 above-the-fold hero portraits
    const imagesPromise = Promise.all(
      HERO_PRELOAD_IMAGES.map((frame, idx) =>
        preloadImageWithTimeout(frame.src, 2000).then((ok) => {
          if (cancelled) return;
          state.imagesLoaded += 1;
          if (ok) {
            decodedFlags[idx] = true;
          }
        }),
      ),
    );

    void Promise.all([fontsPromise, imagesPromise]).then(() => {
      if (cancelled) return;
      state.allReady = true;
    });

    // Smooth thermal-printer stepper feed loop synced to real milestones
    let lastMs = startTime;
    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const elapsed = now - startTime;

      const rawTarget = computeTargetStartupProgress(state);

      // Gentle 4-beat thermal stepper cadence across minDuration (strictly forward-moving)
      const timeFrac = Math.min(1, elapsed / Math.max(1, minDuration));
      const stepperRipple = reducedMotion
        ? 0
        : -0.016 * Math.sin(timeFrac * Math.PI * 8) * (1 - timeFrac);
      const pacedCeiling = Math.min(1, Math.max(0.06, timeFrac + stepperRipple));

      const effectiveTarget =
        state.allReady && elapsed >= minDuration
          ? 1
          : Math.min(rawTarget, pacedCeiling);

      if (reducedMotion) {
        displayProgress = Math.max(displayProgress, effectiveTarget);
      } else {
        const alpha = 1 - Math.exp(-dt / 0.075);
        const nextVal = displayProgress + (effectiveTarget - displayProgress) * alpha;
        displayProgress = Math.max(displayProgress, Math.min(1, nextVal));
      }

      if (state.allReady && elapsed >= minDuration && displayProgress >= 0.992) {
        displayProgress = 1;
        applyProgressToDom(1);
        if (!finishing) {
          finishing = true;
          const holdMs = reducedMotion ? 60 : READY_HOLD_MS;
          const fadeMs = reducedMotion ? 100 : EXIT_FADE_MS;
          holdTimer = window.setTimeout(() => {
            if (cancelled) return;
            setIsExiting(true);
            exitTimer = window.setTimeout(() => {
              if (!cancelled) {
                onCompleteRef.current();
              }
            }, fadeMs);
          }, holdMs);
        }
        return;
      }

      applyProgressToDom(displayProgress);
      rafId = window.requestAnimationFrame(tick);
    };

    applyProgressToDom(displayProgress);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      document.removeEventListener('DOMContentLoaded', onDomReady);
      window.clearTimeout(hardTimeoutId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (exitTimer !== null) window.clearTimeout(exitTimer);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="polite"
      aria-label="Loading KOMA Booth: 06%"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F4F1EA] px-6 text-[#181715] transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting
          ? 'pointer-events-none -translate-y-2 opacity-0'
          : 'translate-y-0 opacity-100'
      }`}
    >
      {/* Subtle Brand Wordmark Above the Printer */}
      <div className="mb-6 text-center sm:mb-7">
        <p className="font-editorial text-[28px] leading-none text-[#181715] sm:text-[32px]">
          KOMA <span className="italic">Booth</span>
        </p>
      </div>

      {/* Physical 3-Layer KOMA Thermal Photocard Printer */}
      <div className="relative flex w-[252px] flex-col items-center sm:w-[272px]">
        {/* LAYER 3 (z-20, IN FRONT of emerging photocard): Clean Matte Darkroom Printer Hood */}
        <div
          aria-hidden="true"
          className={`relative z-20 w-full rounded-t-[10px] border-x border-t border-[#181715] bg-[#161513] px-4 pt-3 pb-2 shadow-[inset_0_1px_0_rgba(244,241,234,0.12)] ${
            !isReady ? 'animate-printer-hum' : ''
          }`}
        >
          {/* Warm Brass Index Bar + Recessed Upper Slot Lip */}
          <div className="flex flex-col items-center">
            <span
              className={`mb-1.5 h-[2px] w-7 rounded-full transition-colors duration-300 ${
                isReady ? 'bg-[#6FA46B]' : 'bg-[#E5C478]'
              }`}
            />
            <div className="flex w-full items-center justify-center gap-2">
              <span className="h-1.5 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
              <div
                className={`h-[1.5px] flex-1 rounded-full transition-colors duration-300 ${
                  isReady ? 'bg-[#6FA46B]/50' : 'bg-[#E5C478]/45'
                }`}
              />
              <span className="h-1.5 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
            </div>
          </div>

          {/* Upper-lip cast shadow directly onto the emerging photocard */}
          <div className="pointer-events-none absolute top-full left-1/2 h-3 w-[176px] -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent sm:w-[188px]" />
        </div>

        {/* Emerging Paper Chute Bay (Layer 1 Back Slot + Layer 2 Clipped Emerging Card) */}
        <div className="relative flex w-full justify-center">
          {/* LAYER 1 (z-0, BEHIND the emerging photocard): Recessed Exit Hole & Lower Chin */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 z-0 w-full -translate-x-1/2"
          >
            <div className="rounded-b-[11px] border-x border-b border-[#181715] bg-[#161513] px-3 pt-0 pb-2.5 shadow-[0_6px_14px_-4px_rgba(22,21,19,0.28),0_18px_32px_-12px_rgba(22,21,19,0.22)]">
              <div
                className={`mx-auto h-2.5 w-[176px] rounded-b-[3px] border-x border-b bg-[#040403] shadow-[inset_0_3px_6px_rgba(0,0,0,0.98)] transition-colors duration-300 sm:w-[188px] ${
                  isReady ? 'border-[#6FA46B]/45' : 'border-[#E5C478]/45'
                }`}
              />
            </div>
          </div>

          {/* LAYER 2 (z-10, CLIPPED FLUSH TO SLOT OPENING): Live Emerging 4-Cut Photocard */}
          <div className="relative z-10 w-full overflow-hidden pt-0.5 pb-6">
            <div
              ref={extrudeRef}
              className="mx-auto w-[144px] will-change-transform sm:w-[154px]"
              style={{ transform: 'translate3d(0, -96%, 0)' }}
            >
              <div className="strip-paper-lift rounded-b-[2px] bg-[#FAF9F6] p-2 pb-2.5 text-[#181715] sm:p-2.5 sm:pb-3">
                <div className="space-y-1.5">
                  {HERO_PRELOAD_IMAGES.map((frame, index) => (
                    <div key={frame.code} className="relative">
                      <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#181715]/14 bg-[#EAE5DA]">
                        <img
                          ref={(el) => {
                            imgRefs.current[index] = el;
                          }}
                          src={frame.src}
                          alt=""
                          aria-hidden="true"
                          width={800}
                          height={597}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover"
                          style={{ opacity: 0.2 }}
                        />
                        {index === 3 && (
                          <span
                            className="pointer-events-none absolute right-1 bottom-0.5 font-mono text-[7px] font-semibold tracking-wider text-[#F28C38] tabular-nums"
                            style={{ textShadow: '0 1px 2px rgba(20,10,4,0.65)' }}
                          >
                            {quartzDate}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex justify-end">
                        <span className="font-mono text-[6.5px] leading-none tracking-widest text-[#57534C] tabular-nums">
                          {frame.code}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-1.5 flex flex-col items-center border-t border-[#181715]/14 pt-1.5 text-center">
                  <span className="font-editorial text-sm italic leading-none text-[#181715]">
                    Koma Booth
                  </span>
                  <span className="mt-0.5 font-mono text-[6.5px] uppercase tracking-[0.14em] text-[#57534C]">
                    Seoul White
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Monospace Telemetry + Hairline Mechanical Feed Ruler */}
        <div className="mt-1 w-full">
          <div className="flex items-baseline justify-between gap-3">
            <span
              ref={stageRef}
              className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#57534C]"
            >
              WARMING PRINTER
            </span>
            <span
              ref={percentRef}
              className="font-mono text-xs font-semibold text-[#181715] tabular-nums"
            >
              06%
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[#D6D0C4]"
          >
            <div
              ref={barRef}
              className="h-full w-full origin-left bg-[#181715] will-change-transform"
              style={{ transform: 'scaleX(0.06)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
