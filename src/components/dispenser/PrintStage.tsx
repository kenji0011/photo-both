import { Maximize2, Minus, Plus, Printer, X } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { computeFittedSize, useMeasuredSize } from '../../hooks/useMeasuredSize';
import type { DecodedPreviewStore } from '../../lib/animatedExporter';
import { BURST_INTERVAL_MS } from '../../lib/burstBuffer';
import { getEffectiveLayout } from '../../lib/layouts';
import { playDispenserFeed } from '../../lib/sound';
import { STICKERS } from '../../lib/stickers';
import { renderStripToCanvas, type StripFrameInput } from '../../lib/stripRenderer';
import type {
  CapturedShot,
  CustomizationOptions,
  FilterId,
  LayoutId,
  PaperFinishId,
  PlacedSticker,
  StampId,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { LivePhotoIcon } from '../LivePhotoIcon';
import {
  DISPENSER_SPECS,
  PhotoDispenserLower,
  PhotoDispenserUpper,
} from '../PhotoDispenserHousing';
import { StickerSvg } from '../StickerSvg';
import { SubtleNumber } from '../SubtleNumber';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngleDeltaDeg(radDelta: number): number {
  let deg = (radDelta * 180) / Math.PI;
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;
  return deg;
}

function snapAngleDeg(deg: number): number {
  const rounded = Math.round(deg);
  const nearestRight = Math.round(rounded / 90) * 90;
  return Math.abs(rounded - nearestRight) <= 3 ? nearestRight : rounded;
}

interface PlacedStickerDragState {
  id: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
}

interface StickerHandleTransformState {
  id: string;
  pointerId: number;
  centerX: number;
  centerY: number;
  startDist: number;
  startAngle: number;
  origScale: number;
  origRotation: number;
}

interface StickerTwoFingerState {
  id: string;
  startDist: number;
  startAngle: number;
  startMidX: number;
  startMidY: number;
  origX: number;
  origY: number;
  origScale: number;
  origRotation: number;
}

interface PrintStageProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  // Individual primitive/canvas-relevant fields (NOT full `options` object!)
  finish: PaperFinishId;
  filter: FilterId;
  applyFilterToAll: boolean;
  caption: string;
  showDateStamp: boolean;
  dateStyle: 'quartz' | 'mono';
  showFrameNumbers: boolean;
  filmGrain: boolean;
  lightDust: boolean;
  stamps: StampId[];
  // Stickers rendered as crisp 60fps DOM SVG overlays (never trigger canvas redraw!)
  stickers: PlacedSticker[];
  selectedStickerId: string | null;
  onSelectSticker: (id: string | null) => void;
  onUpdateSticker: (id: string, patch: Partial<PlacedSticker>) => void;
  onRemoveSticker: (id: string) => void;
  libraryDragActive: boolean;
  libraryDragOverCard: boolean;
  decodedRef: React.RefObject<DecodedPreviewStore | null>;
  isReadyToRender: boolean;
  liveAvailable: boolean;
  fontsLoadedTick: number;
  muted: boolean;
  cardSurfaceRef: React.RefObject<HTMLDivElement | null>;
  onDispensingChange: (dispensing: boolean) => void;
}

export const PrintStage = memo(function PrintStage({
  layoutId,
  shots,
  finish,
  filter,
  applyFilterToAll,
  caption,
  showDateStamp,
  dateStyle,
  showFrameNumbers,
  filmGrain,
  lightDust,
  stamps,
  stickers,
  selectedStickerId,
  onSelectSticker,
  onUpdateSticker,
  onRemoveSticker,
  libraryDragActive,
  libraryDragOverCard,
  decodedRef,
  isReadyToRender,
  liveAvailable,
  fontsLoadedTick,
  muted,
  cardSurfaceRef,
  onDispensingChange,
}: PrintStageProps) {
  const geom = useMemo(
    () => getEffectiveLayout(layoutId, finish),
    [layoutId, finish],
  );
  const dispenserSpec = DISPENSER_SPECS[layoutId];

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const printTrayRef = useRef<HTMLDivElement | null>(null);
  const dispenseAnimRef = useRef<HTMLDivElement | null>(null);

  // Dispensing & post-dispense printer retraction / card expansion state
  const [dispenseKey, setDispenseKey] = useState(1);
  const [isDispensing, setIsDispensing] = useState(true);
  const [printerDismissed, setPrinterDismissed] = useState(false);

  const traySize = useMeasuredSize(printTrayRef, { width: 320, height: 320 });
  const dispensePrint = computeFittedSize(
    traySize.width,
    Math.max(120, traySize.height - 64),
    geom.canvasWidth,
    geom.canvasHeight,
    16,
  );
  const expandedPrint = computeFittedSize(
    traySize.width,
    traySize.height,
    geom.canvasWidth,
    geom.canvasHeight,
    8,
  );
  const fittedPrint = printerDismissed ? expandedPrint : dispensePrint;

  // Live Photo playback state (isolated strictly to PrintStage!)
  const [playLive, setPlayLive] = useState(liveAvailable);
  const [playbackStep, setPlaybackStep] = useState(0);

  // GPU transform-only zoom & pan state (debounced HiDPI canvas backing update on settle!)
  const [zoom, setZoom] = useState(1);
  const [settledZoom, setSettledZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [draggingPlacedId, setDraggingPlacedId] = useState<string | null>(null);

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const selectedStickerIdRef = useRef<string | null>(selectedStickerId);
  selectedStickerIdRef.current = selectedStickerId;
  const stickersRef = useRef<PlacedSticker[]>(stickers);
  stickersRef.current = stickers;

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map(),
  );
  const panGestureRef = useRef<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);
  const pinchGestureRef = useRef<{
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);
  const placedDragRef = useRef<PlacedStickerDragState | null>(null);
  const stickerHandleRef = useRef<StickerHandleTransformState | null>(null);
  const stickerPinchRef = useRef<StickerTwoFingerState | null>(null);
  const pendingDeselectRef = useRef(false);
  const lastTapRef = useRef<number>(0);

  // Debounce settledZoom so active wheel/pinch gestures never reallocate HiDPI canvas buffers
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettledZoom(zoom);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [zoom]);

  useEffect(() => {
    onDispensingChange(isDispensing);
  }, [isDispensing, onDispensingChange]);

  useEffect(() => {
    setPlayLive(liveAvailable);
  }, [liveAvailable]);

  // Trigger layout-specific mechanical dispenser audio & ejection phase on mount, layout change, or replay
  useEffect(() => {
    setIsDispensing(true);
    setPrinterDismissed(false);
    setZoom(1);
    setSettledZoom(1);
    setPan({ x: 0, y: 0 });
    playDispenserFeed(mutedRef.current, layoutId);

    const animEl = dispenseAnimRef.current;
    if (animEl && dispenseKey > 1) {
      animEl.style.animation = 'none';
      void animEl.offsetWidth;
      animEl.style.animation = '';
    }

    let dismissTimer: number | null = null;
    const timer = window.setTimeout(() => {
      setIsDispensing(false);
      // Brief beat after ejection settles before smoothly retracting printer & expanding photocard
      dismissTimer = window.setTimeout(() => {
        setPrinterDismissed(true);
      }, 150);
    }, dispenserSpec.durationMs);
    return () => {
      window.clearTimeout(timer);
      if (dismissTimer !== null) {
        window.clearTimeout(dismissTimer);
      }
    };
  }, [dispenseKey, dispenserSpec.durationMs, layoutId]);

  const handleReplayDispense = () => {
    onSelectSticker(null);
    setZoom(1);
    setSettledZoom(1);
    setPan({ x: 0, y: 0 });
    setDispenseKey((k) => k + 1);
  };

  // Sync initial playbackStep to final crisp still when decoded frames become ready
  useEffect(() => {
    if (!isReadyToRender) return;
    const store = decodedRef.current;
    if (store) {
      setPlaybackStep(store.maxSteps - 1);
    }
  }, [decodedRef, isReadyToRender]);

  // Live Photo 1.5s loop ticker (isolated inside PrintStage — zero desk re-renders!)
  useEffect(() => {
    if (!isReadyToRender || !liveAvailable || !playLive) return;
    const store = decodedRef.current;
    if (!store || store.maxSteps <= 1) return;

    const isFinalPose = playbackStep >= store.maxSteps - 1;
    const delay = isFinalPose ? 700 : BURST_INTERVAL_MS;

    const timerId = window.setTimeout(() => {
      setPlaybackStep((prev) => (prev + 1) % store.maxSteps);
    }, delay);

    return () => window.clearTimeout(timerId);
  }, [decodedRef, isReadyToRender, liveAvailable, playLive, playbackStep]);

  const dpr =
    typeof window !== 'undefined'
      ? Math.min(window.devicePixelRatio || 1, 2.5)
      : 1;
  // Always back the canvas at full expandedPrint resolution so the post-dispense
  // expansion animates at 60fps with ZERO mid-transition canvas reallocations.
  const targetBackingW = expandedPrint.width * settledZoom * dpr;
  const quantizedScale = Math.ceil((targetBackingW / geom.canvasWidth) * 4) / 4;
  const isAnimatingLive = liveAvailable && playLive;
  const previewScale = isAnimatingLive
    ? clamp(quantizedScale, 0.75, 1.25)
    : clamp(quantizedScale, 1.0, 2.0);

  // Canvas-only options object (strictly EXCLUDES `stickers` so dragging/resizing/rotating
  // stickers runs at 60fps in pure DOM SVG with ZERO canvas redraws!)
  const canvasOptions = useMemo<CustomizationOptions>(
    () => ({
      finish,
      filter,
      applyFilterToAll,
      caption,
      showDateStamp,
      dateStyle,
      showFrameNumbers,
      filmGrain,
      lightDust,
      stamps,
      stickers: [],
    }),
    [
      finish,
      filter,
      applyFilterToAll,
      caption,
      showDateStamp,
      dateStyle,
      showFrameNumbers,
      filmGrain,
      lightDust,
      stamps,
    ],
  );

  // Render preview canvas with bounded LRU filter cache (instant caption/stamp/date edits!)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const store = decodedRef.current;
    if (!canvas || !store || !isReadyToRender) return;

    const isStillMode = !liveAvailable || !playLive;
    const effectiveStep = isStillMode ? store.maxSteps - 1 : playbackStep;
    const isFinalPose = effectiveStep >= store.maxSteps - 1;

    const frames: (StripFrameInput | null)[] = [];
    for (let i = 0; i < shots.length; i++) {
      const shot = shots[i] ?? null;
      const still = store.stills[i];
      if (!shot || !still) {
        frames.push(null);
        continue;
      }

      const burst = store.bursts[i];
      if (isFinalPose || !burst || burst.length === 0) {
        frames.push({
          source: still.source,
          width: still.width,
          height: still.height,
          capturedAt: shot.capturedAt,
          filterId: shot.filterId,
        });
      } else {
        const mappedIdx = Math.min(
          burst.length - 1,
          Math.floor(
            (effectiveStep / Math.max(1, store.maxSteps - 1)) * burst.length,
          ),
        );
        const b = burst[mappedIdx];
        frames.push({
          source: b.source,
          width: b.width,
          height: b.height,
          capturedAt: shot.capturedAt,
          filterId: shot.filterId,
        });
      }
    }

    renderStripToCanvas(
      canvas,
      layoutId,
      frames,
      canvasOptions,
      previewScale,
      effectiveStep,
      false, // Placed stickers render as 60fps interactive DOM SVG overlays
      true, // Reuse bounded LRU filtered-frame cache
    );
  }, [
    canvasOptions,
    decodedRef,
    dispenseKey,
    fontsLoadedTick,
    isReadyToRender,
    layoutId,
    liveAvailable,
    playLive,
    playbackStep,
    previewScale,
    shots,
  ]);

  /* ---------------- STICKER & STAGE GESTURE HANDLERS ---------------- */

  const startTwoFingerStickerGesture = useCallback((stickerId: string): boolean => {
    const placed = stickersRef.current.find((s) => s.id === stickerId);
    if (!placed) return false;
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return false;

    const dist = Math.max(
      16,
      Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
    );
    const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    const midX = (pts[0].x + pts[1].x) / 2;
    const midY = (pts[0].y + pts[1].y) / 2;

    placedDragRef.current = null;
    stickerHandleRef.current = null;
    panGestureRef.current = null;
    pinchGestureRef.current = null;
    pendingDeselectRef.current = false;
    setIsPanning(false);

    stickerPinchRef.current = {
      id: placed.id,
      startDist: dist,
      startAngle: angle,
      startMidX: midX,
      startMidY: midY,
      origX: placed.x,
      origY: placed.y,
      origScale: placed.scale,
      origRotation: placed.rotation,
    };
    return true;
  }, []);

  const handlePlacedStickerPointerDown = (
    e: React.PointerEvent,
    placed: PlacedSticker,
  ) => {
    e.stopPropagation();
    if (isDispensing) return;

    onSelectSticker(placed.id);
    selectedStickerIdRef.current = placed.id;
    pendingDeselectRef.current = false;

    try {
      printTrayRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Fallback safely if capture unavailable
    }

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      startTwoFingerStickerGesture(placed.id);
      return;
    }

    setDraggingPlacedId(placed.id);
    placedDragRef.current = {
      id: placed.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: placed.x,
      origY: placed.y,
    };
  };

  const handleStickerHandlePointerDown = (
    e: React.PointerEvent,
    placed: PlacedSticker,
  ) => {
    e.stopPropagation();
    if (isDispensing) return;
    const cardEl = cardSurfaceRef.current;
    if (!cardEl) return;

    const rect = cardEl.getBoundingClientRect();
    const centerX = rect.left + placed.x * rect.width;
    const centerY = rect.top + placed.y * rect.height;
    const startDist = Math.max(
      12,
      Math.hypot(e.clientX - centerX, e.clientY - centerY),
    );
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);

    onSelectSticker(placed.id);
    selectedStickerIdRef.current = placed.id;
    pendingDeselectRef.current = false;

    try {
      printTrayRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported capture
    }

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    placedDragRef.current = null;
    stickerHandleRef.current = {
      id: placed.id,
      pointerId: e.pointerId,
      centerX,
      centerY,
      startDist,
      startAngle,
      origScale: placed.scale,
      origRotation: placed.rotation,
    };
  };

  const clampPan = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      const maxPanX = Math.max(90, fittedPrint.width * currentZoom * 0.65);
      const maxPanY = Math.max(90, fittedPrint.height * currentZoom * 0.65);
      return {
        x: clamp(nextX, -maxPanX, maxPanX),
        y: clamp(nextY, -maxPanY, maxPanY),
      };
    },
    [fittedPrint.height, fittedPrint.width],
  );

  const setZoomSmooth = useCallback(
    (next: number) => {
      const clamped = clamp(Number(next.toFixed(2)), 1, 3);
      setZoom(clamped);
      if (clamped <= 1.02) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan((prev) => clampPan(prev.x, prev.y, clamped));
      }
    },
    [clampPan],
  );

  const handleStageWheel = (e: React.WheelEvent) => {
    if (isDispensing) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.0022;
    setZoomSmooth(zoomRef.current + delta);
  };

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (isDispensing) return;

    const target = e.currentTarget as HTMLElement;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      if (
        selectedStickerIdRef.current &&
        startTwoFingerStickerGesture(selectedStickerIdRef.current)
      ) {
        return;
      }

      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      panGestureRef.current = null;
      pendingDeselectRef.current = false;
      pinchGestureRef.current = {
        startDist: Math.max(20, dist),
        startZoom: zoomRef.current,
        startMidX: midX,
        startMidY: midY,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
      return;
    }

    if (activePointersRef.current.size === 1) {
      if (selectedStickerIdRef.current !== null) {
        pendingDeselectRef.current = true;
        panGestureRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          origPanX: panRef.current.x,
          origPanY: panRef.current.y,
        };
        pinchGestureRef.current = null;
        return;
      }

      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        if (zoomRef.current > 1.15) {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        } else {
          setZoom(2);
        }
        return;
      }
      lastTapRef.current = now;

      setIsPanning(true);
      panGestureRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
      pinchGestureRef.current = null;
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 1. Two-finger sticker pinch-to-scale + twist-to-rotate + translate
    if (activePointersRef.current.size === 2 && stickerPinchRef.current) {
      const g = stickerPinchRef.current;
      const cardEl = cardSurfaceRef.current;
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const nextScale = clamp(g.origScale * (dist / g.startDist), 0.45, 2.4);
      const angleDelta = normalizeAngleDeltaDeg(angle - g.startAngle);
      const nextRotation = snapAngleDeg(g.origRotation + angleDelta);

      const patch: Partial<PlacedSticker> = {
        scale: Number(nextScale.toFixed(2)),
        rotation: nextRotation,
      };

      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        patch.x = clamp(g.origX + (midX - g.startMidX) / rect.width, 0.04, 0.96);
        patch.y = clamp(g.origY + (midY - g.startMidY) / rect.height, 0.03, 0.97);
      }

      onUpdateSticker(g.id, patch);
      return;
    }

    // 2. Single-finger / mouse corner handle resize + rotate
    if (
      stickerHandleRef.current &&
      stickerHandleRef.current.pointerId === e.pointerId
    ) {
      const g = stickerHandleRef.current;
      const dist = Math.max(
        10,
        Math.hypot(e.clientX - g.centerX, e.clientY - g.centerY),
      );
      const angle = Math.atan2(e.clientY - g.centerY, e.clientX - g.centerX);
      const nextScale = clamp(g.origScale * (dist / g.startDist), 0.45, 2.4);
      const angleDelta = normalizeAngleDeltaDeg(angle - g.startAngle);
      onUpdateSticker(g.id, {
        scale: Number(nextScale.toFixed(2)),
        rotation: snapAngleDeg(g.origRotation + angleDelta),
      });
      return;
    }

    // 3. Single-finger / mouse sticker repositioning
    if (
      placedDragRef.current &&
      placedDragRef.current.pointerId === e.pointerId
    ) {
      const drag = placedDragRef.current;
      const cardEl = cardSurfaceRef.current;
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const dx = (e.clientX - drag.startClientX) / rect.width;
      const dy = (e.clientY - drag.startClientY) / rect.height;
      onUpdateSticker(drag.id, {
        x: clamp(drag.origX + dx, 0.04, 0.96),
        y: clamp(drag.origY + dy, 0.03, 0.97),
      });
      return;
    }

    // 4. Photocard pinch-to-zoom & pan
    if (activePointersRef.current.size === 2 && pinchGestureRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const g = pinchGestureRef.current;

      const nextZoom = clamp(g.startZoom * (dist / g.startDist), 1, 3);
      setZoom(nextZoom);
      setPan(
        clampPan(
          g.origPanX + (midX - g.startMidX),
          g.origPanY + (midY - g.startMidY),
          nextZoom,
        ),
      );
      return;
    }

    // 5. Photocard 1-finger pan
    if (activePointersRef.current.size === 1 && panGestureRef.current) {
      const g = panGestureRef.current;
      const moveDist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
      if (pendingDeselectRef.current) {
        if (moveDist < 8) return;
        pendingDeselectRef.current = false;
        onSelectSticker(null);
        setIsPanning(true);
      }
      const nextX = g.origPanX + (e.clientX - g.startX);
      const nextY = g.origPanY + (e.clientY - g.startY);
      setPan(clampPan(nextX, nextY, zoomRef.current));
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);

    if (placedDragRef.current?.pointerId === e.pointerId) {
      placedDragRef.current = null;
      setDraggingPlacedId(null);
    }
    if (stickerHandleRef.current?.pointerId === e.pointerId) {
      stickerHandleRef.current = null;
    }

    if (activePointersRef.current.size < 2) {
      stickerPinchRef.current = null;
      pinchGestureRef.current = null;
    }

    if (activePointersRef.current.size === 0) {
      if (pendingDeselectRef.current) {
        pendingDeselectRef.current = false;
        onSelectSticker(null);
      }
      panGestureRef.current = null;
      setIsPanning(false);
    }
  };

  const invZoomScale = zoom > 1 ? Number((1 / zoom).toFixed(3)) : 1;

  // Non-remounting paper settle when swapping cardstock finishes on the Print Desk
  const prevFinishRef = useRef<PaperFinishId>(finish);
  useEffect(() => {
    if (prevFinishRef.current === finish) return;
    prevFinishRef.current = finish;
    if (isDispensing) return;
    const el = cardSurfaceRef.current;
    if (!el) return;
    el.classList.remove('animate-duo-paper-settle');
    void el.offsetWidth;
    el.classList.add('animate-duo-paper-settle');
  }, [cardSurfaceRef, finish, isDispensing]);

  return (
    <section className="relative flex min-h-[250px] flex-1 flex-col items-center overflow-hidden bg-[#EAE5DA] px-3 pt-3 pb-3 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6">
      {/* Studio contact-sheet grid + warm enlarger spotlight */}
      <div
        aria-hidden="true"
        className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-70"
        style={{
          maskImage:
            'radial-gradient(ellipse 76% 74% at 50% 52%, black 18%, transparent 86%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 76% 74% at 50% 52%, black 18%, transparent 86%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[52%] left-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(250, 248, 242, 0.78) 0%, rgba(250, 248, 242, 0) 70%)',
        }}
      />

      {/* 3-Layer Dispenser Chute Stage: Lower Slot Hole (z-0) -> Emerging Photocard (z-10) -> Upper Hood (z-20) */}
      <div className="relative flex min-h-[200px] w-full flex-1 flex-col items-center">
        {/* LAYER 3 (z-20, IN FRONT of card): Upper printer hood & top slot lip (smoothly retracts upward after dispense) */}
        <div
          className={`dispenser-retract pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center ${
            printerDismissed ? 'is-dismissed' : ''
          }`}
        >
          <PhotoDispenserUpper
            layoutId={layoutId}
            isDispensing={isDispensing}
            cardWidthPx={dispensePrint.width}
            maxWidthPx={traySize.width - 8}
          />
        </div>

        {/* LAYER 1 (z-0, BEHIND card): Dark recessed exit hole & lower bezel chin (retracts in lockstep with upper hood) */}
        <div
          className={`dispenser-retract pointer-events-none absolute inset-x-0 top-[28px] z-0 ${
            printerDismissed ? 'is-dismissed' : ''
          }`}
        >
          <PhotoDispenserLower
            layoutId={layoutId}
            isDispensing={isDispensing}
            cardWidthPx={dispensePrint.width}
            maxWidthPx={traySize.width - 8}
          />
        </div>

        {/* LAYER 2 (z-10): Photocard Canvas Stage (clipped flush to slot lip while dispensing, full-stage when expanded) */}
        <div
          ref={printTrayRef}
          onWheel={handleStageWheel}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className={`relative z-10 flex min-h-[200px] w-full flex-1 select-none items-center justify-center overflow-hidden ${
            isDispensing
              ? 'cursor-default'
              : isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
          }`}
          style={{
            touchAction: 'none',
            clipPath: printerDismissed ? 'inset(0px 0px 0px 0px)' : 'inset(28px 0px 0px 0px)',
            transition: 'clip-path 440ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* GPU Pan + Scale Transform Layer (only promoted when zoomed/panned so resting card stays tack-sharp) */}
          <div
            className={`flex flex-shrink-0 items-center justify-center ${
              zoom !== 1 || pan.x !== 0 || pan.y !== 0 || isPanning
                ? 'will-change-transform'
                : ''
            }`}
            style={{
              transform:
                zoom !== 1 || pan.x !== 0 || pan.y !== 0 || isPanning
                  ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`
                  : !printerDismissed
                    ? 'translate3d(0, 22px, 0)'
                    : undefined,
              transformOrigin: 'center center',
              transition: isPanning || isDispensing
                ? 'none'
                : zoom !== 1 || pan.x !== 0 || pan.y !== 0
                  ? 'transform 140ms ease-out'
                  : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1) 40ms',
            }}
          >
            {/* Layout-Specific Mechanical Ejection Animation Wrapper */}
            <div
              ref={dispenseAnimRef}
              key={layoutId}
              className={`${dispenserSpec.animClass} relative flex flex-shrink-0 items-center justify-center`}
              style={
                {
                  '--dispense-start-y': `${-Math.round(
                    dispensePrint.height +
                      Math.max(0, (traySize.height - dispensePrint.height) / 2) +
                      48,
                  )}px`,
                } as React.CSSProperties
              }
            >
              {/* Physical Card Surface smoothly expanding from dispense size to full stage size */}
              <div
                ref={cardSurfaceRef}
                onAnimationEnd={() =>
                  cardSurfaceRef.current?.classList.remove(
                    'animate-duo-paper-settle',
                  )
                }
                className={`strip-paper-lift print-card-expand relative flex-shrink-0 rounded-[2px] bg-[#FAF9F6] ${
                  isDispensing ? 'is-dispensing' : ''
                } ${
                  libraryDragActive
                    ? libraryDragOverCard
                      ? 'ring-2 ring-[#181715] ring-offset-2 ring-offset-[#EAE5DA]'
                      : 'ring-1 ring-dashed ring-[#181715]/45 ring-offset-2 ring-offset-[#EAE5DA]'
                    : ''
                }`}
                style={{
                  width: `${fittedPrint.width}px`,
                  height: `${fittedPrint.height}px`,
                }}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block h-full w-full rounded-[2px]"
                />

                {/* Interactive Placed Stickers Overlay (pure DOM SVG, zero canvas redraws!) */}
                {stickers.map((placed) => {
                  const def = STICKERS[placed.stickerId];
                  if (!def) return null;
                  const sizePx =
                    ((def.baseSize * placed.scale) / geom.canvasWidth) *
                    fittedPrint.width;
                  const isSelected = selectedStickerId === placed.id;
                  const isLifted = draggingPlacedId === placed.id;

                  return (
                    <div
                      key={placed.id}
                      onPointerDown={(e) =>
                        handlePlacedStickerPointerDown(e, placed)
                      }
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 select-none cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'z-30 rounded-full ring-2 ring-[#181715] ring-offset-1 ring-offset-[#F4F1EA]/80'
                          : 'z-20'
                      }`}
                      style={{
                        left: `${placed.x * 100}%`,
                        top: `${placed.y * 100}%`,
                        width: `${sizePx}px`,
                        height: `${sizePx}px`,
                        touchAction: 'none',
                      }}
                    >
                      <div
                        className={`h-full w-full transition-[transform,filter] duration-150 ease-out ${
                          isLifted
                            ? 'drop-shadow-[0_10px_18px_rgba(20,17,14,0.34)]'
                            : 'drop-shadow-[0_2px_3px_rgba(20,17,14,0.22)]'
                        }`}
                        style={{
                          transform: `rotate(${placed.rotation}deg) scale(${isLifted ? 1.06 : 1})`,
                        }}
                      >
                        <div className="animate-sticker-pop h-full w-full">
                          <StickerSvg
                            stickerId={placed.stickerId}
                            className="h-full w-full"
                          />
                        </div>
                      </div>

                      {isSelected && (
                        <>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveSticker(placed.id);
                            }}
                            aria-label="Remove sticker"
                            className="absolute -top-2.5 -right-2.5 flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[#F4F1EA] bg-[#181715] text-[#F4F1EA] after:absolute after:-inset-2 after:content-[''] active:scale-[0.97] cursor-pointer"
                            style={{ transform: `scale(${invZoomScale})` }}
                          >
                            <X className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onPointerDown={(e) =>
                              handleStickerHandlePointerDown(e, placed)
                            }
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Drag to resize and rotate sticker"
                            className="absolute -right-2.5 -bottom-2.5 flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[#181715] bg-[#F4F1EA] text-[#181715] after:absolute after:-inset-2 after:content-[''] cursor-nwse-resize"
                            style={{
                              touchAction: 'none',
                              transform: `scale(${invZoomScale})`,
                            }}
                          >
                            <Maximize2 className="h-2.5 w-2.5" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Left Pill Zoom & Replay Toolbar */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1.5 sm:bottom-5 sm:left-5 sm:flex-row">
        <div className="inline-flex flex-col-reverse items-center rounded-full border border-[#181715]/14 bg-[#F4F1EA]/95 p-0.5 backdrop-blur-sm sm:flex-row">
          <HoverTip text="Zoom out">
            <button
              type="button"
              onClick={() => setZoomSmooth(zoom - 0.35)}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[#181715] transition-[transform,colors] duration-150 after:absolute after:-inset-1 after:content-[''] hover:bg-[#EAE5DA] active:scale-[0.95] cursor-pointer disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </HoverTip>

          <HoverTip text="Reset zoom & center photocard">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="w-8 py-0.5 text-center font-mono text-[10px] font-medium text-[#181715] tabular-nums cursor-pointer sm:w-auto sm:min-w-[44px] sm:px-1.5 sm:py-0 sm:text-[11px]"
            >
              <SubtleNumber value={Math.round(zoom * 100)} suffix="%" />
            </button>
          </HoverTip>

          <HoverTip text="Zoom in to inspect details (or pinch / scroll)">
            <button
              type="button"
              onClick={() => setZoomSmooth(zoom + 0.35)}
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[#181715] transition-[transform,colors] duration-150 after:absolute after:-inset-1 after:content-[''] hover:bg-[#EAE5DA] active:scale-[0.95] cursor-pointer disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </HoverTip>
        </div>

        <HoverTip text="Replay realistic photo dispensing animation">
          <button
            type="button"
            onClick={handleReplayDispense}
            aria-label="Replay print dispensing"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA]/95 text-[#181715] backdrop-blur-sm transition-[transform,colors] duration-150 after:absolute after:-inset-1 after:content-[''] hover:border-[#181715] active:scale-[0.95] cursor-pointer"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </HoverTip>
      </div>

      {/* Bottom-Right Live Photo Toggle Pill */}
      {liveAvailable && (
        <HoverTip
          text={
            playLive
              ? 'Live Photo is on — click to switch to Still mode'
              : 'Still mode — click to play Live Photo motion'
          }
          className="absolute right-3 bottom-3 z-20 sm:right-5 sm:bottom-5"
        >
          <button
            type="button"
            onClick={() => setPlayLive((p) => !p)}
            aria-label={
              playLive ? 'Turn Live Photo off (Still mode)' : 'Turn Live Photo on'
            }
            aria-pressed={playLive}
            className={`tactile-btn relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-medium backdrop-blur-sm after:absolute after:-inset-1 after:content-[''] cursor-pointer sm:px-3.5 ${
              playLive
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/14 bg-[#F4F1EA]/95 text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
            }`}
          >
            <LivePhotoIcon active={playLive} className="h-4 w-4 flex-shrink-0" />
            <span className="hidden sm:inline">Live Photo</span>
          </button>
        </HoverTip>
      )}
    </section>
  );
});
