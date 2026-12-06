import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_CYLINDER_CONFIG,
  computeViewportScale,
  getSlotStep,
  hitTestCylinderPanel,
  modIndex,
  nearestVirtualSlot,
} from '../lib/cylinderMath';
import {
  createCylinderRenderer,
  renderEraCardCanvas,
  type CylinderCardSpec,
  type CylinderRendererBackend,
} from '../lib/cylinderRenderer';

interface HeritageEra extends CylinderCardSpec {
  headline: string;
  caption: string;
  spotlightCss: string;
}

const HERITAGE_ERAS: HeritageEra[] = [
  {
    id: '1925',
    year: '1925',
    city: 'New York',
    frameCode: '01A',
    stockLabel: 'Silver B&W',
    photo: '/heritage/era-1925.jpg',
    headline: 'The Curtain Ritual Begins',
    caption:
      'Anatol Josepho patents the Photomaton, bringing instant portrait strips to street corners.',
    cardBgHex: '#201A13',
    cardBorderHex: 'rgba(214, 186, 138, 0.28)',
    activeBorderHex: '#C9A467',
    innerBorderHex: 'rgba(214, 186, 138, 0.35)',
    sprocketColor: 'rgba(222, 200, 162, 0.22)',
    sprocketActiveColor: 'rgba(222, 200, 162, 0.36)',
    yearColor: '#D9B67C',
    cityColor: '#F2E7D3',
    stockColor: '#B5A286',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(196, 166, 118, 0.36) 0%, rgba(164, 134, 88, 0.12) 46%, transparent 72%)',
  },
  {
    id: '1990s',
    year: '1990s',
    city: 'Tokyo',
    frameCode: '02A',
    stockLabel: '1998 Cam',
    photo: '/heritage/era-1990s.jpg',
    headline: 'Print-Club Keepsakes',
    caption:
      'Compact Tokyo booths turn playful multi-cut strips and stickers into souvenirs traded among friends.',
    cardBgHex: '#152124',
    cardBorderHex: 'rgba(164, 206, 208, 0.28)',
    activeBorderHex: '#E5B964',
    innerBorderHex: 'rgba(164, 206, 208, 0.32)',
    sprocketColor: 'rgba(186, 222, 224, 0.2)',
    sprocketActiveColor: 'rgba(186, 222, 224, 0.34)',
    yearColor: '#E5B964',
    cityColor: '#EAF2F2',
    stockColor: '#8FB0B3',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(218, 174, 98, 0.34) 0%, rgba(68, 138, 136, 0.14) 48%, transparent 74%)',
  },
  {
    id: '2020s',
    year: '2020s',
    city: 'Seoul',
    frameCode: '03A',
    stockLabel: 'Seoul Soft',
    photo: '/heritage/era-2020s.jpg',
    headline: 'Minimalist 4-Cut Studios',
    caption:
      'Clean matte paper borders, warm archival color science, and curated seasonal frames take over.',
    cardBgHex: '#EAE3D8',
    cardBorderHex: 'rgba(24, 23, 21, 0.18)',
    activeBorderHex: '#8E7D68',
    innerBorderHex: 'rgba(24, 23, 21, 0.16)',
    sprocketColor: 'rgba(24, 23, 21, 0.14)',
    sprocketActiveColor: 'rgba(24, 23, 21, 0.24)',
    yearColor: '#8C6239',
    cityColor: '#181715',
    stockColor: '#6D655B',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(226, 194, 158, 0.42) 0%, rgba(226, 194, 158, 0.14) 46%, transparent 72%)',
  },
  {
    id: 'today',
    year: 'Today',
    city: 'KOMA Booth',
    frameCode: '04A',
    stockLabel: 'Kodak Gold',
    photo: '/heritage/era-today.jpg',
    headline: 'Right Inside Your Browser',
    caption:
      'The same tactile darkroom ritual on desktop and mobile—zero apps, zero cloud uploads.',
    cardBgHex: '#FAF9F6',
    cardBorderHex: 'rgba(24, 23, 21, 0.16)',
    activeBorderHex: '#181715',
    innerBorderHex: 'rgba(24, 23, 21, 0.14)',
    sprocketColor: 'rgba(24, 23, 21, 0.12)',
    sprocketActiveColor: 'rgba(24, 23, 21, 0.22)',
    yearColor: '#D9381E',
    cityColor: '#181715',
    stockColor: '#57534C',
    spotlightCss:
      'radial-gradient(ellipse at center, rgba(229, 196, 120, 0.36) 0%, rgba(229, 196, 120, 0.12) 45%, transparent 72%)',
  },
];

const ERA_COUNT = HERITAGE_ERAS.length;
const INITIAL_SLOT = 3; // Today · KOMA Booth
const SLOT_STEP = getSlotStep(DEFAULT_CYLINDER_CONFIG.slotCount);

/**
 * Interactive 3D Cylinder Carousel for the Origin & Craft section.
 * Projects KOMA's 35mm heritage film frames along a truly curved panoramic drum
 * (zero-dependency WebGL with automatic Canvas 2D slice fallback) over KOMA's
 * warm stone archival surface, staying synchronized with the editorial era card.
 */
export function HeritageShowcase() {
  const [eraState, setEraState] = useState<{
    currentIdx: number;
    prevIdx: number | null;
    dir: 1 | -1;
    seq: number;
  }>({
    currentIdx: INITIAL_SLOT,
    prevIdx: null,
    dir: 1,
    seq: 0,
  });
  const [cursorStyle, setCursorStyle] = useState<'grab' | 'grabbing' | 'pointer'>('grab');

  const current = HERITAGE_ERAS[eraState.currentIdx];
  const previous =
    eraState.prevIdx !== null ? HERITAGE_ERAS[eraState.prevIdx] : null;
  const exitTimerRef = useRef<number | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<CylinderRendererBackend | null>(null);
  const cardCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const loadedImagesRef = useRef<(HTMLImageElement | null)[]>(
    HERITAGE_ERAS.map(() => null),
  );

  // Mutable animation & physics state (kept outside React state for 60fps zero-re-render loops)
  const animRef = useRef({
    rotation: INITIAL_SLOT * SLOT_STEP,
    targetRotation: INITIAL_SLOT * SLOT_STEP,
    leanX: 0,
    targetLeanX: 0,
    leanY: 0,
    targetLeanY: 0,
    hoveredVirtualSlot: null as number | null,
    globalAlpha: 1,
    hasEntered: false,
    inView: true,
    rafId: null as number | null,
    lastFrameMs: 0,
    lastReportedVirtualSlot: INITIAL_SLOT,
    lastReportedEraIdx: INITIAL_SLOT,
    programmaticLock: false,
    reducedMotion: false,
    cssWidth: 1024,
    cssHeight: 380,
  });

  // Pointer drag state
  const dragRef = useRef({
    pointerId: null as number | null,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    startRotation: INITIAL_SLOT * SLOT_STEP,
    velocity: 0,
    isDragging: false,
    scrollLocked: false,
    hasMoved: false,
  });

  const wheelSnapTimerRef = useRef<number | null>(null);
  const wakeLoopRef = useRef<() => void>(() => {});

  const commitActiveSlot = useCallback((nextVirtualSlot: number) => {
    const anim = animRef.current;
    const nextEraIdx = modIndex(nextVirtualSlot, ERA_COUNT);
    if (nextEraIdx === anim.lastReportedEraIdx) {
      anim.lastReportedVirtualSlot = nextVirtualSlot;
      return;
    }

    const dir: 1 | -1 =
      nextVirtualSlot >= anim.lastReportedVirtualSlot ? 1 : -1;
    anim.lastReportedVirtualSlot = nextVirtualSlot;
    anim.lastReportedEraIdx = nextEraIdx;

    setEraState((prev) => ({
      currentIdx: nextEraIdx,
      prevIdx: prev.currentIdx,
      dir,
      seq: prev.seq + 1,
    }));

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setEraState((prev) =>
        prev.prevIdx === null ? prev : { ...prev, prevIdx: null },
      );
    }, 360);
  }, []);

  // Rotate cylinder smoothly by an integer slot delta (silent switching)
  const stepBy = useCallback(
    (deltaSlots: number) => {
      if (deltaSlots === 0) return;
      const anim = animRef.current;
      const baseSlot = nearestVirtualSlot(
        anim.targetRotation,
        DEFAULT_CYLINDER_CONFIG.slotCount,
      );
      const nextSlot = baseSlot + deltaSlots;
      anim.targetRotation = nextSlot * SLOT_STEP;
      anim.programmaticLock = true;
      if (anim.reducedMotion) {
        anim.rotation = anim.targetRotation;
        anim.programmaticLock = false;
      }
      commitActiveSlot(nextSlot);
      wakeLoopRef.current();
    },
    [commitActiveSlot],
  );

  // Initialize renderer, textures, ResizeObserver, IntersectionObserver, and on-demand rAF loop
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasHost = canvasHostRef.current;
    if (!stageEl || !canvasHost) return;

    const anim = animRef.current;
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    anim.reducedMotion = reducedQuery.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      anim.reducedMotion = e.matches;
      if (e.matches) {
        anim.leanX = 0;
        anim.targetLeanX = 0;
        anim.leanY = 0;
        anim.targetLeanY = 0;
        anim.globalAlpha = 1;
        anim.rotation = anim.targetRotation;
        wakeLoopRef.current();
      }
    };
    reducedQuery.addEventListener?.('change', onReducedChange);

    // Helper to build/refresh the 4 era offscreen canvases and push to GPU
    const rebuildAllCardCanvases = () => {
      const canvases = HERITAGE_ERAS.map((era, idx) =>
        renderEraCardCanvas(era, loadedImagesRef.current[idx]),
      );
      cardCanvasesRef.current = canvases;
      rendererRef.current?.setCardTextures(canvases);
      wakeLoopRef.current();
    };

    let activeCanvasEl: HTMLCanvasElement | null = null;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (anim.rafId !== null) {
        window.cancelAnimationFrame(anim.rafId);
        anim.rafId = null;
      }
    };
    const onContextRestored = () => {
      initBackend();
      wakeLoopRef.current();
    };

    const detachCanvasListeners = () => {
      if (!activeCanvasEl) return;
      activeCanvasEl.removeEventListener('webglcontextlost', onContextLost);
      activeCanvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      activeCanvasEl = null;
    };

    const initBackend = () => {
      rendererRef.current?.destroy();
      detachCanvasListeners();

      const freshCanvas = document.createElement('canvas');
      freshCanvas.className = 'block h-full w-full';
      canvasHost.replaceChildren(freshCanvas);

      const backend = createCylinderRenderer(
        freshCanvas,
        DEFAULT_CYLINDER_CONFIG,
        HERITAGE_ERAS,
      );
      rendererRef.current = backend;

      const mountedCanvas = canvasHost.querySelector('canvas');
      if (mountedCanvas && backend?.mode === 'webgl') {
        activeCanvasEl = mountedCanvas;
        mountedCanvas.addEventListener('webglcontextlost', onContextLost);
        mountedCanvas.addEventListener('webglcontextrestored', onContextRestored);
      }

      if (backend) {
        const rect = stageEl.getBoundingClientRect();
        anim.cssWidth = Math.max(1, rect.width);
        anim.cssHeight = Math.max(1, rect.height);
        backend.resize(anim.cssWidth, anim.cssHeight, window.devicePixelRatio || 1);
        if (cardCanvasesRef.current.length > 0) {
          backend.setCardTextures(cardCanvasesRef.current);
        }
      }
    };

    // Draw frame & decide whether another animation frame is needed
    const tick = (now: number) => {
      anim.rafId = null;
      if (!anim.inView || document.hidden) return;

      const dt = anim.lastFrameMs > 0
        ? Math.min(0.05, Math.max(0.001, (now - anim.lastFrameMs) / 1000))
        : 1 / 60;
      anim.lastFrameMs = now;

      const dragging = dragRef.current.isDragging;
      if (anim.reducedMotion) {
        anim.rotation = anim.targetRotation;
        anim.leanX = 0;
        anim.leanY = 0;
        anim.globalAlpha = 1;
      } else {
        const rotFollowS = dragging ? 0.045 : 0.135;
        const rotAlpha = 1 - Math.exp(-dt / rotFollowS);
        anim.rotation += (anim.targetRotation - anim.rotation) * rotAlpha;

        const leanAlpha = 1 - Math.exp(-dt / 0.16);
        anim.leanX += (anim.targetLeanX - anim.leanX) * leanAlpha;
        anim.leanY += (anim.targetLeanY - anim.leanY) * leanAlpha;

        if (anim.globalAlpha < 1) {
          anim.globalAlpha = Math.min(1, anim.globalAlpha + dt / 0.48);
        }
      }

      // Keep the editorial era card synced live during manual drags/swipes,
      // while avoiding a reverse double-flicker during programmatic clicks
      if (dragging || !anim.programmaticLock) {
        const liveVirtualSlot = nearestVirtualSlot(
          anim.rotation,
          DEFAULT_CYLINDER_CONFIG.slotCount,
        );
        if (liveVirtualSlot !== anim.lastReportedVirtualSlot) {
          commitActiveSlot(liveVirtualSlot);
        }
      }

      const effectiveRotation = anim.rotation + anim.leanX;
      rendererRef.current?.render({
        rotation: effectiveRotation,
        tiltOffset: anim.leanY,
        hoveredVirtualSlot: anim.hoveredVirtualSlot,
        globalAlpha: anim.globalAlpha,
      });

      const settled =
        !dragging &&
        Math.abs(anim.targetRotation - anim.rotation) < 0.00025 &&
        Math.abs(anim.targetLeanX - anim.leanX) < 0.00025 &&
        Math.abs(anim.targetLeanY - anim.leanY) < 0.00025 &&
        anim.globalAlpha >= 0.999;

      if (settled) {
        anim.rotation = anim.targetRotation;
        anim.leanX = anim.targetLeanX;
        anim.leanY = anim.targetLeanY;
        anim.globalAlpha = 1;
        anim.programmaticLock = false;
        // One final snapped render, then sleep cleanly at 0% idle GPU usage
        rendererRef.current?.render({
          rotation: anim.rotation + anim.leanX,
          tiltOffset: anim.leanY,
          hoveredVirtualSlot: anim.hoveredVirtualSlot,
          globalAlpha: 1,
        });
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

    initBackend();
    rebuildAllCardCanvases();

    // Load all 4 heritage photos progressively and upload each card texture as soon as ready
    let cancelled = false;
    HERITAGE_ERAS.forEach((era, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        loadedImagesRef.current[idx] = img;
        cardCanvasesRef.current[idx] = renderEraCardCanvas(era, img);
        rendererRef.current?.setCardTextures(cardCanvasesRef.current);
        wakeLoop();
      };
      img.src = era.photo;
    });

    // Repaint once custom web fonts (IBM Plex Mono / Inter) finish loading
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          rebuildAllCardCanvases();
        }
      });
    }

    // ResizeObserver for crisp HiDPI canvas sizing
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      anim.cssWidth = w;
      anim.cssHeight = h;
      rendererRef.current?.resize(w, h, window.devicePixelRatio || 1);
      wakeLoop();
    });
    resizeObserver.observe(stageEl);

    // Pause completely when scrolled offscreen; trigger subtle entry sweep on first reveal
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        anim.inView = visible;
        if (visible) {
          if (!anim.hasEntered) {
            anim.hasEntered = true;
            if (!anim.reducedMotion) {
              anim.rotation = anim.targetRotation - 0.19;
              anim.globalAlpha = 0.05;
            }
          }
          wakeLoop();
        } else if (anim.rafId !== null) {
          window.cancelAnimationFrame(anim.rafId);
          anim.rafId = null;
        }
      },
      { threshold: 0.06 },
    );
    io.observe(stageEl);

    // Pause on background tab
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

    // Non-blocking horizontal wheel / trackpad swipe (never hijacks vertical page scroll)
    const onWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX <= 4 || absX < absY * 1.25) return;

      e.preventDefault();
      anim.programmaticLock = false;
      const vp = computeViewportScale(
        anim.cssWidth,
        anim.cssHeight,
        DEFAULT_CYLINDER_CONFIG,
      );
      const radPerPx = 1 / Math.max(180, vp.pxPerUnit * DEFAULT_CYLINDER_CONFIG.radius * 0.95);
      anim.targetRotation += e.deltaX * radPerPx * 0.85;
      wakeLoop();

      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
      wheelSnapTimerRef.current = window.setTimeout(() => {
        wheelSnapTimerRef.current = null;
        const snappedSlot = nearestVirtualSlot(
          anim.targetRotation,
          DEFAULT_CYLINDER_CONFIG.slotCount,
        );
        anim.targetRotation = snappedSlot * SLOT_STEP;
        wakeLoop();
      }, 150);
    };
    stageEl.addEventListener('wheel', onWheel, { passive: false });

    wakeLoop();

    return () => {
      cancelled = true;
      if (anim.rafId !== null) {
        window.cancelAnimationFrame(anim.rafId);
        anim.rafId = null;
      }
      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
        wheelSnapTimerRef.current = null;
      }
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      reducedQuery.removeEventListener?.('change', onReducedChange);
      detachCanvasListeners();
      stageEl.removeEventListener('wheel', onWheel);
      document.removeEventListener('visibilitychange', onVisibility);
      resizeObserver.disconnect();
      io.disconnect();
      rendererRef.current?.destroy();
      rendererRef.current = null;
      canvasHost.replaceChildren();
    };
  }, [commitActiveSlot]);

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
    drag.startRotation = anim.targetRotation;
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

    // Active pointer press -> drag rotation with touch-scroll guard
    if (drag.pointerId === e.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (!drag.isDragging && !drag.scrollLocked) {
        if (drag.pointerType !== 'mouse' && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          // User is scrolling the page vertically on touch -> step aside cleanly
          drag.scrollLocked = true;
          return;
        }
        if (Math.abs(dx) > 6) {
          drag.isDragging = true;
          drag.hasMoved = true;
          anim.programmaticLock = false;
          anim.hoveredVirtualSlot = null;
          setCursorStyle('grabbing');
          try {
            stageEl.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture optional
          }
        }
      }

      if (drag.isDragging) {
        const vp = computeViewportScale(
          rect.width,
          rect.height,
          DEFAULT_CYLINDER_CONFIG,
        );
        const radPerPx =
          1 / Math.max(160, vp.pxPerUnit * DEFAULT_CYLINDER_CONFIG.radius * 0.92);
        const now = performance.now();
        const dtSec = Math.max(0.004, (now - drag.lastTime) / 1000);
        const stepDx = e.clientX - drag.lastX;
        const instantVel = (-stepDx * radPerPx) / dtSec;
        drag.velocity = drag.velocity * 0.55 + instantVel * 0.45;
        drag.lastX = e.clientX;
        drag.lastTime = now;

        anim.targetRotation = drag.startRotation - dx * radPerPx;
        wakeLoopRef.current();
      }
      return;
    }

    // Desktop hover: subtle Outpace-style pointer lean + curved panel hit-test
    if (e.pointerType === 'mouse') {
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const normX = (localX / Math.max(1, rect.width)) * 2 - 1;
      const normY = (localY / Math.max(1, rect.height)) * 2 - 1;

      if (!anim.reducedMotion) {
        anim.targetLeanX = normX * 0.022;
        anim.targetLeanY = normY * 0.024;
      }

      const hit = hitTestCylinderPanel(
        localX,
        localY,
        rect.width,
        rect.height,
        anim.rotation + anim.leanX,
        DEFAULT_CYLINDER_CONFIG,
        anim.leanY,
      );

      const centerVirtual = nearestVirtualSlot(
        anim.rotation,
        DEFAULT_CYLINDER_CONFIG.slotCount,
      );
      const nextHovered = hit ? centerVirtual + hit.slotOffset : null;
      if (nextHovered !== anim.hoveredVirtualSlot) {
        anim.hoveredVirtualSlot = nextHovered;
      }
      setCursorStyle(hit && hit.slotOffset !== 0 ? 'pointer' : 'grab');
      wakeLoopRef.current();
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const stageEl = stageRef.current;
    const anim = animRef.current;
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const wasDragging = drag.isDragging;
    const velocity = drag.velocity;
    const wasScrollLocked = drag.scrollLocked;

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
        // Ignore if not captured
      }
    }

    setCursorStyle('grab');

    if (wasDragging) {
      // Flick momentum + magnetic snap to nearest 35mm era slot
      const clampedInertia = Math.max(
        -SLOT_STEP * 1.65,
        Math.min(SLOT_STEP * 1.65, velocity * 0.16),
      );
      const projected = anim.targetRotation + (cancelled ? 0 : clampedInertia);
      const snappedSlot = nearestVirtualSlot(
        projected,
        DEFAULT_CYLINDER_CONFIG.slotCount,
      );
      anim.targetRotation = snappedSlot * SLOT_STEP;
      anim.programmaticLock = true;
      commitActiveSlot(snappedSlot);
      wakeLoopRef.current();
      return;
    }

    // Clean click/tap on a flanking curved card -> rotate smoothly to center
    if (!cancelled && !wasScrollLocked && stageEl) {
      const rect = stageEl.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const hit = hitTestCylinderPanel(
        localX,
        localY,
        rect.width,
        rect.height,
        anim.rotation + anim.leanX,
        DEFAULT_CYLINDER_CONFIG,
        anim.leanY,
      );
      if (hit && hit.slotOffset !== 0) {
        stepBy(hit.slotOffset);
      }
    }
  };

  const handlePointerLeave = () => {
    const anim = animRef.current;
    if (dragRef.current.isDragging) return;
    anim.targetLeanX = 0;
    anim.targetLeanY = 0;
    anim.hoveredVirtualSlot = null;
    setCursorStyle('grab');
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

  return (
    <div className="w-full">
      {/* Top Concise Editorial Header */}
      <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
              Origin &amp; Craft
            </p>
            <h2 className="mt-2 font-editorial text-4xl leading-tight text-[#181715] sm:text-5xl">
              Named after a single <span className="italic">35mm frame.</span>
            </h2>
          </div>

          <div className="lg:col-span-6">
            <p className="text-[15px] leading-relaxed text-[#57534C]">
              In Japanese,{' '}
              <strong className="font-medium text-[#181715]">koma (コマ)</strong>{' '}
              means one frame on a roll of film. Drag or tap any frame on the
              curved 35mm drum below to trace a century of self-portrait
              booths—rebuilt locally in your browser.
            </p>
          </div>
        </div>
      </div>

      {/* Full-Bleed Concave/Tilted 3D Cylinder Carousel on Warm Stone Archival Surface */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Photo booth heritage 35mm cylinder carousel"
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        onPointerLeave={handlePointerLeave}
        className={`relative mt-6 h-[300px] w-full select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#181715]/40 sm:mt-8 sm:h-[360px] lg:h-[400px] ${
          cursorStyle === 'grabbing'
            ? 'cursor-grabbing'
            : cursorStyle === 'pointer'
              ? 'cursor-pointer'
              : 'cursor-grab'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Warm Darkroom Projector Spotlight Behind Active Center Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[310px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500 sm:h-[380px] sm:w-[480px]"
          style={{
            background: current.spotlightCss,
          }}
        />

        {/* Curved 3D Cylinder Canvas Host (WebGL primary + automatic Canvas 2D slice fallback) */}
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="relative z-10 h-full w-full"
        />

        {/* Screen-reader live announcement for current centered frame */}
        <span className="sr-only" aria-live="polite">
          {`${current.year} ${current.city} — ${current.headline}`}
        </span>
      </div>

      {/* Focused Editorial Era Card with Directional Cross-Transition & Prev/Next Controls */}
      <div className="mx-auto mt-3 w-full max-w-5xl px-6 sm:mt-4 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#D6D0C4] bg-[#F4F1EA] p-4 shadow-[0_1px_2px_rgba(24,23,21,0.05),0_8px_20px_-14px_rgba(24,23,21,0.16)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            {/* Overlapping Grid Stage prevents layout jump while outgoing & incoming eras cross-glide */}
            <div className="grid min-w-0 flex-1 grid-cols-1 grid-rows-1 overflow-hidden">
              {previous && (
                <div
                  key={`out-${eraState.seq - 1}-${previous.id}`}
                  aria-hidden="true"
                  className={`pointer-events-none col-start-1 row-start-1 max-w-xl will-change-transform ${
                    eraState.dir === 1
                      ? 'animate-era-exit-left'
                      : 'animate-era-exit-right'
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#57534C]">
                      {previous.year}
                    </span>
                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#D6D0C4] bg-[#EAE5DA]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#181715] sm:px-3 sm:text-xs">
                      {previous.city}
                    </span>
                  </div>
                  <h3 className="font-editorial text-[30px] leading-tight text-[#181715] sm:text-[34px]">
                    {previous.headline}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534C] sm:text-[15px]">
                    {previous.caption}
                  </p>
                </div>
              )}

              <div
                key={`in-${eraState.seq}-${current.id}`}
                className="col-start-1 row-start-1 max-w-xl"
              >
                <div className="mb-2 overflow-hidden py-0.5">
                  <div
                    className={`flex items-center gap-2 ${
                      eraState.seq > 0
                        ? eraState.dir === 1
                          ? 'animate-era-meta-up'
                          : 'animate-era-meta-down'
                        : ''
                    }`}
                  >
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#57534C] tabular-nums">
                      {current.year}
                    </span>
                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#D6D0C4] bg-[#EAE5DA]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#181715] sm:px-3 sm:text-xs">
                      {current.city}
                    </span>
                  </div>
                </div>
                <h3
                  className={`font-editorial text-[30px] leading-tight text-[#181715] will-change-transform sm:text-[34px] ${
                    eraState.seq > 0
                      ? eraState.dir === 1
                        ? 'animate-era-title-next'
                        : 'animate-era-title-prev'
                      : ''
                  }`}
                >
                  {current.headline}
                </h3>
                <p
                  className={`mt-1.5 text-sm leading-relaxed text-[#57534C] will-change-transform sm:text-[15px] ${
                    eraState.seq > 0
                      ? eraState.dir === 1
                        ? 'animate-era-body-next'
                        : 'animate-era-body-prev'
                      : ''
                  }`}
                >
                  {current.caption}
                </p>
              </div>
            </div>

            <div className="flex flex-shrink-0 items-center gap-3 self-end sm:self-auto">
              {/* Quiet mono film-frame index (01 / 04) */}
              <span className="font-mono text-[10px] tracking-[0.14em] text-[#57534C] tabular-nums">
                0{eraState.currentIdx + 1} / 0{ERA_COUNT}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepBy(-1)}
                  aria-label="Previous era"
                  className="group inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-all duration-150 hover:border-[#181715] active:scale-95 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepBy(1)}
                  aria-label="Next era"
                  className="group inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#181715] bg-[#181715] text-[#F4F1EA] transition-all duration-150 hover:bg-[#262421] active:scale-95 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Subtle 4-segment film index progress track along bottom edge */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 grid grid-cols-4 gap-[2px] bg-[#D6D0C4]/45"
          >
            {HERITAGE_ERAS.map((era, idx) => (
              <span
                key={era.id}
                className="block h-[2px] transition-colors duration-400 ease-out"
                style={{
                  backgroundColor:
                    idx === eraState.currentIdx ? '#181715' : 'transparent',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
