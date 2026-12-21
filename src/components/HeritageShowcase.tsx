import { useCallback, useEffect, useRef, useState } from 'react';
import { modIndex } from '../lib/cylinderMath';
import {
  computeDescriptionFocus,
  computeFolioPose,
} from '../lib/heritageFolioMath';

interface HeritageEraFolio {
  id: string;
  year: string;
  city: string;
  issueNumber: string;
  stockLabel: string;
  photo: string;
  headline: string;
  caption: string;
  /** Subtle outer paper sleeve margin around the full-bleed cover photography */
  coverFrameBg: string;
  spineBg: string;
  spineInk: string;
  backBg: string;
  backInk: string;
  backMuted: string;
  pageEdgeBg: string;
  spotlightCss: string;
}

const HERITAGE_ERAS: HeritageEraFolio[] = [
  {
    id: '1925',
    year: '1925',
    city: 'New York',
    issueNumber: '01',
    stockLabel: 'Silver Halide B&W',
    photo: '/heritage/era-1925.jpg',
    headline: 'The Curtain Ritual Begins',
    caption:
      'Anatol Josepho patents the Photomaton on Broadway, bringing eight-minute chemical portrait strips to street corners.',
    coverFrameBg: '#ECE7DD',
    spineBg: '#E4DED2',
    spineInk: '#181715',
    backBg: '#E9E4DA',
    backInk: '#181715',
    backMuted: '#57534C',
    pageEdgeBg: '#DDD6C9',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(186, 162, 126, 0.34) 0%, rgba(164, 138, 102, 0.1) 48%, transparent 72%)',
  },
  {
    id: '1990s',
    year: '1990s',
    city: 'Tokyo',
    issueNumber: '02',
    stockLabel: '1998 Cam',
    photo: '/heritage/era-1990s.jpg',
    headline: 'Print-Club Keepsakes',
    caption:
      'Compact Tokyo booths turn playful multi-cut strips, candid poses, and pocket stickers into souvenirs traded among friends.',
    coverFrameBg: '#E6E4DD',
    spineBg: '#DFDDD5',
    spineInk: '#181715',
    backBg: '#E6E4DD',
    backInk: '#181715',
    backMuted: '#57534C',
    pageEdgeBg: '#D8D5CC',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(168, 188, 184, 0.34) 0%, rgba(92, 134, 130, 0.12) 48%, transparent 74%)',
  },
  {
    id: '2020s',
    year: '2020s',
    city: 'Seoul',
    issueNumber: '03',
    stockLabel: 'Seoul Soft',
    photo: '/heritage/era-2020s.jpg',
    headline: 'Minimalist 4-Cut Studios',
    caption:
      'Clean matte paper borders, airy pastel skin tones, and curated seasonal frames turn self-portrait rooms into everyday ritual.',
    coverFrameBg: '#F4EFE6',
    spineBg: '#EBE5DA',
    spineInk: '#181715',
    backBg: '#F0EBE2',
    backInk: '#181715',
    backMuted: '#57534C',
    pageEdgeBg: '#E2DBCE',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(226, 198, 166, 0.42) 0%, rgba(226, 198, 166, 0.12) 48%, transparent 72%)',
  },
  {
    id: 'today',
    year: 'Today',
    city: 'KOMA Booth',
    issueNumber: '04',
    stockLabel: 'Kodak Gold',
    photo: '/heritage/era-today.jpg',
    headline: 'Right Inside Your Browser',
    caption:
      'In Japanese, koma (コマ) means one exposed frame on 35mm film. We rebuilt the tactile darkroom ritual locally on your device—zero uploads.',
    coverFrameBg: '#F6F3EC',
    spineBg: '#EDE8DD',
    spineInk: '#181715',
    backBg: '#F1ECE3',
    backInk: '#181715',
    backMuted: '#57534C',
    pageEdgeBg: '#E3DDD0',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(228, 198, 134, 0.36) 0%, rgba(217, 56, 30, 0.08) 46%, transparent 72%)',
  },
];

const ERA_COUNT = HERITAGE_ERAS.length;
const INITIAL_SLOT = 3; // Today · KOMA Booth
const VISIBLE_OFFSETS = [-2, -1, 0, 1, 2] as const;

interface FolioDimensions {
  width: number;
  height: number;
  depth: number;
  spacing: number;
}

function getFolioDimensions(viewportWidth: number): FolioDimensions {
  if (viewportWidth >= 1440) {
    return {
      width: 378,
      height: 492,
      depth: 34,
      spacing: Math.round(viewportWidth * 0.46),
    };
  }
  if (viewportWidth >= 1024) {
    return {
      width: 336,
      height: 438,
      depth: 30,
      spacing: Math.round(viewportWidth * 0.47),
    };
  }
  if (viewportWidth >= 640) {
    return {
      width: 280,
      height: 366,
      depth: 26,
      spacing: Math.round(viewportWidth * 0.56),
    };
  }
  return {
    width: 244,
    height: 318,
    depth: 22,
    spacing: Math.round(viewportWidth * 0.74),
  };
}

/**
 * Full-screen (`100dvh`) modern 3D Editorial Monograph Showcase inspired by Atmos:
 * three museum-grade physical print volumes (front full-bleed cover, vertical
 * printed spine, minimalist archival back cover, layered paper edge) that turn
 * smoothly through 180° across their spine while the active era's description
 * fades cleanly in underneath.
 */
export function HeritageShowcase() {
  const [centerSlot, setCenterSlot] = useState<number>(INITIAL_SLOT);
  const [dims, setDims] = useState<FolioDimensions>(() =>
    getFolioDimensions(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
    ),
  );
  const [cursorStyle, setCursorStyle] = useState<'grab' | 'grabbing'>('grab');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const captionBoxRef = useRef<HTMLDivElement | null>(null);
  const slotElsRef = useRef<Record<number, HTMLDivElement | null>>({});

  const activeEraIdx = modIndex(centerSlot, ERA_COUNT);
  const current = HERITAGE_ERAS[activeEraIdx];

  const animRef = useRef({
    position: INITIAL_SLOT,
    targetPosition: INITIAL_SLOT,
    pointerYaw: 0,
    targetPointerYaw: 0,
    pointerPitch: 0,
    targetPointerPitch: 0,
    centerSlot: INITIAL_SLOT,
    inView: true,
    rafId: null as number | null,
    lastFrameMs: 0,
    reducedMotion: false,
    spacing: dims.spacing,
  });
  animRef.current.spacing = dims.spacing;

  const dragRef = useRef({
    pointerId: null as number | null,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    startPosition: INITIAL_SLOT,
    velocity: 0,
    isDragging: false,
    scrollLocked: false,
    hasMoved: false,
  });

  const wheelSnapTimerRef = useRef<number | null>(null);
  const wakeLoopRef = useRef<() => void>(() => {});

  const applyFrameStyles = useCallback(() => {
    const anim = animRef.current;
    const baseSlot = anim.centerSlot;
    const spacing = anim.spacing;

    for (const offset of VISIBLE_OFFSETS) {
      const virtualSlot = baseSlot + offset;
      const el = slotElsRef.current[virtualSlot];
      if (!el) continue;

      const d = virtualSlot - anim.position;
      const pose = computeFolioPose(d, spacing, anim.pointerYaw);
      const centerWeight = Math.max(0, 1 - Math.abs(d) * 1.4);
      const pitchDeg = anim.pointerPitch * centerWeight;

      el.style.transform = `translate3d(${pose.xPx.toFixed(1)}px, ${pose.yPx.toFixed(
        1,
      )}px, ${pose.zPx.toFixed(1)}px) rotateX(${pitchDeg.toFixed(
        2,
      )}deg) rotateY(${pose.rotateYDeg.toFixed(2)}deg) scale(${pose.scale.toFixed(
        4,
      )})`;
      el.style.visibility = pose.opacity > 0.5 ? 'visible' : 'hidden';
      el.style.zIndex = String(pose.zIndex);
      el.style.pointerEvents = pose.opacity > 0.5 ? 'auto' : 'none';

      // Explicit front/back culling toggle prevents Chromium Blink backface bleed past 90deg
      const showingBack = pose.rotateYDeg > 90;
      el.style.setProperty('--front-vis', showingBack ? 'hidden' : 'visible');
      el.style.setProperty('--back-vis', showingBack ? 'visible' : 'hidden');
    }

    // Smoothly fade the bottom editorial description in as each folio settles in center focus
    if (captionBoxRef.current) {
      const focus = anim.reducedMotion
        ? 1
        : computeDescriptionFocus(anim.position);
      const yOffset = (1 - focus) * 10;
      captionBoxRef.current.style.opacity = focus.toFixed(3);
      captionBoxRef.current.style.transform = `translate3d(0, ${yOffset.toFixed(
        2,
      )}px, 0)`;
    }
  }, []);

  useEffect(() => {
    applyFrameStyles();
  }, [applyFrameStyles, centerSlot, dims]);

  const stepBy = useCallback((deltaSlots: number) => {
    if (deltaSlots === 0) return;
    const anim = animRef.current;
    const nextSlot = Math.round(anim.targetPosition) + deltaSlots;
    anim.targetPosition = nextSlot;
    if (anim.reducedMotion) {
      anim.position = nextSlot;
      anim.centerSlot = nextSlot;
      setCenterSlot(nextSlot);
    }
    wakeLoopRef.current();
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof window === 'undefined') return;

    const anim = animRef.current;
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    anim.reducedMotion = reducedQuery.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      anim.reducedMotion = e.matches;
      if (e.matches) {
        anim.pointerYaw = 0;
        anim.targetPointerYaw = 0;
        anim.pointerPitch = 0;
        anim.targetPointerPitch = 0;
        anim.position = anim.targetPosition;
        wakeLoopRef.current();
      }
    };
    reducedQuery.addEventListener?.('change', onReducedChange);

    const onResize = () => {
      const next = getFolioDimensions(window.innerWidth);
      anim.spacing = next.spacing;
      setDims((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.spacing === next.spacing
          ? prev
          : next,
      );
      wakeLoopRef.current();
    };
    window.addEventListener('resize', onResize, { passive: true });

    const tick = (now: number) => {
      anim.rafId = null;
      if (!anim.inView || document.hidden) return;

      const dt =
        anim.lastFrameMs > 0
          ? Math.min(0.05, Math.max(0.001, (now - anim.lastFrameMs) / 1000))
          : 1 / 60;
      anim.lastFrameMs = now;

      const dragging = dragRef.current.isDragging;

      if (anim.reducedMotion) {
        anim.position = anim.targetPosition;
        anim.pointerYaw = 0;
        anim.pointerPitch = 0;
      } else {
        const posTau = dragging ? 0.045 : 0.165;
        const posAlpha = 1 - Math.exp(-dt / posTau);
        anim.position += (anim.targetPosition - anim.position) * posAlpha;

        const tiltAlpha = 1 - Math.exp(-dt / 0.16);
        anim.pointerYaw += (anim.targetPointerYaw - anim.pointerYaw) * tiltAlpha;
        anim.pointerPitch +=
          (anim.targetPointerPitch - anim.pointerPitch) * tiltAlpha;
      }

      const nearest = Math.round(anim.position);
      if (nearest !== anim.centerSlot) {
        anim.centerSlot = nearest;
        setCenterSlot(nearest);
      }

      applyFrameStyles();

      const settled =
        !dragging &&
        Math.abs(anim.targetPosition - anim.position) < 0.0006 &&
        Math.abs(anim.targetPointerYaw - anim.pointerYaw) < 0.01 &&
        Math.abs(anim.targetPointerPitch - anim.pointerPitch) < 0.01;

      if (settled) {
        anim.position = anim.targetPosition;
        anim.pointerYaw = anim.targetPointerYaw;
        anim.pointerPitch = anim.targetPointerPitch;
        applyFrameStyles();
        anim.lastFrameMs = 0;
        return;
      }

      anim.rafId = window.requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      if (!anim.inView || document.hidden) return;
      if (anim.rafId === null) {
        anim.lastFrameMs = 0;
        anim.rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wakeLoop;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        anim.inView = visible;
        if (visible) {
          wakeLoop();
        } else if (anim.rafId !== null) {
          window.cancelAnimationFrame(anim.rafId);
          anim.rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(stageEl);

    const onVisibility = () => {
      if (document.hidden) {
        if (anim.rafId !== null) {
          window.cancelAnimationFrame(anim.rafId);
          anim.rafId = null;
        }
      } else {
        wakeLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX <= 4 || absX < absY * 1.25) return;

      e.preventDefault();
      anim.targetPosition += e.deltaX / Math.max(280, anim.spacing * 0.9);
      wakeLoop();

      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
      wheelSnapTimerRef.current = window.setTimeout(() => {
        wheelSnapTimerRef.current = null;
        anim.targetPosition = Math.round(anim.targetPosition);
        wakeLoop();
      }, 150);
    };
    stageEl.addEventListener('wheel', onWheel, { passive: false });

    applyFrameStyles();
    wakeLoop();

    return () => {
      if (anim.rafId !== null) {
        window.cancelAnimationFrame(anim.rafId);
        anim.rafId = null;
      }
      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
        wheelSnapTimerRef.current = null;
      }
      reducedQuery.removeEventListener?.('change', onReducedChange);
      window.removeEventListener('resize', onResize);
      stageEl.removeEventListener('wheel', onWheel);
      document.removeEventListener('visibilitychange', onVisibility);
      io.disconnect();
    };
  }, [applyFrameStyles]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const anim = animRef.current;
    const drag = dragRef.current;

    drag.pointerId = e.pointerId;
    drag.pointerType = e.pointerType;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastTime = performance.now();
    drag.startPosition = anim.targetPosition;
    drag.velocity = 0;
    drag.isDragging = false;
    drag.scrollLocked = false;
    drag.hasMoved = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const anim = animRef.current;
    const drag = dragRef.current;
    const rect = stageEl.getBoundingClientRect();

    if (drag.pointerId === e.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (!drag.isDragging && !drag.scrollLocked) {
        if (
          drag.pointerType !== 'mouse' &&
          Math.abs(dy) > 10 &&
          Math.abs(dy) > Math.abs(dx)
        ) {
          drag.scrollLocked = true;
          return;
        }
        if (Math.abs(dx) > 7) {
          drag.isDragging = true;
          drag.hasMoved = true;
          setCursorStyle('grabbing');
          try {
            stageEl.setPointerCapture(e.pointerId);
          } catch {
            // Optional capture
          }
        }
      }

      if (drag.isDragging) {
        const pxPerSlot = Math.max(240, anim.spacing * 0.78);
        const now = performance.now();
        const dtSec = Math.max(0.004, (now - drag.lastTime) / 1000);
        const stepDx = e.clientX - drag.lastX;
        const instantVel = -stepDx / pxPerSlot / dtSec;
        drag.velocity = drag.velocity * 0.55 + instantVel * 0.45;
        drag.lastX = e.clientX;
        drag.lastTime = now;

        anim.targetPosition = drag.startPosition - dx / pxPerSlot;
        wakeLoopRef.current();
      }
      return;
    }

    if (e.pointerType === 'mouse' && !anim.reducedMotion) {
      const normX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const normY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      anim.targetPointerYaw = normX * 11;
      anim.targetPointerPitch = -normY * 3.2;
      wakeLoopRef.current();
    }
  };

  const finishPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean,
  ) => {
    const stageEl = stageRef.current;
    const anim = animRef.current;
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const wasDragging = drag.isDragging;
    const velocity = drag.velocity;

    drag.pointerId = null;
    drag.isDragging = false;
    drag.scrollLocked = false;
    drag.velocity = 0;

    if (stageEl) {
      try {
        if (stageEl.hasPointerCapture(e.pointerId)) {
          stageEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    setCursorStyle('grab');

    if (wasDragging) {
      const inertia = cancelled
        ? 0
        : Math.max(-1.4, Math.min(1.4, velocity * 0.16));
      const targetSlot = Math.round(anim.targetPosition + inertia);
      anim.targetPosition = targetSlot;
      wakeLoopRef.current();
    }
  };

  const handlePointerLeave = () => {
    const anim = animRef.current;
    if (dragRef.current.isDragging) return;
    anim.targetPointerYaw = 0;
    anim.targetPointerPitch = 0;
    wakeLoopRef.current();
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    }
  };

  const halfDepth = dims.depth / 2;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden py-12 sm:py-14 lg:py-16">
      {/* Clean Centered Standalone Section Title (no controls, no eyebrow) */}
      <div className="relative z-20 mx-auto w-full max-w-6xl px-5 text-center sm:px-8">
        <h2 className="mx-auto font-editorial text-[clamp(2.2rem,4.4vw,3.35rem)] leading-[1.03] tracking-[-0.02em] text-[#181715]">
          Named after a single 35mm frame.
        </h2>
      </div>

      {/* Full-Bleed Sculptural 3D Editorial Monograph Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Photo booth heritage 35mm monograph showcase"
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        onPointerLeave={handlePointerLeave}
        className={`relative my-auto flex w-full flex-1 select-none items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[#181715]/25 ${
          cursorStyle === 'grabbing' ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          minHeight: `${dims.height + 64}px`,
          perspective: '1900px',
          perspectiveOrigin: '50% 48%',
          touchAction: 'pan-y',
        }}
      >
        {/* Subtle Warm Studio Ambient Halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-500 sm:h-[520px] sm:w-[660px]"
          style={{ background: current.spotlightCss }}
        />

        {/* Grounded Perspective Floor Shadow Beneath Centered Monograph */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-[#181715]/24 blur-xl"
          style={{
            top: `calc(50% + ${Math.round(dims.height * 0.505)}px)`,
            width: `${Math.round(dims.width * 0.94)}px`,
            height: '24px',
          }}
        />

        {/* Preserve-3D Volume Track */}
        <div
          className="relative flex items-center justify-center"
          style={{
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          {VISIBLE_OFFSETS.map((offset) => {
            const virtualSlot = centerSlot + offset;
            const era = HERITAGE_ERAS[modIndex(virtualSlot, ERA_COUNT)];
            const isFlank = offset !== 0;

            return (
              <div
                key={virtualSlot}
                ref={(el) => {
                  slotElsRef.current[virtualSlot] = el;
                }}
                onClick={() => {
                  if (dragRef.current.hasMoved) return;
                  if (offset !== 0) {
                    stepBy(offset);
                  }
                }}
                className={`absolute inset-0 ${
                  isFlank ? 'cursor-pointer' : ''
                }`}
                style={{
                  width: `${dims.width}px`,
                  height: `${dims.height}px`,
                  transformStyle: 'preserve-3d',
                  willChange: 'transform',
                }}
              >
                {/* ===== FACE 1: MODERN FULL-BLEED EDITORIAL COVER ===== */}
                <div
                  className="absolute inset-0"
                  style={{
                    transform: `translateZ(${halfDepth}px)`,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    visibility: 'var(--front-vis, visible)' as React.CSSProperties['visibility'],
                  }}
                >
                  <div
                    className="relative h-full w-full overflow-hidden border border-[#181715]/12 p-[11px] shadow-[0_28px_54px_-22px_rgba(24,23,21,0.46)]"
                    style={{ backgroundColor: era.coverFrameBg }}
                  >
                    {/* Edge-to-edge full-bleed editorial photograph */}
                    <div className="relative h-full w-full overflow-hidden bg-[#161513]">
                      <img
                        src={era.photo}
                        alt={`${era.year} ${era.city} — ${era.headline}`}
                        width={900}
                        height={1160}
                        draggable={false}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />

                      {/* Subtle dark editorial vignette for crisp cover masthead contrast */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(18,16,14,0.48) 0%, rgba(18,16,14,0.06) 32%, rgba(18,16,14,0.04) 68%, rgba(18,16,14,0.56) 100%)',
                        }}
                      />

                      {/* Monumental Luxury Print Masthead across Top of Photograph */}
                      <div className="pointer-events-none absolute inset-x-0 top-3.5 px-4 text-center sm:top-4">
                        <span className="block font-editorial text-[clamp(2.5rem,4.4vw,3.85rem)] leading-[0.86] font-normal tracking-[0.04em] text-[#F8F5EE] drop-shadow-[0_2px_12px_rgba(16,14,12,0.38)]">
                          KOMA
                        </span>
                      </div>

                      {/* Minimal Editorial Imprint at Bottom of Cover */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 flex items-baseline justify-between px-4 text-[#F8F5EE]">
                        <span className="font-editorial text-sm italic tracking-wide opacity-95 sm:text-[15px]">
                          {era.city}
                        </span>
                        <span className="font-mono text-[10px] tracking-[0.18em] uppercase opacity-85 tabular-nums">
                          {era.year}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ===== FACE 2: MINIMALIST ARCHIVAL BACK COVER (Peeks from Right) ===== */}
                <div
                  className="absolute inset-0"
                  style={{
                    transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    visibility: 'var(--back-vis, hidden)' as React.CSSProperties['visibility'],
                  }}
                >
                  <div
                    className="relative flex h-full w-full flex-col justify-between overflow-hidden border border-[#181715]/14 p-6 shadow-[0_28px_54px_-22px_rgba(24,23,21,0.34)]"
                    style={{
                      backgroundColor: era.backBg,
                      color: era.backInk,
                    }}
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="text-[13px] font-medium tracking-[-0.01em]">
                        KOMA Archive
                      </span>
                      <span
                        className="font-mono text-[10px] tracking-[0.16em] tabular-nums"
                        style={{ color: era.backMuted }}
                      >
                        NO. {era.issueNumber}
                      </span>
                    </div>

                    {/* Refined Gallery Back Plate */}
                    <div className="my-auto flex flex-col items-center py-4">
                      <div className="w-[76%] overflow-hidden border border-[#181715]/10 bg-[#181715]/10 shadow-[0_10px_22px_-12px_rgba(24,23,21,0.32)]">
                        <img
                          src={era.photo}
                          alt=""
                          aria-hidden="true"
                          width={480}
                          height={360}
                          draggable={false}
                          loading="lazy"
                          decoding="async"
                          className="aspect-[4/3] w-full object-cover saturate-[0.82]"
                        />
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-[#181715]/10 pt-3">
                      <span className="font-editorial text-lg italic leading-none">
                        {era.city}
                      </span>
                      <span
                        className="font-mono text-[10px] uppercase tracking-[0.14em]"
                        style={{ color: era.backMuted }}
                      >
                        {era.stockLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ===== FACE 3: SCULPTURAL 3D PRINTED SPINE ===== */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0 flex flex-col items-center justify-between border-y border-r border-[#181715]/14 py-6"
                  style={{
                    width: `${dims.depth}px`,
                    height: `${dims.height}px`,
                    transform: `translateX(${-halfDepth}px) rotateY(-90deg)`,
                    backgroundColor: era.spineBg,
                    color: era.spineInk,
                    backgroundImage:
                      'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(24,23,21,0.03) 65%, rgba(24,23,21,0.12) 100%)',
                  }}
                >
                  <span
                    className="font-editorial text-[16px] tracking-[0.14em] uppercase"
                    style={{
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                    }}
                  >
                    KOMA
                  </span>
                  <span
                    className="font-mono text-[9.5px] tracking-[0.16em] uppercase opacity-70 tabular-nums"
                    style={{
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                    }}
                  >
                    {era.year} {era.city}
                  </span>
                </div>

                {/* ===== FACE 4: LAYERED ARCHIVAL PAPER EDGE ===== */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 right-0 border-y border-l border-[#181715]/12"
                  style={{
                    width: `${dims.depth}px`,
                    height: `${dims.height}px`,
                    transform: `translateX(${halfDepth}px) rotateY(90deg)`,
                    backgroundColor: era.pageEdgeBg,
                    backgroundImage:
                      'repeating-linear-gradient(90deg, rgba(24,23,21,0.08) 0px, rgba(24,23,21,0.08) 1px, transparent 1px, transparent 3px)',
                  }}
                />

                {/* ===== FACE 5 & 6: TOP & BOTTOM PAPER BLOCK CAPS ===== */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0"
                  style={{
                    width: `${dims.width}px`,
                    height: `${dims.depth}px`,
                    transform: `translateY(${-halfDepth}px) rotateX(90deg)`,
                    backgroundColor: era.spineBg,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 left-0"
                  style={{
                    width: `${dims.width}px`,
                    height: `${dims.depth}px`,
                    transform: `translateY(${halfDepth}px) rotateX(-90deg)`,
                    backgroundColor: era.pageEdgeBg,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Screen-reader live announcement */}
        <span className="sr-only" aria-live="polite">
          {`${current.year} ${current.city} — ${current.headline}`}
        </span>
      </div>

      {/* Bottom Centered Description Area (Fades In Synchronized to the Shown Volume) */}
      <div className="relative z-20 mx-auto w-full max-w-2xl px-5 text-center sm:px-8">
        <div
          ref={captionBoxRef}
          className="mx-auto flex flex-col items-center will-change-[transform,opacity]"
        >
          <div className="flex items-baseline justify-center gap-3">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#57534C] tabular-nums">
              {current.year}
            </span>
            <span className="h-3 w-px bg-[#181715]/20" aria-hidden="true" />
            <span className="text-xs font-medium text-[#181715]">
              {current.city}
            </span>
          </div>

          <h3 className="mt-2 font-editorial text-[clamp(1.75rem,3.1vw,2.4rem)] leading-[1.08] text-[#181715]">
            {current.headline}
          </h3>

          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#57534C] sm:text-[15px]">
            {current.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
