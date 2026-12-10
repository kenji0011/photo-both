import {
  ArrowLeftRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  SmilePlus,
  SwitchCamera,
  Upload,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import type { DuoSessionController } from '../hooks/useDuoSession';
import { useFaceFilterTracker } from '../hooks/useFaceFilterTracker';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import type { StudioHintsController } from '../hooks/useStudioHints';
import {
  BURST_FRAME_COUNT,
  BURST_INTERVAL_MS,
  RingBuffer,
  captureHighResStill,
  normalizeUploadedImage,
  sampleVideoFrameBlob,
} from '../lib/burstBuffer';
import { drawImageCover } from '../lib/cropMath';
import {
  captureDuoHighResStill,
  sampleDuoBurstFrameBlob,
} from '../lib/duoCompositor';
import {
  normalizeDuoPlacement,
  resolveDuoSlotOwner,
  type DuoSlotOwner,
} from '../lib/duoPlacement';
import {
  FACE_FILTERS,
  FACE_FILTER_ORDER,
} from '../lib/faceFilters';
import { FILM_FILTERS, FILTER_ORDER } from '../lib/filters';
import { PAPER_FINISHES } from '../lib/finishes';
import { LAYOUTS } from '../lib/layouts';
import {
  playCountdownTick,
  playShutterClick,
  playToggleClick,
} from '../lib/sound';
import type {
  CapturedShot,
  DuoPlacementId,
  FaceFilterId,
  FacingMode,
  FilterId,
  LayoutId,
  PaperFinishId,
  TimerMode,
} from '../types/booth';
import { DuoPlacementPicker } from './DuoPlacementPicker';
import { HoverTip } from './HoverTip';
import { LivePhotoIcon } from './LivePhotoIcon';
import { ShutterButton } from './ShutterButton';
import { SlidingPill } from './SlidingIndicator';
import { StudioHintPill } from './StudioHintPill';

interface CaptureBoothProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  onFilterChange: (filterId: FilterId) => void;
  shots: (CapturedShot | null)[];
  onSetSlotShot: (index: number, shot: CapturedShot | null) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  onClearAllShots: () => void;
  muted: boolean;
  onBusyChange: (busy: boolean) => void;
  onProceedToDispenser: () => void;
  duo?: DuoSessionController;
  remoteCountdown?: {
    slotIndex: number;
    secondsLeft: number | null;
    totalSlots: number;
  } | null;
  remoteFlashTick?: number;
  onOpenDuoModal?: () => void;
  onTimerModeSync?: (mode: TimerMode) => void;
  onLiveBurstSync?: (enabled: boolean) => void;
  duoPlacement?: DuoPlacementId;
  onDuoPlacementChange?: (placement: DuoPlacementId) => void;
  hints?: StudioHintsController;
}

const TIMER_OPTIONS: { value: TimerMode; label: string; tip: string }[] = [
  { value: 3, label: '3s', tip: '3-second countdown before each automatic shot' },
  { value: 5, label: '5s', tip: '5-second countdown with extra time for group poses' },
  { value: 0, label: 'Manual', tip: 'Snap one frame each time you click the shutter' },
];

const POSE_CUES = [
  'Strike your first pose',
  'Switch it up',
  'Give a peace sign',
  'Get playful',
  'Candid laugh',
  'Final frame',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function CaptureBooth({
  layoutId,
  finishId,
  filterId,
  onFilterChange,
  shots,
  onSetSlotShot,
  onSwapSlots,
  onClearAllShots,
  muted,
  onBusyChange,
  onProceedToDispenser,
  duo,
  remoteCountdown = null,
  remoteFlashTick = 0,
  onOpenDuoModal,
  onTimerModeSync,
  onLiveBurstSync,
  duoPlacement = 'alternate',
  onDuoPlacementChange,
  hints,
}: CaptureBoothProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];
  const filterPreset = FILM_FILTERS[filterId];

  const isDuoConnected = Boolean(duo?.isConnected);
  const isDuoHost = isDuoConnected && duo?.role === 'host';
  const isDuoGuest = isDuoConnected && duo?.role === 'guest';
  const isDuoActive = Boolean(
    duo && duo.role !== 'solo' && duo.status !== 'idle',
  );
  const duoSplitMode = duo?.splitMode ?? 'side-by-side';
  const duoSwapSides = duo?.swapSides ?? false;
  const effectiveDuoPlacement = normalizeDuoPlacement(layoutId, duoPlacement);

  const [facingMode, setFacingMode] = useState<FacingMode>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [timerMode, setTimerMode] = useState<TimerMode>(3);
  const [liveBurstEnabled, setLiveBurstEnabled] = useState(true);
  const [faceFilterId, setFaceFilterId] = useState<FaceFilterId>('none');
  const [faceTrayOpen, setFaceTrayOpen] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [targetedRetakeIdx, setTargetedRetakeIdx] = useState<number | null>(null);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [dragSlotIdx, setDragSlotIdx] = useState<number | null>(null);
  const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
  const [turnAlertBanner, setTurnAlertBanner] = useState<{
    key: number;
    slotIndex: number;
    kind: 'mine' | 'friend' | 'together';
  } | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewfinderBayRef = useRef<HTMLDivElement | null>(null);
  const faceOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const desktopFilmRef = useRef<HTMLDivElement | null>(null);
  const desktopFilmScrollRef = useRef<HTMLDivElement | null>(null);
  const faceTrayScrollRef = useRef<HTMLDivElement | null>(null);
  const faceTrayDragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    dragged: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, dragged: false });
  const [faceTrayScroll, setFaceTrayScroll] = useState({
    left: false,
    right: false,
  });
  const [desktopFilmScroll, setDesktopFilmScroll] = useState({
    left: false,
    right: false,
  });
  const desktopTimerRef = useRef<HTMLDivElement | null>(null);
  const mobileFilmRef = useRef<HTMLDivElement | null>(null);
  const mobileTimerRef = useRef<HTMLDivElement | null>(null);
  const spacePressTimerRef = useRef<number | null>(null);

  const desktopFilmRect = useSlidingIndicator(desktopFilmRef, filterId);
  const desktopTimerRect = useSlidingIndicator(desktopTimerRef, timerMode);
  const mobileFilmRect = useSlidingIndicator(mobileFilmRef, filterId);
  const mobileTimerRect = useSlidingIndicator(mobileTimerRef, timerMode);

  const baySize = useMeasuredSize(viewfinderBayRef, { width: 340, height: 280 });

  const syncFaceTrayScroll = useCallback(() => {
    const el = faceTrayScrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setFaceTrayScroll((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  const syncDesktopFilmScroll = useCallback(() => {
    const el = desktopFilmScrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setDesktopFilmScroll((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    onBusyChange(isCapturing);
  }, [isCapturing, onBusyChange]);

  const abortSessionRef = useRef(0);
  const isCapturingRef = useRef(false);
  const burstBufferRef = useRef<RingBuffer<Blob>>(new RingBuffer(BURST_FRAME_COUNT));
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplingLockRef = useRef(false);

  const mirrorRef = useRef(isMirrored);
  mirrorRef.current = isMirrored;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const liveBurstRef = useRef(liveBurstEnabled);
  liveBurstRef.current = liveBurstEnabled;
  const faceFilterRef = useRef<FaceFilterId>(faceFilterId);
  faceFilterRef.current = faceFilterId;
  const filterIdRef = useRef<FilterId>(filterId);
  filterIdRef.current = filterId;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const {
    videoRef,
    stream: cameraStream,
    status: cameraStatus,
    errorMessage,
    retry: retryCamera,
  } = useCamera({
    active: true,
    facingMode,
  });

  // Enable smooth desktop vertical mouse-wheel -> horizontal scrolling + overflow chevrons on Face AR tray
  useEffect(() => {
    const el = faceTrayScrollRef.current;
    if (!el || !faceTrayOpen || isCapturing) return;
    syncFaceTrayScroll();
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncFaceTrayScroll)
        : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      ro?.disconnect();
    };
  }, [faceTrayOpen, isCapturing, cameraStatus, syncFaceTrayScroll]);

  // Enable smooth desktop vertical mouse-wheel -> horizontal scrolling + overflow chevrons on Film picker
  useEffect(() => {
    const el = desktopFilmScrollRef.current;
    if (!el) return;
    syncDesktopFilmScroll();
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncDesktopFilmScroll)
        : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      ro?.disconnect();
    };
  }, [syncDesktopFilmScroll]);

  const duoRef = useRef(duo);
  duoRef.current = duo;
  const duoSplitModeRef = useRef(duoSplitMode);
  duoSplitModeRef.current = duoSplitMode;
  const duoSwapSidesRef = useRef(duoSwapSides);
  duoSwapSidesRef.current = duoSwapSides;
  const isDuoHostRef = useRef(isDuoHost);
  isDuoHostRef.current = isDuoHost;
  const isDuoGuestRef = useRef(isDuoGuest);
  isDuoGuestRef.current = isDuoGuest;

  useEffect(() => {
    onTimerModeSync?.(timerMode);
  }, [onTimerModeSync, timerMode]);

  useEffect(() => {
    onLiveBurstSync?.(liveBurstEnabled);
  }, [liveBurstEnabled, onLiveBurstSync]);

  // Attach incoming WebRTC MediaStream from peer into the remote <video> element
  useEffect(() => {
    const remoteEl = remoteVideoRef.current;
    const remoteStream = duo?.remoteStream ?? null;
    if (!remoteStream) {
      setRemoteVideoReady(false);
      if (remoteEl) {
        remoteEl.srcObject = null;
      }
      return;
    }
    if (!remoteEl) return;
    remoteEl.srcObject = remoteStream;
    void remoteEl.play().catch(() => {
      // Autoplay with muted + playsInline resolves on metadata
    });
  }, [duo?.remoteStream, isDuoConnected, duoSplitMode, duoSwapSides]);

  // Both Host & Guest hear synced countdown ticks & see shutter flash when their friend shoots
  const prevRemoteFlashRef = useRef(remoteFlashTick);
  useEffect(() => {
    if (!isDuoConnected) {
      prevRemoteFlashRef.current = remoteFlashTick;
      return;
    }
    if (remoteFlashTick !== prevRemoteFlashRef.current) {
      prevRemoteFlashRef.current = remoteFlashTick;
      setFlashKey((k) => k + 1);
      playShutterClick(mutedRef.current);
    }
  }, [isDuoConnected, remoteFlashTick]);

  const prevRemoteCountdownKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isDuoConnected || !remoteCountdown || remoteCountdown.secondsLeft === null) {
      prevRemoteCountdownKeyRef.current = null;
      return;
    }
    const key = `${remoteCountdown.slotIndex}-${remoteCountdown.secondsLeft}`;
    if (key !== prevRemoteCountdownKeyRef.current) {
      prevRemoteCountdownKeyRef.current = key;
      playCountdownTick(mutedRef.current, remoteCountdown.secondsLeft === 1);
    }
  }, [isDuoConnected, remoteCountdown]);

  const filledCount = useMemo(
    () => shots.slice(0, layout.slotCount).filter(Boolean).length,
    [shots, layout.slotCount],
  );
  const isComplete = filledCount >= layout.slotCount;

  const nextEmptyIndex = useMemo(() => {
    for (let i = 0; i < layout.slotCount; i++) {
      if (!shots[i]) return i;
    }
    return null;
  }, [shots, layout.slotCount]);

  const isTwoColGrid = layoutId === 'grid-2x2' || layoutId === 'grid-2x3';
  const fittedViewfinder = computeFittedSize(
    baySize.width,
    baySize.height,
    layout.slotAspect,
    1,
    12,
  );

  const isFriendCountingDown =
    isDuoConnected && !isCapturing && remoteCountdown !== null && remoteCountdown.secondsLeft !== null;
  const effectiveCountdown = isFriendCountingDown
    ? (remoteCountdown?.secondsLeft ?? null)
    : countdown;
  const effectiveSlotIdx = isFriendCountingDown
    ? (remoteCountdown?.slotIndex ?? null)
    : activeSlotIdx;
  const activeTargetSlot =
    effectiveSlotIdx ?? targetedRetakeIdx ?? nextEmptyIndex ?? 0;

  const activeSlotOwner: DuoSlotOwner = isDuoConnected
    ? resolveDuoSlotOwner(
        layoutId,
        effectiveDuoPlacement,
        activeTargetSlot,
        duoSwapSides,
      )
    : 'host';

  const isTogetherSplit = isDuoConnected && activeSlotOwner === 'both';
  const isLocalMainTurn =
    !isDuoConnected ||
    (isDuoHost && activeSlotOwner === 'host') ||
    (isDuoGuest && activeSlotOwner === 'guest');
  const isMyDuoTurn =
    !isDuoConnected ||
    (isTogetherSplit ? isDuoHost : isLocalMainTurn);
  const isWaitingForFriendTurn =
    isDuoConnected && !isMyDuoTurn && (!isComplete || targetedRetakeIdx !== null);

  const duoPlacementRef = useRef(effectiveDuoPlacement);
  duoPlacementRef.current = effectiveDuoPlacement;
  const activeTargetSlotRef = useRef(activeTargetSlot);
  activeTargetSlotRef.current = activeTargetSlot;
  const isMyDuoTurnRef = useRef(isMyDuoTurn);
  isMyDuoTurnRef.current = isMyDuoTurn;
  const isDuoConnectedRef = useRef(isDuoConnected);
  isDuoConnectedRef.current = isDuoConnected;

  // Trigger the editorial center-viewfinder turn popup whenever the active Duo turn changes
  const lastTurnAlertIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      !isDuoConnected ||
      cameraStatus !== 'ready' ||
      isCapturing ||
      isFriendCountingDown ||
      (isComplete && targetedRetakeIdx === null)
    ) {
      if (isCapturing || isFriendCountingDown) {
        setTurnAlertBanner(null);
      }
      return;
    }

    const kind: 'mine' | 'friend' | 'together' = isTogetherSplit
      ? 'together'
      : isMyDuoTurn
        ? 'mine'
        : 'friend';
    const turnId = `${layoutId}-${effectiveDuoPlacement}-${duoSwapSides}-${activeTargetSlot}-${filledCount}-${kind}`;
    if (lastTurnAlertIdRef.current === turnId) return;
    lastTurnAlertIdRef.current = turnId;

    if (kind !== 'friend') {
      playCountdownTick(mutedRef.current, false);
    }
    const key = Date.now();
    setTurnAlertBanner({
      key,
      slotIndex: activeTargetSlot,
      kind,
    });
    const timer = window.setTimeout(() => {
      setTurnAlertBanner((prev) => (prev?.key === key ? null : prev));
    }, 2450);
    return () => window.clearTimeout(timer);
  }, [
    activeTargetSlot,
    cameraStatus,
    duoSwapSides,
    effectiveDuoPlacement,
    filledCount,
    isCapturing,
    isComplete,
    isDuoConnected,
    isFriendCountingDown,
    isMyDuoTurn,
    isTogetherSplit,
    layoutId,
    targetedRetakeIdx,
  ]);

  const localOverlayWidth =
    isTogetherSplit && duoSplitMode === 'side-by-side'
      ? Math.max(1, Math.round(fittedViewfinder.width / 2))
      : fittedViewfinder.width;
  const localOverlayHeight =
    isTogetherSplit && duoSplitMode === 'top-bottom'
      ? Math.max(1, Math.round(fittedViewfinder.height / 2))
      : fittedViewfinder.height;

  const {
    status: faceTrackerStatus,
    detectedFaceCount,
    latestLandmarksRef,
    latestExpressionsRef,
    drawCapturedArOverlay,
  } = useFaceFilterTracker({
    videoRef,
    overlayCanvasRef: faceOverlayCanvasRef,
    active: cameraStatus === 'ready',
    faceFilterId,
    isMirrored,
    viewfinderWidth: localOverlayWidth,
    viewfinderHeight: localOverlayHeight,
  });

  // Publish local camera to peer when in Duo mode:
  // Zero-copy raw camera stream when Face AR is Off; lightweight 20fps canvas stream only when AR is active
  const publishDuoStream = duo?.publishLocalStream;
  useEffect(() => {
    if (!isDuoActive || !publishDuoStream || cameraStatus !== 'ready' || !cameraStream) {
      return;
    }

    const canCaptureCanvas =
      typeof HTMLCanvasElement !== 'undefined' &&
      typeof HTMLCanvasElement.prototype.captureStream === 'function';

    if (faceFilterId === 'none' || !canCaptureCanvas) {
      publishDuoStream(cameraStream);
      return;
    }

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const maxEdge = isMobile ? 480 : 640;
    const broadcastCanvas = document.createElement('canvas');
    broadcastCanvas.width = maxEdge;
    broadcastCanvas.height = Math.round((maxEdge * 3) / 4);
    const ctx = broadcastCanvas.getContext('2d');
    if (!ctx) {
      publishDuoStream(cameraStream);
      return;
    }

    const broadcastStream = broadcastCanvas.captureStream(20);
    publishDuoStream(broadcastStream);

    let cancelled = false;
    let rafId = 0;
    let lastDrawAt = 0;

    const drawLoop = (now: number) => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(drawLoop);
      if ((typeof document !== 'undefined' && document.hidden) || now - lastDrawAt < 50) {
        return;
      }

      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;
      lastDrawAt = now;

      const aspect = video.videoWidth / Math.max(1, video.videoHeight);
      const targetW = aspect >= 1 ? maxEdge : Math.max(240, Math.round(maxEdge * aspect));
      const targetH = aspect >= 1 ? Math.max(240, Math.round(maxEdge / aspect)) : maxEdge;
      if (broadcastCanvas.width !== targetW || broadcastCanvas.height !== targetH) {
        broadcastCanvas.width = targetW;
        broadcastCanvas.height = targetH;
      }

      drawImageCover(
        ctx,
        video,
        video.videoWidth,
        video.videoHeight,
        0,
        0,
        targetW,
        targetH,
        mirrorRef.current,
      );

      const activeFace = faceFilterRef.current;
      const faces = latestLandmarksRef.current;
      if (activeFace !== 'none' && faces.length > 0) {
        try {
          drawCapturedArOverlay(
            ctx,
            faces,
            latestExpressionsRef.current,
            activeFace,
            video.videoWidth,
            video.videoHeight,
            targetW,
            targetH,
            mirrorRef.current,
            now,
          );
        } catch {
          // Ignore single-frame overlay hiccup
        }
      }
    };

    rafId = window.requestAnimationFrame(drawLoop);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      broadcastStream.getTracks().forEach((t) => t.stop());
    };
  }, [
    cameraStatus,
    cameraStream,
    drawCapturedArOverlay,
    faceFilterId,
    isDuoActive,
    latestExpressionsRef,
    latestLandmarksRef,
    publishDuoStream,
    videoRef,
  ]);

  useEffect(() => {
    if (targetedRetakeIdx !== null && targetedRetakeIdx >= layout.slotCount) {
      setTargetedRetakeIdx(null);
    }
  }, [layout.slotCount, targetedRetakeIdx]);

  const buildFaceOverlayDrawer = useCallback(
    (video: HTMLVideoElement) => {
      const activeFaceFilter = faceFilterRef.current;
      const trackedFaces = latestLandmarksRef.current;
      if (activeFaceFilter === 'none' || trackedFaces.length === 0) {
        return undefined;
      }
      const frozenFaces = trackedFaces;
      const frozenExpressions = latestExpressionsRef.current;
      return (
        ctx: CanvasRenderingContext2D,
        targetW: number,
        targetH: number,
      ) => {
        drawCapturedArOverlay(
          ctx,
          frozenFaces,
          frozenExpressions,
          activeFaceFilter,
          video.videoWidth,
          video.videoHeight,
          targetW,
          targetH,
          mirrorRef.current,
          performance.now(),
        );
      };
    },
    [drawCapturedArOverlay, latestExpressionsRef, latestLandmarksRef],
  );

  useEffect(() => {
    return () => {
      abortSessionRef.current += 1;
      if (spacePressTimerRef.current !== null) {
        window.clearTimeout(spacePressTimerRef.current);
      }
    };
  }, []);

  // On-demand 1.5s Live Burst sampler:
  // - For 3s/5s timers: only encodes burst JPEGs during active capture (0 idle CPU/battery drain!)
  // - For Manual mode (0s): rolls gently while slots remain open and pauses when done or tab hidden
  const shouldSampleLiveBurst =
    cameraStatus === 'ready' &&
    liveBurstEnabled &&
    (!isDuoConnected || isMyDuoTurn) &&
    !(isComplete && targetedRetakeIdx === null) &&
    (timerMode === 0 || isCapturing);

  useEffect(() => {
    burstBufferRef.current.clear();
    samplingLockRef.current = false;

    if (!shouldSampleLiveBurst) {
      return;
    }

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const sampleIntervalMs =
      timerMode === 0 && isMobile ? Math.round(BURST_INTERVAL_MS * 1.2) : BURST_INTERVAL_MS;

    let cancelled = false;
    const sampleOneFrame = async () => {
      if (
        cancelled ||
        samplingLockRef.current ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        return;
      }
      const video = videoRef.current;
      const scratch = scratchCanvasRef.current;
      if (!video || !scratch) return;

      samplingLockRef.current = true;
      try {
        const currentLayout = layoutRef.current;
        const overlayDrawer = buildFaceOverlayDrawer(video);
        const remoteEl = remoteVideoRef.current;
        const remoteReady =
          remoteEl !== null &&
          remoteEl.readyState >= 2 &&
          remoteEl.videoWidth > 0;
        const owner: DuoSlotOwner = isDuoConnectedRef.current
          ? resolveDuoSlotOwner(
              currentLayout.id,
              duoPlacementRef.current,
              activeTargetSlotRef.current,
              duoSwapSidesRef.current,
            )
          : 'host';

        const blob =
          owner === 'both' && remoteReady
            ? await sampleDuoBurstFrameBlob(
                video,
                remoteEl,
                scratch,
                currentLayout.burstWidth,
                currentLayout.burstHeight,
                mirrorRef.current,
                false,
                duoSplitModeRef.current,
                duoSwapSidesRef.current,
                0.78,
                overlayDrawer,
              )
            : await sampleVideoFrameBlob(
                video,
                scratch,
                currentLayout.burstWidth,
                currentLayout.burstHeight,
                mirrorRef.current,
                0.78,
                overlayDrawer,
              );
        if (blob && !cancelled) {
          burstBufferRef.current.push(blob);
        }
      } catch {
        // Ignore single dropped sample
      } finally {
        samplingLockRef.current = false;
      }
    };

    void sampleOneFrame();
    const intervalId = window.setInterval(() => {
      void sampleOneFrame();
    }, sampleIntervalMs);

    return () => {
      cancelled = true;
      samplingLockRef.current = false;
      window.clearInterval(intervalId);
    };
  }, [
    activeSlotOwner,
    buildFaceOverlayDrawer,
    duoSplitMode,
    duoSwapSides,
    effectiveDuoPlacement,
    faceFilterId,
    facingMode,
    isMirrored,
    layoutId,
    shouldSampleLiveBurst,
    timerMode,
    videoRef,
  ]);

  const stopCaptureSequence = useCallback(() => {
    abortSessionRef.current += 1;
    isCapturingRef.current = false;
    setIsCapturing(false);
    setCountdown(null);
    setActiveSlotIdx(null);
    if (isDuoConnectedRef.current) {
      duoRef.current?.sendCountdownTick(0, null, layoutRef.current.slotCount);
    }
  }, []);

  const snapSingleSlot = useCallback(
    async (slotIndex: number): Promise<boolean> => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) {
        return false;
      }

      const currentLayout = layoutRef.current;
      const slot = currentLayout.slots[slotIndex];
      if (!slot) return false;

      const remoteEl = remoteVideoRef.current;
      const remoteReady =
        remoteEl !== null &&
        remoteEl.readyState >= 2 &&
        remoteEl.videoWidth > 0;
      const slotOwner: DuoSlotOwner = isDuoConnectedRef.current
        ? resolveDuoSlotOwner(
            currentLayout.id,
            duoPlacementRef.current,
            slotIndex,
            duoSwapSidesRef.current,
          )
        : 'host';
      const useTogetherSplit = slotOwner === 'both' && remoteReady;

      const burstBlobs = liveBurstRef.current
        ? burstBufferRef.current.snapshot()
        : [];
      // Clear ring buffer immediately after snapshotting so frames from this shot
      // never leak or duplicate into the next shot or a subsequent retake!
      burstBufferRef.current.clear();

      const MIN_LIVE_BURST_FRAMES = 4;
      if (liveBurstRef.current && burstBlobs.length < MIN_LIVE_BURST_FRAMES) {
        const fallbackCanvas = document.createElement('canvas');
        const needed = MIN_LIVE_BURST_FRAMES - burstBlobs.length;
        for (let f = 0; f < needed; f++) {
          try {
            const frameBlob = useTogetherSplit
              ? await sampleDuoBurstFrameBlob(
                  video,
                  remoteEl,
                  fallbackCanvas,
                  currentLayout.burstWidth,
                  currentLayout.burstHeight,
                  mirrorRef.current,
                  false,
                  duoSplitModeRef.current,
                  duoSwapSidesRef.current,
                  0.78,
                  buildFaceOverlayDrawer(video),
                )
              : await sampleVideoFrameBlob(
                  video,
                  fallbackCanvas,
                  currentLayout.burstWidth,
                  currentLayout.burstHeight,
                  mirrorRef.current,
                  0.78,
                  buildFaceOverlayDrawer(video),
                );
            if (frameBlob) {
              burstBlobs.push(frameBlob);
            }
          } catch {
            // Best-effort fallback frame
          }
          if (f < needed - 1) {
            await sleep(75);
          }
        }
      }

      setFlashKey((k) => k + 1);
      playShutterClick(mutedRef.current);
      if (isDuoConnectedRef.current) {
        duoRef.current?.sendShutterFlash(slotIndex);
      }

      const overlayDrawer = buildFaceOverlayDrawer(video);

      const stillBlob = useTogetherSplit
        ? await captureDuoHighResStill(
            video,
            remoteEl,
            slot.width,
            slot.height,
            mirrorRef.current,
            false,
            duoSplitModeRef.current,
            duoSwapSidesRef.current,
            overlayDrawer,
          )
        : await captureHighResStill(
            video,
            slot.width,
            slot.height,
            mirrorRef.current,
            overlayDrawer,
          );

      const shot: CapturedShot = {
        id: `${Date.now()}-${slotIndex}-${Math.random().toString(36).slice(2, 7)}`,
        stillBlob,
        stillUrl: URL.createObjectURL(stillBlob),
        burstBlobs,
        capturedAt: Date.now(),
        source: 'camera',
        filterId: filterIdRef.current,
      };

      onSetSlotShot(slotIndex, shot);
      if (isDuoConnectedRef.current) {
        void duoRef.current?.sendCapturedShot(slotIndex, shot);
      }
      return true;
    },
    [buildFaceOverlayDrawer, onSetSlotShot, videoRef],
  );

  const runCaptureForSlots = useCallback(
    async (targetSlots: number[]) => {
      if (cameraStatus !== 'ready' || targetSlots.length === 0 || isCapturingRef.current) {
        return;
      }

      const token = abortSessionRef.current + 1;
      abortSessionRef.current = token;
      isCapturingRef.current = true;
      setIsCapturing(true);
      setTurnAlertBanner(null);
      setUploadError(null);

      try {
        for (let i = 0; i < targetSlots.length; i++) {
          if (abortSessionRef.current !== token) return;
          const slotIndex = targetSlots[i];
          setActiveSlotIdx(slotIndex);

          if (timerMode > 0) {
            for (let sec: number = timerMode; sec >= 1; sec--) {
              if (abortSessionRef.current !== token) return;
              setCountdown(sec);
              playCountdownTick(mutedRef.current, sec === 1);
              if (isDuoConnectedRef.current) {
                duoRef.current?.sendCountdownTick(
                  slotIndex,
                  sec,
                  layoutRef.current.slotCount,
                );
              }
              await sleep(1000);
            }
            if (abortSessionRef.current !== token) return;
            setCountdown(null);
            if (isDuoConnectedRef.current) {
              duoRef.current?.sendCountdownTick(
                slotIndex,
                null,
                layoutRef.current.slotCount,
              );
            }
          }

          await snapSingleSlot(slotIndex);

          if (i < targetSlots.length - 1) {
            await sleep(750);
          }
        }
      } finally {
        if (abortSessionRef.current === token) {
          isCapturingRef.current = false;
          setIsCapturing(false);
          setCountdown(null);
          setActiveSlotIdx(null);
          setTargetedRetakeIdx(null);
          if (isDuoConnectedRef.current) {
            duoRef.current?.sendCountdownTick(0, null, layoutRef.current.slotCount);
          }
        }
      }
    },
    [cameraStatus, snapSingleSlot, timerMode],
  );

  const handleShutterPress = useCallback(() => {
    if (isDuoConnected && !isMyDuoTurn) return;
    if (isCapturing || isCapturingRef.current) {
      stopCaptureSequence();
      return;
    }
    if (cameraStatus !== 'ready') {
      fileInputRef.current?.click();
      return;
    }

    setFaceTrayOpen(false);
    setTurnAlertBanner(null);

    if (targetedRetakeIdx !== null) {
      void runCaptureForSlots([targetedRetakeIdx]);
      return;
    }

    // Never silently overwrite completed frames when no retake slot is explicitly armed
    if (nextEmptyIndex === null) {
      return;
    }

    // In Duo Booth, each shutter press snaps YOUR single turn so the next person can set their own countdown & snap
    if (isDuoConnected) {
      void runCaptureForSlots([nextEmptyIndex]);
      return;
    }

    if (timerMode === 0) {
      void runCaptureForSlots([nextEmptyIndex]);
      return;
    }

    const emptySlots: number[] = [];
    for (let i = 0; i < layout.slotCount; i++) {
      if (!shots[i]) emptySlots.push(i);
    }

    if (emptySlots.length > 0) {
      void runCaptureForSlots(emptySlots);
    }
  }, [
    cameraStatus,
    isCapturing,
    isDuoConnected,
    isMyDuoTurn,
    layout.slotCount,
    nextEmptyIndex,
    runCaptureForSlots,
    shots,
    stopCaptureSequence,
    targetedRetakeIdx,
    timerMode,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON')
      ) {
        return;
      }
      e.preventDefault();
      setIsSpacePressed(true);
      if (spacePressTimerRef.current !== null) {
        window.clearTimeout(spacePressTimerRef.current);
      }
      spacePressTimerRef.current = window.setTimeout(() => {
        setIsSpacePressed(false);
        spacePressTimerRef.current = null;
      }, 160);
      handleShutterPress();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleShutterPress]);

  const handleToggleFacing = () => {
    if (isCapturing) return;
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setIsMirrored(next === 'user');
  };

  const handleSelectRetakeSlot = (index: number) => {
    if (isCapturing || isCapturingRef.current) return;
    hints?.markSeen('shoot-retake-reorder');
    setSwapSourceIdx(null);
    burstBufferRef.current.clear();
    if (targetedRetakeIdx === index) {
      // Clicking an already-armed "Retake" / "Snap" slot triggers that single-slot retake
      // (instead of silently cancelling retake mode, which caused accidental full-strip overwrites!)
      if (cameraStatus === 'ready' && (!isDuoConnected || isMyDuoTurn)) {
        setFaceTrayOpen(false);
        setTurnAlertBanner(null);
        void runCaptureForSlots([index]);
      } else {
        setTargetedRetakeIdx(null);
      }
      return;
    }
    playToggleClick(muted);
    setTargetedRetakeIdx(index);
  };

  const handleTapSlotForSwap = (index: number) => {
    if (isCapturing || !onSwapSlots) return;
    hints?.markSeen('shoot-retake-reorder');
    setTargetedRetakeIdx(null);
    if (swapSourceIdx === null) {
      if (!shots[index]) return;
      playToggleClick(muted);
      setSwapSourceIdx(index);
      return;
    }
    if (swapSourceIdx === index) {
      playToggleClick(muted);
      setSwapSourceIdx(null);
      return;
    }
    playToggleClick(muted);
    onSwapSlots(swapSourceIdx, index);
    setSwapSourceIdx(null);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    hints?.markSeen('shoot-tools');
    stopCaptureSequence();
    setIsUploading(true);
    setUploadError(null);

    try {
      const imageFiles = Array.from(files).filter((f) =>
        f.type.startsWith('image/'),
      );
      if (imageFiles.length === 0) {
        setUploadError('Please choose valid JPG, PNG, or WebP images.');
        return;
      }

      const targetIndices: number[] = [];
      if (targetedRetakeIdx !== null) {
        targetIndices.push(targetedRetakeIdx);
      } else {
        for (let i = 0; i < layout.slotCount; i++) {
          if (!shots[i]) targetIndices.push(i);
        }
        if (targetIndices.length === 0) {
          for (let i = 0; i < layout.slotCount; i++) targetIndices.push(i);
        }
      }

      const count = Math.min(imageFiles.length, targetIndices.length);
      for (let i = 0; i < count; i++) {
        const slotIdx = targetIndices[i];
        const slot = layout.slots[slotIdx];
        const stillBlob = await normalizeUploadedImage(
          imageFiles[i],
          slot.width,
          slot.height,
        );
        const shot: CapturedShot = {
          id: `upload-${Date.now()}-${slotIdx}-${Math.random()
            .toString(36)
            .slice(2, 6)}`,
          stillBlob,
          stillUrl: URL.createObjectURL(stillBlob),
          burstBlobs: [],
          capturedAt: Date.now(),
          source: 'upload',
          filterId: filterIdRef.current,
        };
        onSetSlotShot(slotIdx, shot);
        if (isDuoConnectedRef.current) {
          await duoRef.current?.sendCapturedShot(slotIdx, shot);
        }
      }
      setTargetedRetakeIdx(null);
    } catch {
      setUploadError('Could not read one of the selected images.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const viewfinderStatus = useMemo(() => {
    if (isDuoGuest && duo?.transferProgress) {
      return `Syncing shot ${duo.transferProgress.slotIndex + 1}…`;
    }
    if (isDuoHost && duo?.isSendingShot) {
      return 'Sending live strip to friend…';
    }
    if ((isCapturing || isDuoGuest) && effectiveSlotIdx !== null) {
      return `Shot ${effectiveSlotIdx + 1} of ${layout.slotCount}`;
    }
    if (targetedRetakeIdx !== null) {
      return `Retaking shot ${targetedRetakeIdx + 1}`;
    }
    if (isComplete && !isCapturing) {
      return 'All shots taken — tap any frame to retake';
    }
    if (faceFilterId !== 'none') {
      if (faceTrackerStatus === 'loading') return 'Loading face filter…';
      if (faceTrackerStatus === 'error') return 'Face tracking unavailable';
      if (faceTrackerStatus === 'ready' && detectedFaceCount === 0) {
        return 'Look at camera';
      }
    }
    return null;
  }, [
    detectedFaceCount,
    duo?.isSendingShot,
    duo?.transferProgress,
    effectiveSlotIdx,
    faceFilterId,
    faceTrackerStatus,
    isCapturing,
    isComplete,
    isDuoGuest,
    isDuoHost,
    layout.slotCount,
    targetedRetakeIdx,
  ]);

  const activePoseCue = useMemo(() => {
    if (effectiveSlotIdx === null) return null;
    if (layout.slotCount === 1) return 'Strike a pose';
    if (effectiveSlotIdx === layout.slotCount - 1) return 'Final frame';
    return POSE_CUES[effectiveSlotIdx] ?? 'Strike a pose';
  }, [effectiveSlotIdx, layout.slotCount]);

  const highlightSlotIdx =
    effectiveSlotIdx ?? targetedRetakeIdx ?? nextEmptyIndex ?? null;

  // WYSIWYG split ordering: Host and Guest both see the exact same Left/Right (or Top/Bottom) placement as the printed card
  const localPanelFirst = isDuoGuest ? duoSwapSides : !duoSwapSides;

  const prevFilledCountRef = useRef(filledCount);
  useEffect(() => {
    if (prevFilledCountRef.current === 0 && filledCount > 0) {
      hints?.markSeen('shoot-film-live');
      hints?.clearStageRest('capture');
    }
    prevFilledCountRef.current = filledCount;
  }, [filledCount, hints]);

  const activeCaptureHint =
    !isCapturing &&
    effectiveCountdown === null &&
    cameraStatus === 'ready' &&
    !faceTrayOpen &&
    !turnAlertBanner &&
    !isWaitingForFriendTurn &&
    !viewfinderStatus &&
    hints
      ? hints.getActiveHint(
          'capture',
          filledCount === 0
            ? [
                'shoot-film-live',
                ...(!isDuoGuest ? (['shoot-tools'] as const) : []),
              ]
            : ['shoot-retake-reorder'],
        )
      : null;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => void handleFilesSelected(e.target.files)}
      />

      {flashKey > 0 && (
        <div
          key={flashKey}
          aria-hidden="true"
          className="animate-shutter-flash pointer-events-none fixed inset-0 z-50 bg-[#FAF9F6]"
        />
      )}

      {/* Main Studio Body */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT COLUMN: Darkroom Viewfinder + Streamlined Shutter Controls */}
        <section className="flex min-h-0 flex-1 flex-col lg:w-[68%]">
          {/* Matte Darkroom Viewfinder Bay (Dedicated optional top tip slot + unobstructed lens + utility bar) */}
          <div
            className="flex min-h-[210px] flex-1 flex-col bg-[#161513]"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFilesSelected(e.dataTransfer.files);
            }}
          >
            {/* Dedicated First-Timer Tip Slot Above the 4:3 Camera Lens (Zero Lens Overlap) */}
            {activeCaptureHint && hints && (
              <div className="flex flex-shrink-0 justify-center px-3 pt-2.5 sm:px-4 sm:pt-3 lg:px-6">
                <StudioHintPill
                  hint={activeCaptureHint}
                  isTouchDevice={hints.isTouchDevice}
                  tone="darkroom"
                  variant="card"
                  showHideAll={hints.hasSeenAny}
                  muted={muted}
                  onDismiss={hints.dismiss}
                  onDismissAll={hints.dismissAll}
                />
              </div>
            )}

            {/* Unobstructed Camera Frame Stage (ResizeObserver-fitted, zero overlap) */}
            <div
              ref={viewfinderBayRef}
              className="relative flex min-h-[168px] flex-1 items-center justify-center p-2.5 pb-1.5 sm:p-4 sm:pb-2 lg:p-6 lg:pb-3"
            >
              <div
                className="relative overflow-hidden border border-[#F4F1EA]/15 bg-[#0E0D0C] transition-[width,height] duration-300 ease-out"
                style={{
                  width: `${fittedViewfinder.width}px`,
                  height: `${fittedViewfinder.height}px`,
                }}
              >
                {/* Live Camera Surface: Solo Full-Frame, Turn-Based Duo (Main + PiP), or Polaroid Together Split */}
                <div
                  className={`relative flex h-full w-full ${
                    isTogetherSplit
                      ? duoSplitMode === 'top-bottom'
                        ? 'flex-col'
                        : 'flex-row'
                      : ''
                  }`}
                >
                  {/* Local Camera Panel (Full-frame on Solo / Your Turn, Half on Together, Corner PiP on Friend's Turn) */}
                  <div
                    className={
                      isTogetherSplit
                        ? `relative overflow-hidden ${
                            duoSplitMode === 'top-bottom'
                              ? 'h-1/2 w-full'
                              : 'h-full w-1/2'
                          } ${localPanelFirst ? 'order-1' : 'order-3'}`
                        : isDuoConnected && !isLocalMainTurn
                          ? 'absolute right-2.5 bottom-2.5 z-10 aspect-[4/3] w-[28%] max-w-[128px] overflow-hidden rounded-lg border border-[#F4F1EA]/45 bg-[#0E0D0C] shadow-md transition-all duration-200'
                          : 'relative h-full w-full overflow-hidden'
                    }
                  >
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className={`h-full w-full object-cover transition-opacity duration-200 ${
                        cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={{
                        filter: filterPreset.cssFilter,
                        transform: isMirrored ? 'scaleX(-1)' : 'none',
                      }}
                    />

                    {/* Real-Time Messenger-Style Face AR Overlay Canvas (hidden in tiny PiP to keep framing clean) */}
                    <canvas
                      ref={faceOverlayCanvasRef}
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-150 ${
                        cameraStatus === 'ready' &&
                        faceFilterId !== 'none' &&
                        (isTogetherSplit || isLocalMainTurn)
                          ? 'opacity-100'
                          : 'opacity-0'
                      }`}
                      style={{ filter: filterPreset.cssFilter }}
                    />

                    {isDuoConnected && cameraStatus === 'ready' && (
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 rounded-full bg-[#161513]/78 px-2.5 py-0.5 text-[10px] font-medium text-[#F4F1EA]">
                        You
                      </span>
                    )}
                  </div>

                  {/* Archival Hairline Split Seam (Polaroid "Together" mode only) */}
                  {isTogetherSplit && (
                    <div
                      aria-hidden="true"
                      className={`order-2 flex-shrink-0 bg-[#FAF9F6]/70 ${
                        duoSplitMode === 'top-bottom'
                          ? 'h-[1.5px] w-full'
                          : 'h-full w-[1.5px]'
                      }`}
                    />
                  )}

                  {/* Remote Friend Camera Panel (Always mounted when Duo connected so turn swaps never flicker) */}
                  {isDuoConnected && (
                    <div
                      className={
                        isTogetherSplit
                          ? `relative overflow-hidden bg-[#141311] ${
                              duoSplitMode === 'top-bottom'
                                ? 'h-1/2 w-full'
                                : 'h-full w-1/2'
                            } ${localPanelFirst ? 'order-3' : 'order-1'}`
                          : isLocalMainTurn
                            ? 'absolute right-2.5 bottom-2.5 z-10 aspect-[4/3] w-[28%] max-w-[128px] overflow-hidden rounded-lg border border-[#F4F1EA]/45 bg-[#141311] shadow-md transition-all duration-200'
                            : 'relative h-full w-full overflow-hidden bg-[#141311]'
                      }
                    >
                      <video
                        ref={remoteVideoRef}
                        playsInline
                        muted
                        autoPlay
                        onLoadedData={() => setRemoteVideoReady(true)}
                        onPlaying={() => setRemoteVideoReady(true)}
                        className={`h-full w-full object-cover transition-opacity duration-300 ${
                          remoteVideoReady ? 'opacity-100' : 'opacity-0'
                        }`}
                        style={{ filter: filterPreset.cssFilter }}
                      />

                      {!remoteVideoReady && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                          <Loader2
                            className="h-4 w-4 animate-spin text-[#A6A096]"
                            strokeWidth={1.75}
                          />
                          <span className="text-xs font-medium text-[#C4BEB4]">
                            Waiting for friend…
                          </span>
                        </div>
                      )}

                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 rounded-full bg-[#161513]/78 px-2.5 py-0.5 text-[10px] font-medium text-[#F4F1EA]">
                        Friend
                      </span>
                    </div>
                  )}
                </div>

                {cameraStatus === 'ready' && filterPreset.previewTint && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                    style={{ backgroundColor: filterPreset.previewTint }}
                  />
                )}

                {/* Subtle 1px Corner L-Brackets */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 sm:inset-3.5"
                >
                  <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
                  <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
                  <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
                  <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
                </div>

                {/* Transient Capture / Retake / Face-Prompt Badge (Top-Left, only when active) */}
                {cameraStatus === 'ready' && viewfinderStatus && (
                  <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center rounded-full bg-[#161513]/80 px-3 py-1 text-xs font-medium text-[#F4F1EA] tabular-nums sm:top-5 sm:left-5">
                    <span>{viewfinderStatus}</span>
                  </div>
                )}

                {/* Minimal Viewfinder Turn HUD (Your turn / Friend's turn / Both together) */}
                {turnAlertBanner && effectiveCountdown === null && (
                  <div
                    key={turnAlertBanner.key}
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4"
                  >
                    <div className="animate-turn-spotlight inline-flex items-baseline gap-3 rounded-full border border-[#F4F1EA]/16 bg-[#161513]/88 px-5 py-2.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md sm:px-6 sm:py-3">
                      <span className="font-editorial text-[26px] leading-none text-[#FAF9F6] sm:text-[32px]">
                        {turnAlertBanner.kind === 'together'
                          ? 'Both together'
                          : turnAlertBanner.kind === 'mine'
                            ? 'Your turn'
                            : 'Friend’s turn'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-px self-center bg-[#F4F1EA]/20"
                      />
                      <span className="font-mono text-xs font-medium text-[#C4BEB4] tabular-nums">
                        {String(turnAlertBanner.slotIndex + 1).padStart(2, '0')}/
                        {String(layout.slotCount).padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Joyful Countdown + Editorial Pose Cue */}
                {effectiveCountdown !== null && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#161513]/25">
                    <span
                      key={`${effectiveSlotIdx}-${effectiveCountdown}`}
                      className="animate-countdown-punch font-editorial text-[108px] leading-none text-[#FAF9F6] drop-shadow-[0_4px_16px_rgba(22,21,19,0.7)] sm:text-[148px] tabular-nums"
                    >
                      {effectiveCountdown}
                    </span>
                    {activePoseCue && (
                      <span className="mt-2 rounded-full bg-[#161513]/75 px-3.5 py-1 text-xs font-medium tracking-wide text-[#F4F1EA]">
                        {activePoseCue}
                      </span>
                    )}
                  </div>
                )}

                {/* Camera Permission / Fallback Overlay */}
                {cameraStatus !== 'ready' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#161513]/95 p-5 text-center text-[#F4F1EA]">
                    <Camera
                      className="mb-2.5 h-6 w-6 text-[#A6A096]"
                      strokeWidth={1.5}
                    />
                    {isComplete ? (
                      <>
                        <p className="font-editorial text-3xl text-[#F4F1EA]">
                          Photos Ready
                        </p>
                        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#C4BEB4]">
                          Your {finish.label} card is filled. Continue to customize and save.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={onProceedToDispenser}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-5 text-xs font-medium text-[#181715] cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Continue to Print</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA]/30 px-4 text-xs font-medium text-[#F4F1EA] cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Replace</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-editorial text-2xl text-[#F4F1EA] sm:text-3xl">
                          {cameraStatus === 'requesting'
                            ? 'Connecting Camera…'
                            : 'Camera Unavailable'}
                        </p>
                        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#C4BEB4]">
                          {cameraStatus === 'requesting'
                            ? 'Approve camera access in your browser, or upload photos from your gallery.'
                            : errorMessage ?? 'Upload photos from your device instead.'}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          {cameraStatus !== 'requesting' && (
                            <button
                              type="button"
                              onClick={retryCamera}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA]/30 px-4 text-xs font-medium text-[#F4F1EA] cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              <span>Retry</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-5 text-xs font-medium text-[#181715] cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload Photos</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Darkroom Camera Controls Below Preview (Never Covers Camera Feed) */}
            {cameraStatus === 'ready' && (
              <div className="flex flex-shrink-0 flex-col gap-2 px-3 pt-1 pb-2.5 sm:px-5 sm:pb-3">
                {/* Expandable Face AR Filter Pill Strip (wheel, drag & chevron scrollable on desktop) */}
                {faceTrayOpen && !isCapturing && (
                  <div className="animate-panel-swap mx-auto w-full max-w-2xl">
                    <div className="flex items-center gap-1 rounded-full border border-[#F4F1EA]/18 bg-[#201E1B] p-1">
                      {faceTrayScroll.left && (
                        <button
                          type="button"
                          onClick={() => {
                            faceTrayScrollRef.current?.scrollBy({
                              left: -220,
                              behavior: 'smooth',
                            });
                          }}
                          aria-label="Scroll face filters left"
                          className="hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#F4F1EA]/14 bg-[#161513] text-[#F4F1EA]/85 transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/50 hover:text-[#FAF9F6] active:scale-[0.97] cursor-pointer sm:inline-flex"
                        >
                          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      )}

                      <div
                        ref={faceTrayScrollRef}
                        onScroll={syncFaceTrayScroll}
                        onMouseDown={(e) => {
                          if (e.button !== 0) return;
                          const el = faceTrayScrollRef.current;
                          if (!el || el.scrollWidth <= el.clientWidth + 1) return;
                          faceTrayDragRef.current = {
                            active: true,
                            startX: e.clientX,
                            startScrollLeft: el.scrollLeft,
                            dragged: false,
                          };
                        }}
                        onMouseMove={(e) => {
                          const drag = faceTrayDragRef.current;
                          const el = faceTrayScrollRef.current;
                          if (!drag.active || !el) return;
                          const dx = e.clientX - drag.startX;
                          if (Math.abs(dx) > 6) {
                            drag.dragged = true;
                          }
                          if (drag.dragged) {
                            el.scrollLeft = drag.startScrollLeft - dx;
                          }
                        }}
                        onMouseUp={() => {
                          faceTrayDragRef.current.active = false;
                        }}
                        onMouseLeave={() => {
                          faceTrayDragRef.current.active = false;
                        }}
                        className="flex min-w-0 flex-1 select-none items-center gap-1.5 overflow-x-auto koma-no-scrollbar"
                        style={
                          faceTrayScroll.left && faceTrayScroll.right
                            ? {
                                maskImage:
                                  'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                                WebkitMaskImage:
                                  'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                              }
                            : faceTrayScroll.right
                              ? {
                                  maskImage:
                                    'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                                  WebkitMaskImage:
                                    'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                                }
                              : faceTrayScroll.left
                                ? {
                                    maskImage:
                                      'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
                                    WebkitMaskImage:
                                      'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
                                  }
                                : undefined
                        }
                      >
                        {FACE_FILTER_ORDER.map((id) => {
                          const preset = FACE_FILTERS[id];
                          const active = faceFilterId === id;
                          const pill = (
                            <button
                              key={id}
                              type="button"
                              onClick={(e) => {
                                if (faceTrayDragRef.current.dragged) {
                                  faceTrayDragRef.current.dragged = false;
                                  return;
                                }
                                playToggleClick(muted);
                                setFaceFilterId(id);
                                e.currentTarget.scrollIntoView({
                                  behavior: 'smooth',
                                  inline: 'center',
                                  block: 'nearest',
                                });
                              }}
                              className={`inline-flex min-h-[32px] flex-shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                                  : 'border-[#F4F1EA]/12 bg-[#161513] text-[#F4F1EA]/90 hover:border-[#F4F1EA]/50'
                              }`}
                            >
                              <svg
                                viewBox="-20 -20 40 40"
                                className="h-4 w-4 flex-shrink-0"
                                aria-hidden="true"
                                dangerouslySetInnerHTML={{
                                  __html: preset.iconSvg,
                                }}
                              />
                              <span>{preset.label}</span>
                              {preset.is3D && (
                                <span
                                  className={`font-mono text-[9px] font-semibold tracking-wider ${
                                    active
                                      ? 'text-[#57534C]'
                                      : 'text-[#E8C478]'
                                  }`}
                                >
                                  3D
                                </span>
                              )}
                            </button>
                          );

                          return (
                            <HoverTip
                              key={id}
                              text={preset.description}
                              className="inline-flex flex-shrink-0"
                            >
                              {pill}
                            </HoverTip>
                          );
                        })}
                      </div>

                      {faceTrayScroll.right && (
                        <button
                          type="button"
                          onClick={() => {
                            faceTrayScrollRef.current?.scrollBy({
                              left: 220,
                              behavior: 'smooth',
                            });
                          }}
                          aria-label="Scroll face filters right"
                          className="hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#F4F1EA]/14 bg-[#161513] text-[#F4F1EA]/85 transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/50 hover:text-[#FAF9F6] active:scale-[0.97] cursor-pointer sm:inline-flex"
                        >
                          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Darkroom Hardware Bar: Left = Duo Placement Picker, Right = Face AR / Mirror / Switch / Upload */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {isDuoConnected && duo && (
                      <DuoPlacementPicker
                        layoutId={layoutId}
                        placement={effectiveDuoPlacement}
                        swap={duoSwapSides}
                        editable={isDuoHost}
                        disabled={isCapturing}
                        muted={muted}
                        onChange={onDuoPlacementChange}
                        onToggleSwap={duo.toggleSwapSides}
                      />
                    )}

                    {duo?.status === 'disconnected' && onOpenDuoModal && (
                      <button
                        type="button"
                        onClick={onOpenDuoModal}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D9381E]/50 bg-[#D9381E]/18 px-3 text-[11px] font-medium text-[#FAF9F6] cursor-pointer"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Friend disconnected</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                  <HoverTip
                    text={
                      faceFilterId === 'none'
                        ? 'Live Face Filters — appears automatically when a face is detected'
                        : `Face Filter: ${FACE_FILTERS[faceFilterId].label} (tap to change or turn off)`
                    }
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playToggleClick(muted);
                        hints?.markSeen('shoot-tools');
                        setFaceTrayOpen((open) => !open);
                      }}
                      disabled={isCapturing}
                      aria-label="Toggle live face filters"
                      aria-expanded={faceTrayOpen}
                      className={`relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                        faceFilterId !== 'none'
                          ? 'border-[#F4F1EA] bg-[#F4F1EA] px-3 text-[#181715]'
                          : faceTrayOpen
                            ? 'w-9 border-[#F4F1EA]/75 bg-[#262420] text-[#F4F1EA]'
                            : 'w-9 border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] hover:border-[#F4F1EA]/55'
                      }`}
                    >
                      <SmilePlus
                        className="h-4 w-4 flex-shrink-0"
                        strokeWidth={1.75}
                      />
                      {faceFilterId !== 'none' && (
                        <span className="text-[11px] font-medium leading-none">
                          {FACE_FILTERS[faceFilterId].label}
                        </span>
                      )}
                    </button>
                  </HoverTip>

                  <HoverTip
                    text={
                      isMirrored
                        ? 'Mirror is on (selfie view applied to preview & print)'
                        : 'Mirror is off (true un-flipped camera view)'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playToggleClick(muted);
                        setIsMirrored((m) => !m);
                      }}
                      disabled={isCapturing}
                      aria-label={`Mirror camera (${isMirrored ? 'on' : 'off'})`}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                        isMirrored
                          ? 'border-[#F4F1EA]/60 bg-[#262420] text-[#F4F1EA]'
                          : 'border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA]/55 hover:text-[#F4F1EA]'
                      }`}
                    >
                      <FlipHorizontal2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </HoverTip>

                  <HoverTip text="Switch between front and rear camera">
                    <button
                      type="button"
                      onClick={handleToggleFacing}
                      disabled={isCapturing}
                      aria-label="Flip front and rear camera"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/55 active:scale-[0.97] cursor-pointer disabled:opacity-40"
                    >
                      <SwitchCamera className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </HoverTip>

                  {!isDuoGuest && (
                    <HoverTip text="Upload existing photos from your device instead of shooting">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isCapturing || isUploading}
                        aria-label="Upload photos from device"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/55 active:scale-[0.97] cursor-pointer disabled:opacity-40"
                      >
                        <Upload className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </HoverTip>
                  )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {uploadError && (
            <p className="border-t border-[#D9381E]/30 bg-[#D9381E]/10 px-4 py-1.5 text-center text-xs font-medium text-[#B52D18]">
              {uploadError}
            </p>
          )}

          {/* MOBILE: Clear Single-Glance Shot Tray + Film & Timer Deck + 3D Shutter Dock (< lg) */}
          <div className="flex flex-shrink-0 flex-col border-t border-[#181715]/10 bg-[#F4F1EA] lg:hidden">
            {/* Centered Shot Strip Row (Progress | Miniature Themed Photocard | Action) */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[#181715]/10 bg-[#EAE5DA]/85 px-3.5 py-2">
              <span className="justify-self-start font-mono text-[11px] font-medium text-[#57534C] tabular-nums">
                {filledCount}/{layout.slotCount}
              </span>

              <div
                className="inline-flex justify-self-center items-center gap-1 rounded-[4px] border p-1 shadow-[0_1px_2px_rgba(24,23,21,0.08)]"
                style={{
                  backgroundColor: finish.paperHex,
                  borderColor: finish.photoBorderHex,
                }}
              >
                {layout.slots.map((slot) => {
                  const shot = shots[slot.index] ?? null;
                  const isTargeted = targetedRetakeIdx === slot.index;
                  const isSwapOrigin = swapSourceIdx === slot.index;
                  const isHighlighted = highlightSlotIdx === slot.index;
                  const thumbWidth =
                    layout.slotCount >= 6
                      ? '32px'
                      : layout.slotAspect === 1
                        ? '40px'
                        : '48px';
                  return (
                    <button
                      key={slot.index}
                      type="button"
                      onClick={() => {
                        if (swapSourceIdx !== null) {
                          handleTapSlotForSwap(slot.index);
                        } else if (shot) {
                          handleSelectRetakeSlot(slot.index);
                        }
                      }}
                      aria-label={
                        swapSourceIdx !== null
                          ? `Swap with slot ${slot.index + 1}`
                          : shot
                            ? `Retake shot ${slot.index + 1}`
                            : `Empty slot ${slot.index + 1}`
                      }
                      className={`relative h-10 overflow-hidden rounded-[2px] border transition-colors ${
                        isSwapOrigin
                          ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                          : isTargeted
                            ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                            : swapSourceIdx !== null
                              ? 'border-dashed border-[#181715]'
                              : isHighlighted
                                ? 'border-[#181715]'
                                : 'border-black/20'
                      } ${shot || swapSourceIdx !== null ? 'cursor-pointer' : 'cursor-default'}`}
                      style={{
                        width: thumbWidth,
                        backgroundColor: finish.isDark ? '#201F1C' : '#DFD9CB',
                      }}
                    >
                      {shot ? (
                        <>
                          <div
                            key={shot.id}
                            className="animate-shot-develop h-full w-full"
                          >
                            <img
                              src={shot.stillUrl}
                              alt={`Shot ${slot.index + 1}`}
                              className="h-full w-full object-cover"
                              style={{
                                filter:
                                  FILM_FILTERS[shot.filterId ?? filterId].cssFilter,
                              }}
                            />
                          </div>
                          {isSwapOrigin ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-[#D9381E]/80 text-[9px] font-medium text-[#FAF9F6]">
                              Move
                            </span>
                          ) : isTargeted ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-[#161513]/75 text-[9px] font-medium text-[#F4F1EA]">
                              Retake
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span
                          className="flex h-full w-full items-center justify-center font-mono text-[11px] tabular-nums opacity-60"
                          style={{ color: finish.inkHex }}
                        >
                          0{slot.index + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center justify-end justify-self-end gap-1">
                {swapSourceIdx !== null ? (
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      setSwapSourceIdx(null);
                    }}
                    className="rounded-full border border-[#D9381E]/35 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
                  >
                    Cancel swap
                  </button>
                ) : targetedRetakeIdx !== null ? (
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      setTargetedRetakeIdx(null);
                    }}
                    className="rounded-full border border-[#D9381E]/35 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
                  >
                    Cancel
                  </button>
                ) : filledCount >= 2 && onSwapSlots && !isCapturing ? (
                  <button
                    type="button"
                    onClick={() => {
                      const firstFilled = shots.findIndex(Boolean);
                      if (firstFilled !== -1) handleTapSlotForSwap(firstFilled);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px] font-medium text-[#181715] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3 w-3" strokeWidth={1.75} />
                    <span>Swap</span>
                  </button>
                ) : filledCount > 0 && !isCapturing ? (
                  <span className="text-[11px] font-medium text-[#57534C]">
                    Tap to retake
                  </span>
                ) : (
                  <span className="font-mono text-[10px] font-medium text-[#57534C]">
                    {layout.shortLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Always-Visible Controls: Film Stock + Timer & Live (Zero Hidden Tabs) */}
            <div className="flex flex-col gap-2.5 bg-[#F4F1EA] px-3.5 py-2.5">
              {/* Film Stock Scroller with CSS Mask Edge Fade */}
              <div className="flex items-center gap-2.5">
                <span className="w-10 shrink-0 text-xs font-medium text-[#57534C]">
                  Film
                </span>
                <div
                  className="flex min-w-0 flex-1 items-center overflow-x-auto pr-7 koma-no-scrollbar"
                  style={{
                    maskImage:
                      'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
                  }}
                >
                  <div
                    ref={mobileFilmRef}
                    className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-0.5"
                  >
                    <SlidingPill rect={mobileFilmRect} className="bg-[#181715]" />
                    {FILTER_ORDER.map((id) => {
                      const f = FILM_FILTERS[id];
                      const active = id === filterId;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-pill-key={id}
                          onClick={(e) => {
                            playToggleClick(muted);
                            hints?.markSeen('shoot-film-live');
                            onFilterChange(id);
                            e.currentTarget.scrollIntoView({
                              behavior: 'smooth',
                              inline: 'center',
                              block: 'nearest',
                            });
                          }}
                          className={`relative z-10 min-h-[28px] flex-shrink-0 rounded-full px-2.5 text-[11px] font-medium transition-colors duration-200 cursor-pointer ${
                            active ? 'text-[#F4F1EA]' : 'text-[#57534C]'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Timer + Live Burst Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 shrink-0 text-xs font-medium text-[#57534C]">
                    Timer
                  </span>
                  <div
                    ref={mobileTimerRef}
                    className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-0.5"
                  >
                    <SlidingPill
                      rect={mobileTimerRect}
                      className="bg-[#181715]"
                    />
                    {TIMER_OPTIONS.map((opt) => {
                      const active = timerMode === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          data-pill-key={opt.value}
                          onClick={() => {
                            playToggleClick(muted);
                            setTimerMode(opt.value);
                          }}
                          disabled={isCapturing}
                          className={`relative z-10 min-h-[28px] flex-shrink-0 rounded-full px-3 text-[11px] font-medium transition-colors duration-200 cursor-pointer disabled:opacity-45 ${
                            active ? 'text-[#F4F1EA]' : 'text-[#57534C]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    hints?.markSeen('shoot-film-live');
                    setLiveBurstEnabled((v) => !v);
                  }}
                  disabled={isCapturing}
                  aria-pressed={liveBurstEnabled}
                  aria-label={
                    liveBurstEnabled
                      ? 'Live photo motion capture on'
                      : 'Live photo motion capture off'
                  }
                  className={`inline-flex min-h-[32px] flex-shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-45 ${
                    liveBurstEnabled
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/12 bg-[#EAE5DA] text-[#57534C]'
                  }`}
                >
                  <LivePhotoIcon active={liveBurstEnabled} className="h-3.5 w-3.5" />
                  <span>Live</span>
                </button>
              </div>
            </div>

            {/* Balanced 3-Column Thumb-Reachable Mechanical Shutter Dock */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-[#181715]/10 bg-[#EAE5DA] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="justify-self-start">
                {isDuoGuest ? (
                  <div />
                ) : filledCount > 0 ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        stopCaptureSequence();
                        setTargetedRetakeIdx(null);
                        onClearAllShots();
                      }}
                      disabled={isCapturing}
                      aria-label="Clear all shots"
                      className="tactile-btn inline-flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] hover:border-[#D9381E]/45 hover:text-[#D9381E] cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isCapturing || isUploading}
                      aria-label={
                        targetedRetakeIdx !== null
                          ? `Upload photo for slot ${targetedRetakeIdx + 1}`
                          : 'Upload photos from device'
                      }
                      className="tactile-btn inline-flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-xs font-medium text-[#181715] cursor-pointer disabled:opacity-40 min-[400px]:w-auto min-[400px]:px-3"
                    >
                      {isUploading ? (
                        <Loader2 className="h-3.5 w-3.5 flex-shrink-0 animate-spin" strokeWidth={1.75} />
                      ) : (
                        <Upload className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
                      )}
                      <span className="hidden min-[400px]:inline">
                        {isUploading ? 'Loading…' : 'Upload'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCapturing || isUploading}
                    className="tactile-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#181715]/12 bg-[#F4F1EA] px-3.5 text-xs font-medium text-[#181715] cursor-pointer disabled:opacity-40"
                  >
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>{isUploading ? 'Loading…' : 'Upload'}</span>
                  </button>
                )}
              </div>

              <div className="justify-self-center">
                {isWaitingForFriendTurn ? (
                  <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#181715]/12 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] tabular-nums">
                    {duo?.transferProgress ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin text-[#57534C]"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Users
                        className="h-3.5 w-3.5 text-[#57534C]"
                        strokeWidth={1.75}
                      />
                    )}
                    <span>
                      {duo?.transferProgress
                        ? `Receiving shot ${duo.transferProgress.slotIndex + 1}…`
                        : `Friend’s turn — 0${activeTargetSlot + 1}`}
                    </span>
                  </div>
                ) : (
                  <ShutterButton
                    isCapturing={isCapturing}
                    disabled={isUploading || (isComplete && targetedRetakeIdx === null)}
                    pressed={isSpacePressed}
                    size="lg"
                    ariaLabel={isCapturing ? 'Stop capture' : 'Take photo'}
                    onClick={handleShutterPress}
                  />
                )}
              </div>

              <div className="justify-self-end">
                <button
                  type="button"
                  onClick={() => {
                    stopCaptureSequence();
                    onProceedToDispenser();
                  }}
                  disabled={!isComplete || isCapturing}
                  className={`tactile-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-4 text-xs font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                    isComplete
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/12 bg-[#F4F1EA] text-[#57534C]'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Print</span>
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP: Streamlined Shutter Bar (lg+) */}
          <div className="hidden flex-shrink-0 flex-col border-t border-[#181715]/10 bg-[#EAE5DA] px-6 py-3.5 lg:flex">
            <div className="flex items-center justify-between gap-4">
              {/* Film Stock Quick Picker with Sliding Active Pill, Mouse-Wheel Scroll & Overflow Chevrons */}
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {desktopFilmScroll.left && (
                  <button
                    type="button"
                    onClick={() => {
                      desktopFilmScrollRef.current?.scrollBy({
                        left: -220,
                        behavior: 'smooth',
                      });
                    }}
                    aria-label="Scroll film stocks left"
                    className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#181715]/45 hover:text-[#181715] active:scale-[0.97] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}

                <div
                  ref={desktopFilmScrollRef}
                  onScroll={syncDesktopFilmScroll}
                  className="min-w-0 flex-1 overflow-x-auto koma-no-scrollbar"
                  style={
                    desktopFilmScroll.left && desktopFilmScroll.right
                      ? {
                          maskImage:
                            'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                          WebkitMaskImage:
                            'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                        }
                      : desktopFilmScroll.right
                        ? {
                            maskImage:
                              'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                            WebkitMaskImage:
                              'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                          }
                        : desktopFilmScroll.left
                          ? {
                              maskImage:
                                'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
                              WebkitMaskImage:
                                'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
                            }
                          : undefined
                  }
                >
                  <div
                    ref={desktopFilmRef}
                    className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#F4F1EA] p-0.5"
                  >
                    <SlidingPill
                      rect={desktopFilmRect}
                      className="bg-[#181715]"
                    />
                    {FILTER_ORDER.map((id) => {
                      const f = FILM_FILTERS[id];
                      const active = id === filterId;
                      return (
                        <HoverTip
                          key={id}
                          text={f.description}
                          className="inline-flex flex-shrink-0"
                        >
                          <button
                            type="button"
                            data-pill-key={id}
                            onClick={(e) => {
                              playToggleClick(muted);
                              hints?.markSeen('shoot-film-live');
                              onFilterChange(id);
                              e.currentTarget.scrollIntoView({
                                behavior: 'smooth',
                                inline: 'center',
                                block: 'nearest',
                              });
                            }}
                            className={`relative z-10 min-h-[30px] flex-shrink-0 rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                              active
                                ? 'text-[#F4F1EA]'
                                : 'text-[#57534C] hover:text-[#181715]'
                            }`}
                          >
                            {f.label}
                          </button>
                        </HoverTip>
                      );
                    })}
                  </div>
                </div>

                {desktopFilmScroll.right && (
                  <button
                    type="button"
                    onClick={() => {
                      desktopFilmScrollRef.current?.scrollBy({
                        left: 220,
                        behavior: 'smooth',
                      });
                    }}
                    aria-label="Scroll film stocks right"
                    className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#181715]/45 hover:text-[#181715] active:scale-[0.97] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Timer Sliding Pill + Live Burst */}
              <div className="flex flex-shrink-0 items-center gap-2">
                <div
                  ref={desktopTimerRef}
                  className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#F4F1EA] p-0.5"
                >
                  <SlidingPill
                    rect={desktopTimerRect}
                    className="bg-[#181715]"
                  />
                  {TIMER_OPTIONS.map((opt) => {
                    const active = timerMode === opt.value;
                    return (
                      <HoverTip key={opt.label} text={opt.tip}>
                        <button
                          type="button"
                          data-pill-key={opt.value}
                          onClick={() => {
                            playToggleClick(muted);
                            setTimerMode(opt.value);
                          }}
                          disabled={isCapturing}
                          className={`relative z-10 min-h-[30px] rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer disabled:opacity-45 ${
                            active
                              ? 'text-[#F4F1EA]'
                              : 'text-[#57534C] hover:text-[#181715]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      </HoverTip>
                    );
                  })}
                </div>

                <HoverTip text="Records a 1.5-second motion burst right before each snap for Animated GIF & Story exports">
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      hints?.markSeen('shoot-film-live');
                      setLiveBurstEnabled((v) => !v);
                    }}
                    disabled={isCapturing}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-45 ${
                      liveBurstEnabled
                        ? 'border-[#181715] bg-[#F4F1EA] text-[#181715]'
                        : 'border-[#181715]/12 bg-transparent text-[#57534C]'
                    }`}
                  >
                    <LivePhotoIcon active={liveBurstEnabled} className="h-4 w-4" />
                    <span>Live 1.5s</span>
                  </button>
                </HoverTip>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-t border-[#181715]/10 pt-3">
              <div className="text-xs text-[#57534C]">
                Selected card:{' '}
                <strong className="font-medium text-[#181715]">
                  {finish.label} — {layout.shortLabel}
                </strong>
              </div>

              <div className="justify-self-center">
                {isWaitingForFriendTurn ? (
                  <div className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#181715]/12 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] tabular-nums">
                    {duo?.transferProgress ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin text-[#57534C]"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Users
                        className="h-3.5 w-3.5 text-[#57534C]"
                        strokeWidth={1.75}
                      />
                    )}
                    <span>
                      {duo?.transferProgress
                        ? `Receiving shot ${duo.transferProgress.slotIndex + 1}…`
                        : `Friend’s turn — Frame 0${activeTargetSlot + 1}`}
                    </span>
                  </div>
                ) : (
                  <ShutterButton
                    isCapturing={isCapturing}
                    disabled={isUploading || (isComplete && targetedRetakeIdx === null)}
                    pressed={isSpacePressed}
                    size="md"
                    ariaLabel={
                      isCapturing ? 'Stop capture sequence' : 'Trigger shutter'
                    }
                    onClick={handleShutterPress}
                  />
                )}
              </div>

              <div className="flex justify-end text-xs text-[#57534C]">
                {isWaitingForFriendTurn
                  ? 'Waiting for your friend to snap'
                  : isDuoConnected && isMyDuoTurn && !isComplete
                    ? `Your turn — Frame 0${activeTargetSlot + 1}`
                    : targetedRetakeIdx !== null
                      ? `Retaking shot ${targetedRetakeIdx + 1}`
                      : isCapturing
                        ? 'Press shutter to stop'
                        : 'Press Space to snap'}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (Desktop 32%): Live Photocard Contact Sheet in Chosen Paper Theme */}
        <aside className="hidden w-[32%] flex-col border-l border-[#181715]/10 bg-[#EAE5DA] lg:flex lg:min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-[#181715]/10 px-5 py-3">
            <h2 className="text-sm font-medium text-[#181715]">
              Your photocard
            </h2>
            <div className="flex items-center gap-2.5">
              {swapSourceIdx !== null ? (
                <button
                  type="button"
                  onClick={() => setSwapSourceIdx(null)}
                  className="tactile-btn rounded-full border border-[#D9381E]/40 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] cursor-pointer"
                >
                  Cancel swap
                </button>
              ) : filledCount > 0 && !isDuoGuest ? (
                <button
                  type="button"
                  onClick={() => {
                    stopCaptureSequence();
                    setTargetedRetakeIdx(null);
                    onClearAllShots();
                  }}
                  disabled={isCapturing}
                  className="tactile-btn inline-flex items-center gap-1 rounded-full border border-[#181715]/12 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] hover:border-[#D9381E]/45 hover:text-[#B52D18] cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Clear shots</span>
                </button>
              ) : null}
              <span className="font-mono text-xs text-[#57534C] tabular-nums">
                {filledCount} / {layout.slotCount}
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center justify-start overflow-y-auto p-5 koma-scroll">
            {/* Styled Physical Photocard Preview Filling Live */}
            <div
              className="strip-paper-lift w-full max-w-[260px] rounded-[2px] p-3.5 pb-5"
              style={{
                backgroundColor: finish.paperHex,
                color: finish.inkHex,
              }}
            >
              <div
                className={
                  layoutId === 'grid-2x2'
                    ? 'grid grid-cols-2 gap-2'
                    : isTwoColGrid
                      ? 'grid grid-cols-2 gap-1.5'
                      : 'flex flex-col gap-1.5'
                }
              >
                {layout.slots.map((slot) => {
                  const shot = shots[slot.index] ?? null;
                  const isTargeted = targetedRetakeIdx === slot.index;
                  const isSwapOrigin = swapSourceIdx === slot.index;
                  const isDragOver = dragOverSlotIdx === slot.index && dragSlotIdx !== slot.index;
                  const isActive = effectiveSlotIdx === slot.index;
                  const isNext = !shot && nextEmptyIndex === slot.index;

                  return (
                    <div
                      key={slot.index}
                      draggable={Boolean(shot && onSwapSlots && !isCapturing)}
                      onDragStart={(e) => {
                        if (!shot || !onSwapSlots || isCapturing) return;
                        setDragSlotIdx(slot.index);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(slot.index));
                      }}
                      onDragOver={(e) => {
                        if (dragSlotIdx === null || !onSwapSlots) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSlotIdx !== slot.index) {
                          setDragOverSlotIdx(slot.index);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverSlotIdx === slot.index) {
                          setDragOverSlotIdx(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from = dragSlotIdx;
                        setDragSlotIdx(null);
                        setDragOverSlotIdx(null);
                        if (from !== null && from !== slot.index && onSwapSlots) {
                          playToggleClick(muted);
                          hints?.markSeen('shoot-retake-reorder');
                          onSwapSlots(from, slot.index);
                        }
                      }}
                      onDragEnd={() => {
                        setDragSlotIdx(null);
                        setDragOverSlotIdx(null);
                      }}
                      onClick={() => {
                        if (swapSourceIdx !== null) {
                          handleTapSlotForSwap(slot.index);
                        }
                      }}
                      className={`group relative overflow-hidden rounded-[2px] border transition-colors ${
                        isDragOver || isSwapOrigin || isTargeted || isActive
                          ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                          : swapSourceIdx !== null
                            ? 'cursor-pointer border-dashed border-[#181715]'
                            : isNext
                              ? 'border-[#181715]'
                              : ''
                      } ${shot && onSwapSlots && !isCapturing ? 'cursor-grab active:cursor-grabbing' : ''}`}
                      style={{
                        aspectRatio: `${layout.slotAspect}`,
                        borderColor:
                          isDragOver || isSwapOrigin || isTargeted || isActive
                            ? '#D9381E'
                            : finish.photoBorderHex,
                        backgroundColor: finish.isDark ? '#201F1C' : '#DFD9CB',
                      }}
                    >
                      {shot ? (
                        <>
                          <div
                            key={shot.id}
                            className="animate-shot-develop h-full w-full"
                          >
                            <img
                              src={shot.stillUrl}
                              alt={`Shot ${slot.index + 1}`}
                              draggable={false}
                              className="h-full w-full object-cover"
                              style={{
                                filter:
                                  FILM_FILTERS[shot.filterId ?? filterId].cssFilter,
                              }}
                            />
                          </div>
                          {swapSourceIdx === null && (
                            <div
                              className={`absolute inset-0 flex items-center justify-center bg-[#161513]/72 p-1.5 text-xs font-medium text-[#F4F1EA] transition-opacity ${
                                isTwoColGrid
                                  ? 'flex-col gap-1.5'
                                  : 'flex-row flex-wrap gap-2'
                              } ${
                                isTargeted
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectRetakeSlot(slot.index);
                                }}
                                disabled={isCapturing}
                                className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/40 bg-[#161513]/90 px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                                  isTwoColGrid ? 'min-w-[76px]' : ''
                                }`}
                              >
                                <RotateCcw className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                                <span>{isTargeted ? 'Snap' : 'Retake'}</span>
                              </button>
                              {isTargeted ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    playToggleClick(muted);
                                    setTargetedRetakeIdx(null);
                                  }}
                                  disabled={isCapturing}
                                  className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/30 bg-[#161513]/85 px-2.5 py-1 text-[11px] font-medium text-[#C4BEB4] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] hover:text-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                                    isTwoColGrid ? 'min-w-[76px]' : ''
                                  }`}
                                >
                                  <span>Cancel</span>
                                </button>
                              ) : onSwapSlots && layout.slotCount > 1 ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleTapSlotForSwap(slot.index);
                                  }}
                                  disabled={isCapturing}
                                  className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/40 bg-[#161513]/90 px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                                    isTwoColGrid ? 'min-w-[76px]' : ''
                                  }`}
                                >
                                  <ArrowLeftRight className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                                  <span>Move</span>
                                </button>
                              ) : null}
                            </div>
                          )}
                          {isSwapOrigin && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#D9381E]/80 px-2 text-center text-[11px] leading-tight font-medium text-[#FAF9F6]">
                              Pick target slot
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1">
                          <span
                            className="font-editorial text-2xl opacity-35 tabular-nums"
                            style={{ color: finish.inkHex }}
                          >
                            0{slot.index + 1}
                          </span>
                          {isDuoConnected && (
                            <span
                              className="rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] opacity-70"
                              style={{
                                color: finish.inkHex,
                                backgroundColor: finish.isDark
                                  ? 'rgba(244,241,234,0.12)'
                                  : 'rgba(24,23,21,0.08)',
                              }}
                            >
                              {(() => {
                                const owner = resolveDuoSlotOwner(
                                  layoutId,
                                  effectiveDuoPlacement,
                                  slot.index,
                                  duoSwapSides,
                                );
                                if (owner === 'both') return 'Both';
                                const isMine =
                                  (isDuoHost && owner === 'host') ||
                                  (isDuoGuest && owner === 'guest');
                                return isMine ? 'You' : 'Friend';
                              })()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                className="mt-3 border-t pt-2.5 text-center"
                style={{
                  borderColor: finish.isDark
                    ? 'rgba(244,241,234,0.16)'
                    : 'rgba(24,23,21,0.14)',
                }}
              >
                <p className="font-editorial text-lg italic leading-none">
                  Koma Booth
                </p>
              </div>
            </div>

            {filledCount >= 2 && onSwapSlots && swapSourceIdx === null && (
              <p className="mt-3 text-center text-[11px] text-[#57534C]">
                Drag any frame to reorder
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-[#181715]/10 bg-[#F4F1EA] p-4">
            {!isDuoGuest && (
              <HoverTip
                text={
                  targetedRetakeIdx !== null
                    ? `Upload a photo to replace slot 0${targetedRetakeIdx + 1}`
                    : filledCount > 0 && !isComplete
                      ? 'Upload more photos from your device'
                      : 'Upload existing photos from your device'
                }
                className="flex-shrink-0"
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCapturing || isUploading}
                  aria-label={
                    targetedRetakeIdx !== null
                      ? `Upload photo for slot ${targetedRetakeIdx + 1}`
                      : 'Upload photos from device'
                  }
                  className="tactile-btn inline-flex h-11 flex-shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#181715]/14 bg-[#EAE5DA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715]/45 hover:bg-[#E2DCD0] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isUploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>
                    {isUploading
                      ? 'Loading…'
                      : targetedRetakeIdx !== null
                        ? `Upload 0${targetedRetakeIdx + 1}`
                        : 'Upload'}
                  </span>
                </button>
              </HoverTip>
            )}
            <button
              type="button"
              onClick={() => {
                stopCaptureSequence();
                onProceedToDispenser();
              }}
              disabled={!isComplete || isCapturing}
              className="group tactile-btn flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-4 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Printer className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
              <span>Continue to print</span>
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
