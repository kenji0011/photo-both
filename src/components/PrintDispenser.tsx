import {
  BadgeCheck,
  Bookmark,
  ChevronDown,
  CircleDot,
  Download,
  Grip,
  Hash,
  Heart,
  Maximize2,
  Minus,
  PenLine,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import type { StudioHintsController } from '../hooks/useStudioHints';
import {
  canNativeShareFiles,
  exportAnimatedGif,
  exportHighResPng,
  exportStoryVideo,
  getSupportedVideoMimeType,
  hasLiveBurstFrames,
  shareFileNative,
  triggerBlobDownload,
  type ExportProgress,
} from '../lib/animatedExporter';
import {
  BURST_INTERVAL_MS,
  loadImageFromBlob,
  type DecodedImage,
} from '../lib/burstBuffer';
import { FILM_FILTERS, FILTER_ORDER } from '../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../lib/finishes';
import { LAYOUTS, getEffectiveLayout } from '../lib/layouts';
import {
  playDispenserFeed,
  playStickerPop,
  playToggleClick,
} from '../lib/sound';
import {
  STICKERS,
  STICKER_CATEGORIES,
  getStickersByCategory,
  preloadStickers,
} from '../lib/stickers';
import { renderStripToCanvas, type StripFrameInput } from '../lib/stripRenderer';
import type {
  CapturedShot,
  CustomizationOptions,
  FilterId,
  LayoutId,
  PlacedSticker,
  StampId,
  StickerCategoryId,
  StickerId,
} from '../types/booth';
import { HoverTip } from './HoverTip';
import { LivePhotoIcon } from './LivePhotoIcon';
import {
  DISPENSER_SPECS,
  PhotoDispenserLower,
  PhotoDispenserUpper,
} from './PhotoDispenserHousing';
import { SlidingPill, SlidingTabUnderline } from './SlidingIndicator';
import { StickerSvg } from './StickerSvg';
import { StudioHintPill } from './StudioHintPill';
import { ThemePreviewThumb } from './ThemePreviewThumb';

interface PrintDispenserProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  options: CustomizationOptions;
  onChangeOptions: (patch: Partial<CustomizationOptions>) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  muted: boolean;
  onBusyChange: (busy: boolean) => void;
  onStartNewSession: () => void;
  hints?: StudioHintsController;
}

type MobileDeskTab = 'stickers' | 'detail' | 'swap' | 'save';

const CAPTION_PRESETS = ['2026', 'BEST NIGHT', 'WITH YOU', 'MEMORIES'];

const STAMP_ITEMS: { id: StampId; label: string; tip: string }[] = [
  { id: 'tape', label: 'Tape', tip: 'Translucent matte masking tape pinned along the top edge' },
  { id: 'star', label: 'Star', tip: 'Minimalist four-point ink star on the footer margin' },
  { id: 'heart', label: 'Heart', tip: 'Fine editorial heart outline tucked near the footer' },
  { id: 'sparkle', label: 'Sparkle', tip: 'Delicate twin geometric sparkles in the top corner' },
  { id: 'approved', label: 'Approved', tip: 'Tilted vermilion rubber-ink studio approval stamp' },
];

interface DecodedPreviewStore {
  stills: (DecodedImage | null)[];
  bursts: DecodedImage[][];
  maxSteps: number;
}

interface LibraryDragState {
  stickerId: StickerId;
  pointerType: string;
  clientX: number;
  clientY: number;
  isOverCard: boolean;
}

interface PendingLibraryDrag {
  stickerId: StickerId;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  lifted: boolean;
  cancelled: boolean;
  holdTimer: number | null;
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

function StampIcon({ id }: { id: StampId }) {
  if (id === 'tape') return <Bookmark className="h-3.5 w-3.5" />;
  if (id === 'star') return <Star className="h-3.5 w-3.5" />;
  if (id === 'heart') return <Heart className="h-3.5 w-3.5" />;
  if (id === 'sparkle') return <Sparkles className="h-3.5 w-3.5" />;
  return <BadgeCheck className="h-3.5 w-3.5" />;
}

type DateMode = 'off' | 'quartz' | 'mono';

function DateModePillSwitch({
  value,
  muted,
  onChange,
}: {
  value: DateMode;
  muted: boolean;
  onChange: (next: DateMode) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, value);

  const activePillColor =
    value === 'quartz'
      ? 'bg-[#D9381E]'
      : value === 'mono'
        ? 'bg-[#181715]'
        : 'bg-[#57534C]';

  return (
    <div
      ref={trackRef}
      className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] p-0.5"
    >
      <SlidingPill rect={pillRect} className={activePillColor} />
      <HoverTip text="Hide date stamp from your photocard">
        <button
          type="button"
          data-pill-key="off"
          onClick={() => {
            playToggleClick(muted);
            onChange('off');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'off'
              ? 'text-[#FAF9F6]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Off
        </button>
      </HoverTip>
      <HoverTip text="Classic 90s quartz orange-red date burned onto the last photo">
        <button
          type="button"
          data-pill-key="quartz"
          onClick={() => {
            playToggleClick(muted);
            onChange('quartz');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'quartz'
              ? 'text-[#FAF9F6]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Orange
        </button>
      </HoverTip>
      <HoverTip text="Clean muted monospace date printed in the card footer">
        <button
          type="button"
          data-pill-key="mono"
          onClick={() => {
            playToggleClick(muted);
            onChange('mono');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'mono'
              ? 'text-[#F4F1EA]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Mono
        </button>
      </HoverTip>
    </div>
  );
}

export function PrintDispenser({
  layoutId,
  shots,
  options,
  onChangeOptions,
  onSwapSlots,
  muted,
  onBusyChange,
  onStartNewSession,
  hints,
}: PrintDispenserProps) {
  const layout = LAYOUTS[layoutId];
  const geom = getEffectiveLayout(layoutId, options.finish);
  const liveAvailable = useMemo(() => hasLiveBurstFrames(shots), [shots]);
  const videoCodec = useMemo(() => getSupportedVideoMimeType(), []);
  const nativeShareAvailable = useMemo(() => canNativeShareFiles(), []);
  const [swapOriginIdx, setSwapOriginIdx] = useState<number | null>(null);
  const [dragOriginIdx, setDragOriginIdx] = useState<number | null>(null);
  const [dragTargetIdx, setDragTargetIdx] = useState<number | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const printTrayRef = useRef<HTMLDivElement | null>(null);
  const cardSurfaceRef = useRef<HTMLDivElement | null>(null);
  const dispenseAnimRef = useRef<HTMLDivElement | null>(null);
  const decodedRef = useRef<DecodedPreviewStore | null>(null);

  const traySize = useMeasuredSize(printTrayRef, { width: 320, height: 320 });
  const fittedPrint = computeFittedSize(
    traySize.width,
    traySize.height,
    geom.canvasWidth,
    geom.canvasHeight,
    14,
  );

  // Dispensing animation state
  const [dispenseKey, setDispenseKey] = useState(1);
  const [isDispensing, setIsDispensing] = useState(true);
  const [stickerCategory, setStickerCategory] =
    useState<StickerCategoryId>('all');
  const visibleStickerIds = useMemo(
    () => getStickersByCategory(stickerCategory),
    [stickerCategory],
  );

  // Interactive Zoom & Pan state (works on mobile pinch/drag + desktop wheel/drag)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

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
  const lastTapRef = useRef<number>(0);

  // Interactive Drag-and-Drop Stickers state
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(
    null,
  );
  const [draggingPlacedId, setDraggingPlacedId] = useState<string | null>(null);
  const selectedStickerIdRef = useRef<string | null>(null);
  selectedStickerIdRef.current = selectedStickerId;
  const [libraryDrag, setLibraryDrag] = useState<LibraryDragState | null>(null);
  const pendingLibraryDragRef = useRef<PendingLibraryDrag | null>(null);
  const placedDragRef = useRef<PlacedStickerDragState | null>(null);
  const stickerHandleRef = useRef<StickerHandleTransformState | null>(null);
  const stickerPinchRef = useRef<StickerTwoFingerState | null>(null);
  const pendingDeselectRef = useRef(false);

  const [mobileTab, setMobileTab] = useState<MobileDeskTab>('stickers');
  const [openSwapDrawer, setOpenSwapDrawer] = useState<'none' | 'card' | 'film'>(
    'none',
  );
  const [mobileSwapKind, setMobileSwapKind] = useState<'card' | 'film'>('card');

  const mobileTabBarRef = useRef<HTMLDivElement | null>(null);
  const mobileSwapTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileTabRect = useSlidingIndicator(mobileTabBarRef, mobileTab);
  const mobileSwapRect = useSlidingIndicator(
    mobileSwapTrackRef,
    mobileSwapKind,
    `${mobileTab}-${options.finish}-${options.filter}`,
  );
  const [isReadyToRender, setIsReadyToRender] = useState(false);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);
  const [playLive, setPlayLive] = useState(liveAvailable);
  const [playbackStep, setPlaybackStep] = useState(0);

  const [activeExport, setActiveExport] = useState<
    'png' | 'print' | 'gif' | 'video' | null
  >(null);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    onBusyChange(activeExport !== null);
  }, [activeExport, onBusyChange]);

  // Keep options ref fresh for global pointer listeners during drag-and-drop
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const dispenserSpec = DISPENSER_SPECS[layoutId];

  // Trigger layout-specific mechanical dispenser audio & ejection phase on mount, layout change, or replay
  useEffect(() => {
    setIsDispensing(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    playDispenserFeed(mutedRef.current, layoutId);

    // Restart CSS keyframe in-place on replay without unmounting the preview <canvas>
    // (unmounting wiped the rendered bitmap and flashed a blank white card!)
    const animEl = dispenseAnimRef.current;
    if (animEl && dispenseKey > 1) {
      animEl.style.animation = 'none';
      void animEl.offsetWidth;
      animEl.style.animation = '';
    }

    const timer = window.setTimeout(() => {
      setIsDispensing(false);
    }, dispenserSpec.durationMs);
    return () => window.clearTimeout(timer);
  }, [dispenseKey, dispenserSpec.durationMs, layoutId]);

  const handleReplayDispense = () => {
    setSelectedStickerId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDispenseKey((k) => k + 1);
  };

  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setFontsLoadedTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsReadyToRender(false);

    async function decodeAll() {
      const stills: (DecodedImage | null)[] = [];
      const bursts: DecodedImage[][] = [];
      let maxBurstLen = 0;

      try {
        for (let i = 0; i < layout.slotCount; i++) {
          const shot = shots[i] ?? null;
          if (!shot) {
            stills.push(null);
            bursts.push([]);
            continue;
          }
          const decodedStill = await loadImageFromBlob(shot.stillBlob);
          if (cancelled) {
            decodedStill.cleanup();
            throw new Error('cancelled');
          }
          stills.push(decodedStill);

          const decodedBurst: DecodedImage[] = [];
          for (const b of shot.burstBlobs) {
            try {
              const db = await loadImageFromBlob(b);
              if (cancelled) {
                db.cleanup();
                throw new Error('cancelled');
              }
              decodedBurst.push(db);
            } catch (err) {
              if (cancelled || (err instanceof Error && err.message === 'cancelled')) {
                throw err;
              }
              // Skip any single unreadable burst frame without breaking the rest of the strip
            }
          }
          bursts.push(decodedBurst);
          if (decodedBurst.length > maxBurstLen) {
            maxBurstLen = decodedBurst.length;
          }
        }

        if (cancelled) return;

        if (decodedRef.current) {
          decodedRef.current.stills.forEach((s) => s?.cleanup());
          decodedRef.current.bursts.forEach((arr) =>
            arr.forEach((d) => d.cleanup()),
          );
        }

        const maxSteps = Math.max(1, maxBurstLen + 1);
        decodedRef.current = { stills, bursts, maxSteps };
        setPlaybackStep(maxSteps - 1);
        setIsReadyToRender(true);
      } catch {
        stills.forEach((s) => s?.cleanup());
        bursts.forEach((arr) => arr.forEach((d) => d.cleanup()));
      }
    }

    void decodeAll();

    return () => {
      cancelled = true;
      if (decodedRef.current) {
        decodedRef.current.stills.forEach((s) => s?.cleanup());
        decodedRef.current.bursts.forEach((arr) =>
          arr.forEach((d) => d.cleanup()),
        );
        decodedRef.current = null;
      }
    };
  }, [layout.slotCount, shots]);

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
  }, [isReadyToRender, liveAvailable, playLive, playbackStep]);

  // Compute native HiDPI backing scale dynamically so zoomed photocards stay razor-sharp
  // with zero CSS transform scaling blur.
  const displayWidth = Math.round(fittedPrint.width * zoom);
  const displayHeight = Math.round(fittedPrint.height * zoom);

  const dpr =
    typeof window !== 'undefined'
      ? Math.min(window.devicePixelRatio || 1, 2.5)
      : 1;
  const targetBackingW = fittedPrint.width * zoom * dpr;
  const quantizedScale = Math.ceil((targetBackingW / geom.canvasWidth) * 4) / 4;
  const isAnimatingLive = liveAvailable && playLive;
  const previewScale = isAnimatingLive
    ? clamp(quantizedScale, 0.75, 1.25)
    : clamp(quantizedScale, 1.0, 2.0);

  // Render preview canvas at native zoomed resolution (interactive DOM handles stickers at 60fps!)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const store = decodedRef.current;
    if (!canvas || !store || !isReadyToRender) return;

    const isStillMode = !liveAvailable || !playLive;
    const effectiveStep = isStillMode ? store.maxSteps - 1 : playbackStep;
    const isFinalPose = effectiveStep >= store.maxSteps - 1;

    const frames: (StripFrameInput | null)[] = [];
    for (let i = 0; i < layout.slotCount; i++) {
      const shot = shots[i] ?? null;
      const still = store.stills[i];
      if (!shot || !still) {
        frames.push(null);
        continue;
      }

      const burst = store.bursts[i];
      if (isFinalPose || burst.length === 0) {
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
          Math.floor((effectiveStep / Math.max(1, store.maxSteps - 1)) * burst.length),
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

    // Pass includePlacedStickers = false on live preview canvas because placed stickers
    // render as crisp interactive 60fps SVG overlays right above this canvas!
    renderStripToCanvas(
      canvas,
      layoutId,
      frames,
      options,
      previewScale,
      effectiveStep,
      false,
    );
  }, [
    dispenseKey,
    fontsLoadedTick,
    isReadyToRender,
    layout.slotCount,
    layoutId,
    liveAvailable,
    options,
    playLive,
    playbackStep,
    previewScale,
    shots,
  ]);

  /* ---------------- STICKER PLACEMENT & DRAG-AND-DROP ENGINE ---------------- */

  const addStickerAt = useCallback(
    (stickerId: StickerId, x: number, y: number) => {
      const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextSticker: PlacedSticker = {
        id,
        stickerId,
        x: clamp(x, 0.06, 0.94),
        y: clamp(y, 0.04, 0.96),
        scale: 1,
        rotation: Math.round((Math.random() - 0.5) * 14),
      };
      onChangeOptions({
        stickers: [...optionsRef.current.stickers, nextSticker],
      });
      setSelectedStickerId(id);
      hints?.markSeen('print-stickers');
      playStickerPop(mutedRef.current);
      void preloadStickers([stickerId]);
    },
    [hints, onChangeOptions],
  );

  const updateSticker = useCallback(
    (id: string, patch: Partial<PlacedSticker>) => {
      onChangeOptions({
        stickers: optionsRef.current.stickers.map((s) =>
          s.id === id ? { ...s, ...patch } : s,
        ),
      });
    },
    [onChangeOptions],
  );

  const removeSticker = useCallback(
    (id: string) => {
      playToggleClick(mutedRef.current);
      onChangeOptions({
        stickers: optionsRef.current.stickers.filter((s) => s.id !== id),
      });
      setSelectedStickerId((curr) => (curr === id ? null : curr));
    },
    [onChangeOptions],
  );

  const getGhostPoint = useCallback(
    (clientX: number, clientY: number, pointerType: string) => ({
      x: clientX,
      // Lift touch ghost slightly above fingertip so users see exact drop position
      y: pointerType === 'mouse' ? clientY : clientY - 38,
    }),
    [],
  );

  const checkOverCard = useCallback((x: number, y: number): boolean => {
    const cardEl = cardSurfaceRef.current;
    if (!cardEl) return false;
    const rect = cardEl.getBoundingClientRect();
    const nx = (x - rect.left) / rect.width;
    const ny = (y - rect.top) / rect.height;
    return nx >= -0.06 && nx <= 1.06 && ny >= -0.06 && ny <= 1.06;
  }, []);

  // Prevent page/carousel scroll ONLY after a touch hold has lifted a sticker into drag mode
  useEffect(() => {
    if (!libraryDrag) return;
    const preventScroll = (ev: TouchEvent) => {
      ev.preventDefault();
    };
    window.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      window.removeEventListener('touchmove', preventScroll);
    };
  }, [libraryDrag]);

  // Global hold-and-drag + scroll-friendly tap lifecycle for the sticker library
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const pending = pendingLibraryDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      pending.clientX = e.clientX;
      pending.clientY = e.clientY;

      if (!pending.lifted) {
        const dist = Math.hypot(
          e.clientX - pending.startX,
          e.clientY - pending.startY,
        );

        if (pending.pointerType === 'mouse') {
          if (dist > 6) {
            if (pending.holdTimer !== null) {
              window.clearTimeout(pending.holdTimer);
              pending.holdTimer = null;
            }
            pending.lifted = true;
            playToggleClick(mutedRef.current, true);
            const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
            setLibraryDrag({
              stickerId: pending.stickerId,
              pointerType: pending.pointerType,
              clientX: pt.x,
              clientY: pt.y,
              isOverCard: checkOverCard(pt.x, pt.y),
            });
          }
        } else if (dist > 9) {
          // User is swiping horizontally through the mobile sticker tray — yield cleanly to native scroll!
          if (pending.holdTimer !== null) {
            window.clearTimeout(pending.holdTimer);
            pending.holdTimer = null;
          }
          pending.cancelled = true;
          pendingLibraryDragRef.current = null;
        }
        return;
      }

      const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
      setLibraryDrag({
        stickerId: pending.stickerId,
        pointerType: pending.pointerType,
        clientX: pt.x,
        clientY: pt.y,
        isOverCard: checkOverCard(pt.x, pt.y),
      });
    };

    const finishGesture = (e: PointerEvent) => {
      const pending = pendingLibraryDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      if (pending.holdTimer !== null) {
        window.clearTimeout(pending.holdTimer);
        pending.holdTimer = null;
      }
      pendingLibraryDragRef.current = null;

      if (pending.lifted) {
        setLibraryDrag(null);
        if (e.type === 'pointerup') {
          const cardEl = cardSurfaceRef.current;
          const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
          if (cardEl) {
            const rect = cardEl.getBoundingClientRect();
            const nx = (pt.x - rect.left) / rect.width;
            const ny = (pt.y - rect.top) / rect.height;
            if (nx >= -0.06 && nx <= 1.06 && ny >= -0.06 && ny <= 1.06) {
              addStickerAt(pending.stickerId, nx, ny);
            }
          }
        }
        return;
      }

      // Quick tap/click without swiping -> smart staggered placement on the photocard
      if (!pending.cancelled && e.type === 'pointerup') {
        const count = optionsRef.current.stickers.length;
        const defaultX = 0.25 + ((count * 23) % 52) / 100;
        const defaultY = 0.16 + ((count * 17) % 62) / 100;
        addStickerAt(pending.stickerId, defaultX, defaultY);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
      const active = pendingLibraryDragRef.current;
      if (active?.holdTimer !== null && active?.holdTimer !== undefined) {
        window.clearTimeout(active.holdTimer);
      }
    };
  }, [addStickerAt, checkOverCard, getGhostPoint]);

  const handleLibraryStickerPointerDown = (
    e: React.PointerEvent,
    stickerId: StickerId,
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const prev = pendingLibraryDragRef.current;
    if (prev?.holdTimer !== null && prev?.holdTimer !== undefined) {
      window.clearTimeout(prev.holdTimer);
    }

    const pointerType = e.pointerType;
    const holdDelayMs = pointerType === 'mouse' ? 180 : 220;

    const pending: PendingLibraryDrag = {
      stickerId,
      pointerId: e.pointerId,
      pointerType,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      lifted: false,
      cancelled: false,
      holdTimer: null,
    };

    pending.holdTimer = window.setTimeout(() => {
      if (pendingLibraryDragRef.current !== pending || pending.cancelled) return;
      pending.holdTimer = null;
      pending.lifted = true;
      playToggleClick(mutedRef.current, true);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(12);
        } catch {
          // Ignore unsupported haptic environments
        }
      }
      const pt = getGhostPoint(pending.clientX, pending.clientY, pending.pointerType);
      setLibraryDrag({
        stickerId: pending.stickerId,
        pointerType: pending.pointerType,
        clientX: pt.x,
        clientY: pt.y,
        isOverCard: checkOverCard(pt.x, pt.y),
      });
    }, holdDelayMs);

    pendingLibraryDragRef.current = pending;
  };

  const startTwoFingerStickerGesture = useCallback((stickerId: string): boolean => {
    const placed = optionsRef.current.stickers.find((s) => s.id === stickerId);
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

    setSelectedStickerId(placed.id);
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

    setSelectedStickerId(placed.id);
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

  /* ---------------- ZOOM & FREE-PAN + MULTI-TOUCH STICKER ENGINE ---------------- */

  const clampPan = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      const maxPanX = Math.max(90, (fittedPrint.width * currentZoom) * 0.65);
      const maxPanY = Math.max(90, (fittedPrint.height * currentZoom) * 0.65);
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

    // Two fingers on stage: if a sticker is selected, pinch-resize & twist-rotate the sticker!
    // Otherwise pinch-zoom & pan the photocard itself.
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
        // Keep sticker selected briefly so a 2nd finger landing moments later smoothly enters
        // 2-finger sticker resize & rotate; a quick single tap releases selection on pointerup.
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

      // Double-tap / double-click toggles between 1× and 2× zoom when no sticker is selected
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        playToggleClick(muted);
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

    // 1. Two-finger sticker pinch-to-scale + two-finger twist-to-rotate + translate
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

      updateSticker(g.id, patch);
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
      updateSticker(g.id, {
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
      updateSticker(drag.id, {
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
        setSelectedStickerId(null);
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
        setSelectedStickerId(null);
      }
      panGestureRef.current = null;
      setIsPanning(false);
    }
  };

  const toggleStamp = (stampId: StampId) => {
    playToggleClick(muted);
    const exists = options.stamps.includes(stampId);
    const next = exists
      ? options.stamps.filter((s) => s !== stampId)
      : [...options.stamps, stampId];
    onChangeOptions({ stamps: next });
  };

  const makeFilenameBase = () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;
    return `koma-booth-${layoutId}-${stamp}`;
  };

  const handleDownloadPng = async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(muted, true);
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Rendering PNG', percent: 55 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
      triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
      setExportNotice('Saved high-resolution PNG.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to export PNG.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleSharePng = async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(muted, true);
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Preparing Share', percent: 60 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
      const shared = await shareFileNative(
        blob,
        `${makeFilenameBase()}.png`,
        'KOMA BOOTH Print',
      );
      if (!shared) {
        triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
        setExportNotice('Saved PNG to device.');
      }
    } catch (err) {
      const domErr = err as DOMException | undefined;
      if (domErr?.name !== 'AbortError') {
        setExportError('Share unavailable—use Download PNG instead.');
      }
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handlePrintCard = async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(muted, true);
    setActiveExport('print');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Preparing Print Sheet', percent: 60 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
      const imageUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const cleanup = () => {
          window.setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            URL.revokeObjectURL(imageUrl);
          }, 1200);
        };

        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        if (!doc || !win) {
          cleanup();
          reject(new Error('Browser blocked print preview.'));
          return;
        }

        doc.open();
        doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>KOMA Booth Print</title>
    <style>
      @page { margin: 8mm; }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      img {
        display: block;
        max-width: 100%;
        max-height: 96vh;
        width: auto;
        height: auto;
        object-fit: contain;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    </style>
  </head>
  <body>
    <img id="koma-print-img" alt="KOMA Booth Photocard" />
  </body>
</html>`);
        doc.close();

        const img = doc.getElementById('koma-print-img') as HTMLImageElement | null;
        if (!img) {
          cleanup();
          reject(new Error('Unable to prepare print image.'));
          return;
        }

        img.onload = () => {
          win.addEventListener('afterprint', cleanup, { once: true });
          try {
            win.focus();
            win.print();
            // Fallback cleanup for browsers that do not fire afterprint
            window.setTimeout(cleanup, 60_000);
            resolve();
          } catch (err) {
            cleanup();
            reject(err);
          }
        };
        img.onerror = () => {
          cleanup();
          reject(new Error('Could not load print sheet.'));
        };
        img.src = imageUrl;
      });

      setExportNotice('Sent photocard to your printer dialog.');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Unable to open print dialog—use Download PNG instead.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleDownloadGif = async () => {
    if (activeExport || !liveAvailable) return;
    hints?.markSeen('print-export');
    playToggleClick(muted, true);
    setActiveExport('gif');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Developing GIF', percent: 6 });

    try {
      const blob = await exportAnimatedGif(
        shots,
        layoutId,
        options,
        (progress) => setExportProgress(progress),
      );
      triggerBlobDownload(blob, `${makeFilenameBase()}-live.gif`);
      setExportNotice('Saved animated Live Burst GIF.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to encode GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleDownloadStoryVideo = async () => {
    if (activeExport || !liveAvailable || !videoCodec) return;
    hints?.markSeen('print-export');
    playToggleClick(muted, true);
    setActiveExport('video');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Recording Story', percent: 6 });

    try {
      const result = await exportStoryVideo(
        shots,
        layoutId,
        options,
        (progress) => setExportProgress(progress),
      );
      triggerBlobDownload(
        result.blob,
        `${makeFilenameBase()}-story.${result.extension}`,
      );
      setExportNotice(`Saved 9:16 Story Video (.${result.extension}).`);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Failed to record video. Try Animated GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const selectedSticker = useMemo(
    () => options.stickers.find((s) => s.id === selectedStickerId) ?? null,
    [options.stickers, selectedStickerId],
  );

  /* ---------------- REUSABLE STUDIO DESK SECTIONS ---------------- */

  const renderStickerLibraryPillBar = (variant: 'mobile' | 'desktop') => {
    const canScrollGrid = visibleStickerIds.length > (variant === 'mobile' ? 14 : 21);

    return (
      <div className="space-y-2.5">
        {variant === 'desktop' ? (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[13px] font-medium text-[#181715]">Stickers</h2>
              {options.stickers.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    onChangeOptions({ stickers: [] });
                    setSelectedStickerId(null);
                  }}
                  className="inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-[#181715]/14 bg-[#EAE5DA] px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#D9381E]/50 hover:text-[#D9381E] active:scale-[0.97] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                  <span className="tabular-nums">Clear ({options.stickers.length})</span>
                </button>
              ) : (
                <span className="font-mono text-[10px] text-[#57534C]/75 tabular-nums">
                  {visibleStickerIds.length}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-[#57534C]">
              {selectedSticker
                ? 'Drag the corner handle to resize & rotate'
                : 'Hold & drag onto your photocard, or click to place'}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-[#57534C]">
              {selectedSticker
                ? 'Pinch & twist with 2 fingers to resize or rotate'
                : 'Tap to place · Hold & drag onto your card'}
            </span>
            {options.stickers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onChangeOptions({ stickers: [] });
                  setSelectedStickerId(null);
                }}
                className="inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-[#181715]/14 bg-[#EAE5DA] px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#D9381E]/50 hover:text-[#D9381E] active:scale-[0.97] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                <span className="tabular-nums">Clear ({options.stickers.length})</span>
              </button>
            )}
          </div>
        )}

        {/* Unified Concentric Sticker Tray: Integrated Category Header + 7-Column Grid */}
        <div className="overflow-hidden rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/45">
          {variant === 'desktop' ? (
            <div
              role="tablist"
              aria-label="Sticker categories"
              className="grid grid-cols-4 gap-1 border-b border-[#181715]/8 bg-[#F4F1EA]/65 p-1.5"
            >
              {STICKER_CATEGORIES.map((cat) => {
                const active = stickerCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      playToggleClick(muted);
                      setStickerCategory(cat.id);
                    }}
                    className={`min-h-[30px] truncate rounded-[10px] px-2 text-[11.5px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] cursor-pointer ${
                      active
                        ? 'bg-[#181715] text-[#F4F1EA]'
                        : 'text-[#57534C] hover:bg-[#181715]/[0.06] hover:text-[#181715]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              role="tablist"
              aria-label="Sticker categories"
              className="flex items-center gap-1 overflow-x-auto border-b border-[#181715]/8 bg-[#F4F1EA]/65 p-1.5 pr-6 koma-no-scrollbar"
              style={{
                maskImage:
                  'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
              }}
            >
              {STICKER_CATEGORIES.map((cat) => {
                const active = stickerCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={(e) => {
                      playToggleClick(muted);
                      setStickerCategory(cat.id);
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        inline: 'center',
                        block: 'nearest',
                      });
                    }}
                    className={`min-h-[28px] flex-shrink-0 rounded-[10px] px-2.5 text-[11.5px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] cursor-pointer ${
                      active
                        ? 'bg-[#181715] text-[#F4F1EA]'
                        : 'text-[#57534C] hover:bg-[#181715]/[0.06] hover:text-[#181715]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="p-2 pt-1.5">
            <div
              key={stickerCategory}
              className={`animate-soft-fade grid grid-cols-7 gap-1 overflow-y-auto pr-0.5 koma-scroll ${
                variant === 'mobile'
                  ? selectedSticker
                    ? 'max-h-[88px]'
                    : 'max-h-[120px]'
                  : 'max-h-[152px]'
              }`}
              style={{
                ...(variant === 'mobile' ? { touchAction: 'pan-y' } : undefined),
                ...(canScrollGrid
                  ? {
                      maskImage:
                        'linear-gradient(180deg, black 0%, black 88%, transparent 100%)',
                      WebkitMaskImage:
                        'linear-gradient(180deg, black 0%, black 88%, transparent 100%)',
                    }
                  : undefined),
              }}
            >
              {visibleStickerIds.map((id) => {
                const preset = STICKERS[id];
                const isLifted = libraryDrag?.stickerId === id;
                const tile = (
                  <button
                    key={id}
                    type="button"
                    onPointerDown={(e) => handleLibraryStickerPointerDown(e, id)}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={`Hold and drag or tap to add ${preset.label} sticker`}
                    className={`group flex h-11 w-full select-none items-center justify-center rounded-lg transition-[transform,background-color,opacity] duration-150 cursor-grab active:cursor-grabbing ${
                      isLifted
                        ? 'scale-95 bg-[#EAE5DA] opacity-35'
                        : 'hover:bg-[#F4F1EA] active:scale-[0.97] active:bg-[#EAE5DA]'
                    }`}
                    style={
                      variant === 'mobile'
                        ? { touchAction: 'pan-y', WebkitTouchCallout: 'none' }
                        : undefined
                    }
                  >
                    <StickerSvg
                      stickerId={id}
                      className="pointer-events-none h-7 w-7 transition-transform duration-150 group-hover:scale-110"
                    />
                  </button>
                );

                return variant === 'desktop' ? (
                  <HoverTip
                    key={id}
                    text={`${preset.label} — ${preset.description}`}
                    className="flex w-full"
                  >
                    {tile}
                  </HoverTip>
                ) : (
                  tile
                );
              })}
            </div>
          </div>
        </div>

      {/* Selected Sticker Quick-Edit Pill Bar (Resize / Rotate / Delete) */}
      {selectedSticker && (
        <div
          key={selectedSticker.id}
          className="animate-panel-swap flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#181715] bg-[#EAE5DA] px-3 py-1.5"
        >
          <span className="text-xs font-medium text-[#181715]">
            {STICKERS[selectedSticker.stickerId].label}
          </span>
          <div className="flex items-center gap-1">
            <HoverTip text="Shrink sticker">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  updateSticker(selectedSticker.id, {
                    scale: clamp(selectedSticker.scale - 0.2, 0.45, 2.4),
                  });
                }}
                aria-label="Shrink sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Enlarge sticker">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  updateSticker(selectedSticker.id, {
                    scale: clamp(selectedSticker.scale + 0.2, 0.45, 2.4),
                  });
                }}
                aria-label="Enlarge sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Rotate left">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  updateSticker(selectedSticker.id, {
                    rotation: selectedSticker.rotation - 15,
                  });
                }}
                aria-label="Rotate sticker left"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Rotate right">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  updateSticker(selectedSticker.id, {
                    rotation: selectedSticker.rotation + 15,
                  });
                }}
                aria-label="Rotate sticker right"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Remove sticker">
              <button
                type="button"
                onClick={() => removeSticker(selectedSticker.id)}
                aria-label="Remove sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D9381E]/40 bg-[#F4F1EA] text-[#D9381E] hover:bg-[#D9381E] hover:text-[#FAF9F6] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
          </div>
        </div>
      )}
      </div>
    );
  };

  const renderPaperSwatches = () => (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-xs font-medium text-[#181715]">
          Themes &amp; seasons
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SEASONAL_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = options.finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted, true);
                    onChangeOptions({ finish: id });
                  }}
                  className={`group flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl border px-2.5 py-1.5 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                      : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
                  }`}
                >
                  {preset.seasonalMotif && (
                    <ThemePreviewThumb
                      motif={preset.seasonalMotif}
                      active={active}
                      compact
                    />
                  )}
                  <span className="truncate text-xs font-medium text-[#181715]">
                    {preset.shortLabel}
                  </span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-xs font-medium text-[#181715]">
          Studio classics
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {STUDIO_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = options.finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted, true);
                    onChangeOptions({ finish: id });
                  }}
                  className={`flex min-h-[40px] w-full items-center gap-2 rounded-full border px-3 py-1.5 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                      : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
                  }`}
                >
                  <span
                    className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/25"
                    style={{ backgroundColor: preset.paperHex }}
                  >
                    {preset.hasSprockets && (
                      <span className="h-2 w-0.5 bg-[#121410]" />
                    )}
                  </span>
                  <span className="truncate text-xs font-medium text-[#181715]">
                    {preset.shortLabel}
                  </span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>
    </div>
  );

  const distinctShotFilters = useMemo(() => {
    const seen = new Set<FilterId>();
    for (let i = 0; i < layout.slotCount; i++) {
      const shot = shots[i];
      if (shot) {
        seen.add(shot.filterId ?? options.filter);
      }
    }
    return Array.from(seen);
  }, [layout.slotCount, options.filter, shots]);

  const hasMixedShotFilters = distinctShotFilters.length > 1;
  const activeFilmLabel = options.applyFilterToAll
    ? FILM_FILTERS[options.filter].label
    : hasMixedShotFilters
      ? 'Mixed'
      : FILM_FILTERS[distinctShotFilters[0] ?? options.filter].label;

  const renderFilmPicker = () => (
    <div className="flex flex-wrap gap-1.5">
      {hasMixedShotFilters && (
        <HoverTip text="Keep each frame’s original captured film stock">
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              hints?.markSeen('print-mixed-film');
              onChangeOptions({ applyFilterToAll: false });
            }}
            className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              !options.applyFilterToAll
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
            }`}
          >
            As shot
          </button>
        </HoverTip>
      )}
      {FILTER_ORDER.map((id) => {
        const preset = FILM_FILTERS[id];
        const active = options.applyFilterToAll
          ? options.filter === id
          : !hasMixedShotFilters && (distinctShotFilters[0] ?? options.filter) === id;
        return (
          <HoverTip key={id} text={preset.description}>
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                hints?.markSeen('print-mixed-film');
                onChangeOptions({ filter: id, applyFilterToAll: true });
              }}
              className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
              }`}
            >
              {preset.label}
            </button>
          </HoverTip>
        );
      })}
    </div>
  );

  const dateMode: DateMode = !options.showDateStamp
    ? 'off'
    : options.dateStyle;

  const renderDetailsAndStamps = () => (
    <div className="space-y-3">
      {/* Caption Pill Input with Explicit Label + Quick One-Tap Memory Chips */}
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between px-1">
          <label
            htmlFor="koma-caption-input"
            className="text-xs font-medium text-[#181715]"
          >
            Footer note
          </label>
          <span className="font-mono text-[10px] text-[#57534C]/80 tabular-nums">
            {options.caption.length}/28
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 transition-colors focus-within:border-[#181715]">
          <PenLine className="h-3.5 w-3.5 flex-shrink-0 text-[#57534C]" />
          <input
            id="koma-caption-input"
            type="text"
            maxLength={28}
            value={options.caption}
            onChange={(e) => onChangeOptions({ caption: e.target.value })}
            placeholder="e.g. NAGCARLAN · 2026"
            className="min-w-0 flex-1 bg-transparent text-xs text-[#181715] placeholder:text-[#57534C]/60 focus:outline-none sm:text-sm"
          />
          {options.caption.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                onChangeOptions({ caption: '' });
              }}
              aria-label="Clear footer note"
              className="relative inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#57534C] transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-[#181715] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CAPTION_PRESETS.map((preset) => {
            const isCurrent = options.caption.trim().toUpperCase() === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onChangeOptions({ caption: isCurrent ? '' : preset });
                }}
                className={`flex-shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#D6D0C4] bg-[#EAE5DA]/60 text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Analog Date Row (Unified 3-way sliding pill) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#181715]/10 pt-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#181715]">Date stamp</div>
          <div className="truncate font-mono text-[10px] text-[#57534C] tabular-nums">
            {(() => {
              const now = new Date();
              const yyyy = now.getFullYear();
              const yy = String(yyyy).slice(-2);
              const mm = String(now.getMonth() + 1).padStart(2, '0');
              const dd = String(now.getDate()).padStart(2, '0');
              if (dateMode === 'quartz') return `Quartz '${yy} ${mm} ${dd}`;
              if (dateMode === 'mono') return `Mono ${yyyy}.${mm}.${dd}`;
              return 'Off';
            })()}
          </div>
        </div>
        <DateModePillSwitch
          value={dateMode}
          muted={muted}
          onChange={(next) => {
            if (next === 'off') {
              onChangeOptions({ showDateStamp: false });
            } else {
              onChangeOptions({ showDateStamp: true, dateStyle: next });
            }
          }}
        />
      </div>

      {/* Film & Frame Details Row */}
      <div className="grid grid-cols-3 gap-1.5 border-t border-[#181715]/10 pt-3">
        <HoverTip
          text="Print film-roll frame codes (01A–04A) below each shot"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ showFrameNumbers: !options.showFrameNumbers });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              options.showFrameNumbers
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <Hash className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Frame #</span>
          </button>
        </HoverTip>

        <HoverTip
          text="Adds fine 35mm analog grain across every photo frame"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ filmGrain: !options.filmGrain });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              options.filmGrain
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <Grip className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Grain</span>
          </button>
        </HoverTip>

        <HoverTip
          text="Adds subtle scanned negative specks and hairline dust"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ lightDust: !options.lightDust });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              options.lightDust
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <CircleDot className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Dust</span>
          </button>
        </HoverTip>
      </div>

      {/* Reorder / Swap Individual Photos on Photocard */}
      {onSwapSlots && layout.slotCount > 1 && (
        <div className="border-t border-[#181715]/10 pt-3.5">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#181715]">
              Reorder photos
            </span>
            <span className="text-[11px] text-[#57534C]">
              {swapOriginIdx !== null
                ? `Tap another frame to swap with 0${swapOriginIdx + 1}`
                : 'Drag or tap two frames'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 koma-no-scrollbar">
            {layout.slots.map((slot) => {
              const shot = shots[slot.index] ?? null;
              const isSelected = swapOriginIdx === slot.index;
              const isDropTarget =
                dragTargetIdx === slot.index && dragOriginIdx !== slot.index;
              return (
                <button
                  key={slot.index}
                  type="button"
                  draggable={Boolean(shot)}
                  onDragStart={(e) => {
                    if (!shot) return;
                    setDragOriginIdx(slot.index);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(slot.index));
                  }}
                  onDragOver={(e) => {
                    if (dragOriginIdx === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragTargetIdx !== slot.index) setDragTargetIdx(slot.index);
                  }}
                  onDragLeave={() => {
                    if (dragTargetIdx === slot.index) setDragTargetIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = dragOriginIdx;
                    setDragOriginIdx(null);
                    setDragTargetIdx(null);
                    if (from !== null && from !== slot.index) {
                      playToggleClick(muted);
                      onSwapSlots(from, slot.index);
                    }
                  }}
                  onDragEnd={() => {
                    setDragOriginIdx(null);
                    setDragTargetIdx(null);
                  }}
                  onClick={() => {
                    if (swapOriginIdx === null) {
                      if (!shot) return;
                      playToggleClick(muted);
                      setSwapOriginIdx(slot.index);
                    } else if (swapOriginIdx === slot.index) {
                      playToggleClick(muted);
                      setSwapOriginIdx(null);
                    } else {
                      playToggleClick(muted);
                      onSwapSlots(swapOriginIdx, slot.index);
                      setSwapOriginIdx(null);
                    }
                  }}
                  aria-label={`Photo slot ${slot.index + 1}`}
                  className={`relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border transition-all cursor-grab active:cursor-grabbing ${
                    isSelected || isDropTarget
                      ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                      : swapOriginIdx !== null
                        ? 'border-dashed border-[#181715]'
                        : 'border-[#D6D0C4] hover:border-[#181715]'
                  }`}
                >
                  {shot ? (
                    <img
                      src={shot.stillUrl}
                      alt={`Frame ${slot.index + 1}`}
                      draggable={false}
                      className="h-full w-full object-cover"
                      style={{
                        filter:
                          FILM_FILTERS[
                            options.applyFilterToAll
                              ? options.filter
                              : (shot.filterId ?? options.filter)
                          ].cssFilter,
                      }}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-[#EAE5DA] font-mono text-[10px] text-[#57534C]">
                      0{slot.index + 1}
                    </span>
                  )}
                  <span className="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-[#161513]/80 px-1 py-[1px] font-mono text-[9px] text-[#F4F1EA]">
                    0{slot.index + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Margin Ink Stamps Row */}
      <div className="border-t border-[#181715]/10 pt-3.5">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-xs font-medium text-[#181715]">
            Ink stamps
          </span>
          {options.stamps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                onChangeOptions({ stamps: [] });
              }}
              className="text-[11px] font-medium text-[#57534C] hover:text-[#181715] cursor-pointer"
            >
              Clear ({options.stamps.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STAMP_ITEMS.map((item) => {
            const selected = options.stamps.includes(item.id);
            return (
              <HoverTip key={item.id} text={item.tip}>
                <button
                  type="button"
                  onClick={() => toggleStamp(item.id)}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    selected
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
                  }`}
                >
                  <StampIcon id={item.id} />
                  <span>{item.label}</span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderExportActions = () => (
    <div className="space-y-2.5">
      {/* Primary Print PNG Export + Direct Printer + Native Share */}
      <div className="flex items-center gap-2">
        <HoverTip
          text={`Save full print-resolution PNG (${geom.canvasWidth}×${geom.canvasHeight}px)`}
          className="flex flex-1"
        >
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            disabled={activeExport !== null}
            className="tactile-btn flex min-h-[46px] w-full items-center justify-between gap-2 rounded-full border border-[#181715] bg-[#181715] px-4 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50 sm:px-5"
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4 flex-shrink-0" />
              <span>
                {activeExport === 'png' ? 'Rendering PNG…' : 'Download PNG'}
              </span>
            </span>
            <span className="hidden rounded-full bg-[#F4F1EA]/14 px-2 py-0.5 font-mono text-[10px] font-normal tracking-wider text-[#F4F1EA]/85 tabular-nums sm:inline">
              {geom.canvasWidth}×{geom.canvasHeight}
            </span>
          </button>
        </HoverTip>

        <HoverTip text="Send this photocard directly to your printer (or Save as PDF)">
          <button
            type="button"
            onClick={() => void handlePrintCard()}
            disabled={activeExport !== null}
            aria-label="Print photocard"
            className="tactile-btn inline-flex h-[46px] flex-shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
          >
            <Printer className="h-4 w-4 flex-shrink-0" />
            <span>{activeExport === 'print' ? 'Preparing…' : 'Print'}</span>
          </button>
        </HoverTip>

        {nativeShareAvailable && (
          <HoverTip text="Open your device share sheet or save straight to Photos">
            <button
              type="button"
              onClick={() => void handleSharePng()}
              disabled={activeExport !== null}
              aria-label="Share print"
              className="tactile-btn inline-flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#FAF9F6] text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </HoverTip>
        )}
      </div>

      {/* Motion Export Cards (Live GIF + 9:16 Story) */}
      {liveAvailable && (
        <div className="grid grid-cols-2 gap-2">
          <HoverTip
            text="Export a looping animated GIF combining each shot's 1.5s Live Burst"
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => void handleDownloadGif()}
              disabled={activeExport !== null}
              className="tactile-btn flex min-h-[50px] w-full items-center gap-2.5 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 text-left text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#D9381E]">
                <LivePhotoIcon active className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-[#181715]">
                  {activeExport === 'gif' ? 'Developing…' : 'Live GIF'}
                </span>
                <span className="block truncate text-[10.5px] text-[#57534C]">
                  Looping motion
                </span>
              </span>
            </button>
          </HoverTip>

          <HoverTip
            text={
              videoCodec
                ? 'Export a 9:16 vertical video clip ready for Instagram & TikTok Stories'
                : 'Video recording is unavailable in this browser—use Live GIF instead'
            }
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => void handleDownloadStoryVideo()}
              disabled={activeExport !== null || !videoCodec}
              className="tactile-btn flex min-h-[50px] w-full items-center gap-2.5 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 text-left text-[#181715] hover:border-[#181715] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#D9381E]">
                <Video className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-[#181715]">
                  {activeExport === 'video' ? 'Recording…' : '9:16 Story'}
                </span>
                <span className="block truncate text-[10.5px] text-[#57534C]">
                  Reels &amp; TikTok
                </span>
              </span>
            </button>
          </HoverTip>
        </div>
      )}

      {exportProgress && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#181715] tabular-nums">
            <span>{exportProgress.phase}</span>
            <span>{exportProgress.percent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D6D0C4]">
            <div
              className="h-full bg-[#D9381E] transition-all duration-150"
              style={{ width: `${exportProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {(exportNotice || exportError) && (
        <p
          className={`text-xs font-medium ${
            exportError ? 'text-[#B52D18]' : 'text-[#57534C]'
          }`}
        >
          {exportError ?? exportNotice}
        </p>
      )}

      {/* Clean Session Footer Bar (visually separated from primary Save/Export actions) */}
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#181715]/10 pt-3">
        <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#57534C]">
          {layout.shortLabel} — {PAPER_FINISHES[options.finish].shortLabel}
        </span>
        <button
          type="button"
          onClick={() => {
            playToggleClick(muted);
            onStartNewSession();
          }}
          disabled={activeExport !== null}
          className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-[#181715]/15 bg-[#F4F1EA] px-3.5 py-1.5 text-xs font-medium text-[#181715] transition-[transform,colors] duration-150 hover:border-[#181715] active:scale-[0.97] cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Start new session</span>
        </button>
      </div>
    </div>
  );

  const activeMobilePrintHint =
    !isDispensing && !libraryDrag && hints
      ? hints.getActiveHint(
          'dispenser',
          mobileTab === 'save'
            ? ['print-export']
            : mobileTab === 'swap'
              ? [
                  ...(hasMixedShotFilters
                    ? (['print-mixed-film'] as const)
                    : []),
                  'print-stickers',
                ]
              : [
                  ...(hasMixedShotFilters
                    ? (['print-mixed-film'] as const)
                    : []),
                  'print-stickers',
                  'print-export',
                ],
        )
      : null;

  const activeDesktopPrintHint =
    !isDispensing && !libraryDrag && hints
      ? hints.getActiveHint('dispenser', [
          ...(hasMixedShotFilters ? (['print-mixed-film'] as const) : []),
          'print-stickers',
          'print-export',
        ])
      : null;

  return (
    <>
      {/* Main Split: Generous Photocard Showcase Stage + Ergonomic Finishing Desk */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* PINNED INTERACTIVE PREVIEW STAGE */}
        <section className="relative flex min-h-[250px] flex-1 flex-col items-center overflow-hidden bg-[#EAE5DA]/80 px-3 pt-3 pb-3 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6">
          {/* LAYER 3 (z-20, IN FRONT of card): Upper printer hood & top slot lip */}
          <PhotoDispenserUpper
            layoutId={layoutId}
            isDispensing={isDispensing}
            cardWidthPx={fittedPrint.width}
            maxWidthPx={traySize.width - 8}
          />

          {/* 3-Layer Dispenser Chute Stage: Lower Slot Hole (z-0) -> Emerging Photocard (z-10) -> Upper Hood (z-20) */}
          <div className="relative flex min-h-[200px] w-full flex-1 flex-col items-center">
            {/* LAYER 1 (z-0, BEHIND card): Dark recessed exit hole & lower bezel chin */}
            <PhotoDispenserLower
              layoutId={layoutId}
              isDispensing={isDispensing}
              cardWidthPx={fittedPrint.width}
              maxWidthPx={traySize.width - 8}
            />

            {/* LAYER 2 (z-10): Photocard Canvas Stage clipped flush to the upper slot lip, gliding OVER the lower chin */}
            <div
              ref={printTrayRef}
              onWheel={handleStageWheel}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
              className={`relative z-10 flex min-h-[200px] w-full flex-1 select-none items-center justify-center overflow-hidden pt-5 ${
                isDispensing
                  ? 'cursor-default'
                  : isPanning
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
              }`}
              style={{ touchAction: 'none' }}
            >
              {/* Outer Pan Transform Layer (translation only — native card sizing prevents zoom blur!) */}
              <div
                className="flex flex-shrink-0 items-center justify-center"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                  transition: isPanning || isDispensing ? 'none' : 'transform 160ms ease-out',
                }}
              >
                {/* Layout-Specific Mechanical Ejection Animation Wrapper — kept mounted on replay so canvas never blanks */}
                <div
                  ref={dispenseAnimRef}
                  key={layoutId}
                  className={`${dispenserSpec.animClass} relative flex flex-shrink-0 items-center justify-center`}
                  style={
                    {
                      '--dispense-start-y': `${-Math.round(
                        displayHeight +
                          Math.max(0, (traySize.height - displayHeight) / 2) +
                          28,
                      )}px`,
                    } as React.CSSProperties
                  }
                >
                {/* Physical Card Surface (True native zoomed dimensions + sharp HiDPI Canvas + SVG Stickers) */}
                <div
                  ref={cardSurfaceRef}
                  className={`strip-paper-lift relative flex-shrink-0 rounded-[2px] bg-[#FAF9F6] ${
                    libraryDrag
                      ? libraryDrag.isOverCard
                        ? 'ring-2 ring-[#181715] ring-offset-2 ring-offset-[#EAE5DA]'
                        : 'ring-1 ring-dashed ring-[#181715]/45 ring-offset-2 ring-offset-[#EAE5DA]'
                      : ''
                  }`}
                  style={{
                    width: `${displayWidth}px`,
                    height: `${displayHeight}px`,
                    transition:
                      isPanning || isDispensing
                        ? 'none'
                        : 'width 180ms ease-out, height 180ms ease-out',
                  }}
                >
                  <canvas
                    ref={previewCanvasRef}
                    className="block h-full w-full rounded-[2px]"
                  />

                  {/* Interactive Placed Stickers Overlay */}
                  {options.stickers.map((placed) => {
                    const def = STICKERS[placed.stickerId];
                    if (!def) return null;
                    const sizePx =
                      ((def.baseSize * placed.scale) / geom.canvasWidth) *
                      displayWidth;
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
                                removeSticker(placed.id);
                              }}
                              aria-label="Remove sticker"
                              className="absolute -top-2.5 -right-2.5 flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[#F4F1EA] bg-[#181715] text-[#F4F1EA] after:absolute after:-inset-2 after:content-[''] active:scale-[0.97] cursor-pointer"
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
                              style={{ touchAction: 'none' }}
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

          {/* Bottom-Left Pill Zoom & Replay Toolbar (vertical rail on mobile, horizontal on desktop) */}
          <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1.5 sm:bottom-5 sm:left-5 sm:flex-row">
            <div className="inline-flex flex-col-reverse items-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA]/95 p-0.5 sm:flex-row">
              <HoverTip text="Zoom out">
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    setZoomSmooth(zoom - 0.35);
                  }}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#181715] transition-[transform,colors] duration-150 hover:bg-[#EAE5DA] active:scale-[0.97] cursor-pointer disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              </HoverTip>

              <HoverTip text="Reset zoom & center photocard">
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="w-8 py-0.5 text-center font-mono text-[10px] font-medium text-[#181715] tabular-nums cursor-pointer sm:w-auto sm:min-w-[44px] sm:px-1.5 sm:py-0 sm:text-[11px]"
                >
                  {Math.round(zoom * 100)}%
                </button>
              </HoverTip>

              <HoverTip text="Zoom in to inspect details (or pinch / scroll)">
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    setZoomSmooth(zoom + 0.35);
                  }}
                  disabled={zoom >= 3}
                  aria-label="Zoom in"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#181715] transition-[transform,colors] duration-150 hover:bg-[#EAE5DA] active:scale-[0.97] cursor-pointer disabled:opacity-35"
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA]/95 text-[#181715] transition-[transform,colors] duration-150 hover:border-[#181715] active:scale-[0.97] cursor-pointer"
              >
                <Printer className="h-4 w-4" />
              </button>
            </HoverTip>
          </div>

          {/* Bottom-Right iPhone-Style Live Photo Toggle Button (concentric rings / crossed out for Still) */}
          {liveAvailable && (
            <HoverTip
              text={
                playLive
                  ? 'Live Photo is on — click to switch to Still mode'
                  : 'Still mode — click to play 1.5s Live Photo motion'
              }
              className="absolute right-3 bottom-3 z-20 sm:right-5 sm:bottom-5"
            >
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  setPlayLive((p) => !p);
                }}
                aria-label={
                  playLive ? 'Turn Live Photo off (Still mode)' : 'Turn Live Photo on'
                }
                aria-pressed={playLive}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                  playLive
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#F4F1EA]/95 text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
                }`}
              >
                <LivePhotoIcon active={playLive} className="h-5 w-5" />
              </button>
            </HoverTip>
          )}
        </section>

        {/* MOBILE: Compact Readable 4-Tab Print Desk with Sliding Underline (< lg) */}
        <section className="flex flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:hidden">
          {activeMobilePrintHint && hints && (
            <div className="border-b border-[#181715]/10 bg-[#EAE5DA]/70 px-3 py-2">
              <StudioHintPill
                hint={activeMobilePrintHint}
                isTouchDevice={hints.isTouchDevice}
                tone="paper"
                showHideAll={hints.hasSeenAny}
                muted={muted}
                onDismiss={hints.dismiss}
                onDismissAll={hints.dismissAll}
                className="max-w-none shadow-none"
              />
            </div>
          )}
          <div
            ref={mobileTabBarRef}
            className="relative grid grid-cols-4 border-b border-[#D6D0C4]"
          >
            <SlidingTabUnderline rect={mobileTabRect} />
            {(
              [
                { id: 'stickers', label: 'Stickers' },
                { id: 'detail', label: 'Details' },
                { id: 'swap', label: 'Swap' },
                { id: 'save', label: 'Save' },
              ] as const
            ).map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-pill-key={tab.id}
                  onClick={() => {
                    playToggleClick(muted);
                    setMobileTab(tab.id);
                    hints?.clearStageRest('dispenser');
                  }}
                  className={`min-h-[44px] text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    active ? 'text-[#181715]' : 'text-[#57534C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-[224px] overflow-y-auto px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] koma-scroll">
            <div key={mobileTab} className="animate-panel-swap">
              {mobileTab === 'stickers' && renderStickerLibraryPillBar('mobile')}
              {mobileTab === 'detail' && renderDetailsAndStamps()}
              {mobileTab === 'swap' && (
                <div className="space-y-3">
                  <div
                    ref={mobileSwapTrackRef}
                    className="relative inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-0.5"
                  >
                    <SlidingPill
                      rect={mobileSwapRect}
                      className="bg-[#181715]"
                    />
                    <button
                      type="button"
                      data-pill-key="card"
                      onClick={() => {
                        playToggleClick(muted);
                        setMobileSwapKind('card');
                      }}
                      className={`relative z-10 min-h-[30px] rounded-full px-3.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                        mobileSwapKind === 'card'
                          ? 'text-[#F4F1EA]'
                          : 'text-[#57534C] hover:text-[#181715]'
                      }`}
                    >
                      Card · {PAPER_FINISHES[options.finish].shortLabel}
                    </button>
                    <button
                      type="button"
                      data-pill-key="film"
                      onClick={() => {
                        playToggleClick(muted);
                        setMobileSwapKind('film');
                      }}
                      className={`relative z-10 min-h-[30px] rounded-full px-3.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                        mobileSwapKind === 'film'
                          ? 'text-[#F4F1EA]'
                          : 'text-[#57534C] hover:text-[#181715]'
                      }`}
                    >
                      Film · {FILM_FILTERS[options.filter].label}
                    </button>
                  </div>
                  <div key={mobileSwapKind} className="animate-panel-swap">
                    {mobileSwapKind === 'card'
                      ? renderPaperSwatches()
                      : renderFilmPicker()}
                  </div>
                </div>
              )}
              {mobileTab === 'save' && renderExportActions()}
            </div>
          </div>
        </section>

        {/* DESKTOP: Ergonomic Finishing Desk with Smooth Collapsible Card & Film Swappers (lg+) */}
        <aside className="hidden w-[440px] flex-shrink-0 flex-col border-l border-[#181715]/12 bg-[#F4F1EA] lg:flex lg:min-h-0 xl:w-[480px]">
          <div
            className="flex-1 space-y-5 overflow-y-auto px-6 pt-5 pb-7 koma-scroll"
            style={{
              maskImage:
                'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
            }}
          >
            {activeDesktopPrintHint && hints && (
              <StudioHintPill
                hint={activeDesktopPrintHint}
                isTouchDevice={hints.isTouchDevice}
                tone="paper"
                showHideAll={hints.hasSeenAny}
                muted={muted}
                onDismiss={hints.dismiss}
                onDismissAll={hints.dismissAll}
                className="max-w-none shadow-none"
              />
            )}
            {/* Compact 1-Click Collapsible Swap Bar */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <HoverTip text="Switch your photocard theme or download another styled version">
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      setOpenSwapDrawer((curr) =>
                        curr === 'card' ? 'none' : 'card',
                      );
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                      openSwapDrawer === 'card'
                        ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                        : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-current/30"
                      style={{
                        backgroundColor: PAPER_FINISHES[options.finish].paperHex,
                      }}
                    />
                    <span>Card: {PAPER_FINISHES[options.finish].shortLabel}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        openSwapDrawer === 'card' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </HoverTip>

                <HoverTip text="Swap film stock filter non-destructively before exporting">
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      setOpenSwapDrawer((curr) =>
                        curr === 'film' ? 'none' : 'film',
                      );
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                      openSwapDrawer === 'film'
                        ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                        : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
                    }`}
                  >
                    <span>Film: {activeFilmLabel}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        openSwapDrawer === 'film' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </HoverTip>
              </div>

              <div
                aria-hidden={openSwapDrawer !== 'card'}
                className={`drawer-collapse ${openSwapDrawer === 'card' ? 'is-open' : ''}`}
              >
                <div className="drawer-collapse-inner">
                  <div className="mt-3 rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/55 p-3.5">
                    {renderPaperSwatches()}
                  </div>
                </div>
              </div>

              <div
                aria-hidden={openSwapDrawer !== 'film'}
                className={`drawer-collapse ${openSwapDrawer === 'film' ? 'is-open' : ''}`}
              >
                <div className="drawer-collapse-inner">
                  <div className="mt-3 rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/55 p-3.5">
                    {renderFilmPicker()}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#181715]/10 pt-4">
              {renderStickerLibraryPillBar('desktop')}
            </div>

            <div className="border-t border-[#181715]/10 pt-4">
              <h2 className="mb-2.5 text-[13px] font-medium text-[#181715]">
                Caption &amp; finishing
              </h2>
              {renderDetailsAndStamps()}
            </div>
          </div>

          <div className="border-t border-[#181715]/12 bg-[#EAE5DA] px-6 py-4">
            {renderExportActions()}
          </div>
        </aside>
      </div>

      {/* Floating Portal Drag Ghost when holding & dragging a sticker out of the library */}
      {libraryDrag &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${libraryDrag.clientX}px`,
              top: `${libraryDrag.clientY}px`,
            }}
          >
            <div
              className={`animate-sticker-pop flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-150 ${
                libraryDrag.isOverCard ? 'scale-110' : 'scale-95 opacity-85'
              }`}
              style={{
                filter: 'drop-shadow(0 8px 16px rgba(22, 21, 19, 0.32))',
              }}
            >
              <StickerSvg stickerId={libraryDrag.stickerId} className="h-14 w-14" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
