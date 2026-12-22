import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import type { DuoSessionController } from '../hooks/useDuoSession';
import { useFaceFilterTracker } from '../hooks/useFaceFilterTracker';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
import { useIsDesktop } from '../hooks/useMediaQuery';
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
import { LAYOUTS } from '../lib/layouts';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from '../lib/studioLight';
import {
  playCountdownTick,
  playShutterClick,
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
import { CaptureControlDeck } from './capture/CaptureControlDeck';
import { ContactSheetDesktop } from './capture/ContactSheetDesktop';
import { ContactSheetMobile } from './capture/ContactSheetMobile';
import { ViewfinderStage } from './capture/ViewfinderStage';

interface CaptureBoothProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  onFilterChange: (filterId: FilterId) => void;
  lightMode: StudioLightMode;
  onLightModeChange: (mode: StudioLightMode) => void;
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
  lightMode,
  onLightModeChange,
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
  const isDesktop = useIsDesktop();
  const layout = LAYOUTS[layoutId];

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
  const [lightTrayOpen, setLightTrayOpen] = useState(false);
  const [filterTrayOpen, setFilterTrayOpen] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [targetedRetakeIdx, setTargetedRetakeIdx] = useState<number | null>(null);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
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
  const spacePressTimerRef = useRef<number | null>(null);

  const baySize = useMeasuredSize(viewfinderBayRef, { width: 340, height: 280 });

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

  const duoRef = useRef(duo);
  duoRef.current = duo;
  const duoSplitModeRef = useRef(duoSplitMode);
  duoSplitModeRef.current = duoSplitMode;
  const duoSwapSidesRef = useRef(duoSwapSides);
  duoSwapSidesRef.current = duoSwapSides;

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
      if (remoteEl) remoteEl.srcObject = null;
      return;
    }
    if (!remoteEl) return;
    if (remoteEl.srcObject !== remoteStream) {
      remoteEl.srcObject = remoteStream;
    }

    const ensurePlaying = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (remoteEl.srcObject !== remoteStream) return;
      if (remoteEl.paused) {
        void remoteEl.play().catch(() => {
          // Autoplay with muted + playsInline resolves on metadata
        });
      }
    };

    ensurePlaying();
    remoteEl.addEventListener('loadedmetadata', ensurePlaying);
    remoteEl.addEventListener('canplay', ensurePlaying);
    remoteEl.addEventListener('pause', ensurePlaying);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        ensurePlaying();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      remoteEl.removeEventListener('loadedmetadata', ensurePlaying);
      remoteEl.removeEventListener('canplay', ensurePlaying);
      remoteEl.removeEventListener('pause', ensurePlaying);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [duo?.remoteStream, isDuoConnected, duoSplitMode, duoSwapSides]);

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

  const fittedViewfinder = computeFittedSize(
    baySize.width,
    baySize.height,
    layout.slotAspect,
    1,
    12,
  );

  const isFriendCountingDown =
    isDuoConnected &&
    !isCapturing &&
    remoteCountdown !== null &&
    remoteCountdown.secondsLeft !== null;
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
    !isDuoConnected || (isTogetherSplit ? isDuoHost : isLocalMainTurn);
  const isWaitingForFriendTurn =
    isDuoConnected && !isMyDuoTurn && (!isComplete || targetedRetakeIdx !== null);

  const duoPlacementRef = useRef(effectiveDuoPlacement);
  duoPlacementRef.current = effectiveDuoPlacement;
  const activeTargetSlotRef = useRef(activeTargetSlot);
  activeTargetSlotRef.current = activeTargetSlot;
  const isDuoConnectedRef = useRef(isDuoConnected);
  isDuoConnectedRef.current = isDuoConnected;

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
    setTurnAlertBanner({ key, slotIndex: activeTargetSlot, kind });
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

  // Publish local camera to peer when in Duo mode
  const publishDuoStream = duo?.publishLocalStream;
  const publishDuoStreamRef = useRef(publishDuoStream);
  publishDuoStreamRef.current = publishDuoStream;

  // Release peer's sender back to placeholder cleanly when leaving CaptureBooth
  useEffect(() => {
    return () => {
      publishDuoStreamRef.current?.(null);
    };
  }, []);

  useEffect(() => {
    if (!isDuoActive || !publishDuoStream) {
      return;
    }
    if (cameraStatus !== 'ready' || !cameraStream) {
      publishDuoStream(null);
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
      broadcastCanvas.width = 0;
      broadcastCanvas.height = 0;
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
      if (scratchCanvasRef.current) {
        scratchCanvasRef.current.width = 0;
        scratchCanvasRef.current.height = 0;
        scratchCanvasRef.current = null;
      }
    };
  }, []);

  const shouldSampleLiveBurst =
    cameraStatus === 'ready' &&
    liveBurstEnabled &&
    (!isDuoConnected || isMyDuoTurn) &&
    !(isComplete && targetedRetakeIdx === null) &&
    (timerMode === 0 || isCapturing);

  useEffect(() => {
    burstBufferRef.current.clear();
    samplingLockRef.current = false;

    if (!shouldSampleLiveBurst) return;

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const sampleIntervalMs =
      timerMode === 0 && isMobile
        ? Math.round(BURST_INTERVAL_MS * 1.2)
        : BURST_INTERVAL_MS;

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
          remoteEl.videoWidth > 32 &&
          remoteEl.videoHeight > 32;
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
        remoteEl.videoWidth > 32 &&
        remoteEl.videoHeight > 32;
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
            if (frameBlob) burstBlobs.push(frameBlob);
          } catch {
            // Best-effort fallback frame
          }
          if (f < needed - 1) await sleep(75);
        }
        fallbackCanvas.width = 0;
        fallbackCanvas.height = 0;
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
          if (i < targetSlots.length - 1) await sleep(750);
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
    setLightTrayOpen(false);
    setFilterTrayOpen(false);
    setTurnAlertBanner(null);

    if (targetedRetakeIdx !== null) {
      void runCaptureForSlots([targetedRetakeIdx]);
      return;
    }
    if (nextEmptyIndex === null) return;
    if (isDuoConnected || timerMode === 0) {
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

  const handleToggleFacing = useCallback(() => {
    if (isCapturingRef.current) return;
    setFacingMode((prev) => {
      const next: FacingMode = prev === 'user' ? 'environment' : 'user';
      setIsMirrored(next === 'user');
      return next;
    });
  }, []);

  const handleToggleMirror = useCallback(() => {
    setIsMirrored((m) => !m);
  }, []);

  const handleToggleFaceTray = useCallback(() => {
    hints?.markSeen('shoot-tools');
    setLightTrayOpen(false);
    setFilterTrayOpen(false);
    setFaceTrayOpen((open) => !open);
  }, [hints]);

  const handleToggleLightTray = useCallback(() => {
    hints?.markSeen('shoot-tools');
    setFaceTrayOpen(false);
    setFilterTrayOpen(false);
    setLightTrayOpen((open) => !open);
  }, [hints]);

  const handleToggleFilterTray = useCallback(() => {
    hints?.markSeen('shoot-tools');
    setFaceTrayOpen(false);
    setLightTrayOpen(false);
    setFilterTrayOpen((open) => !open);
  }, [hints]);

  const handleToggleLiveBurst = useCallback(() => {
    setLiveBurstEnabled((v) => !v);
  }, []);

  const handleTriggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleCancelSwap = useCallback(() => {
    setSwapSourceIdx(null);
  }, []);

  const handleCancelRetake = useCallback(() => {
    setTargetedRetakeIdx(null);
  }, []);

  const handleClearAll = useCallback(() => {
    stopCaptureSequence();
    setTargetedRetakeIdx(null);
    onClearAllShots();
  }, [onClearAllShots, stopCaptureSequence]);

  const handleProceed = useCallback(() => {
    stopCaptureSequence();
    onProceedToDispenser();
  }, [onProceedToDispenser, stopCaptureSequence]);

  const handleSelectRetakeSlot = useCallback(
    (index: number) => {
      if (isCapturingRef.current) return;
      hints?.markSeen('shoot-retake-reorder');
      setSwapSourceIdx(null);
      burstBufferRef.current.clear();
      if (targetedRetakeIdx === index) {
        if (cameraStatus === 'ready' && (!isDuoConnected || isMyDuoTurn)) {
          setFaceTrayOpen(false);
          setLightTrayOpen(false);
          setTurnAlertBanner(null);
          void runCaptureForSlots([index]);
        } else {
          setTargetedRetakeIdx(null);
        }
        return;
      }
      setTargetedRetakeIdx(index);
    },
    [cameraStatus, hints, isDuoConnected, isMyDuoTurn, runCaptureForSlots, targetedRetakeIdx],
  );

  const handleTapSlotForSwap = useCallback(
    (index: number) => {
      if (isCapturingRef.current || !onSwapSlots) return;
      hints?.markSeen('shoot-retake-reorder');
      setTargetedRetakeIdx(null);
      if (swapSourceIdx === null) {
        if (!shots[index]) return;
        setSwapSourceIdx(index);
        return;
      }
      if (swapSourceIdx === index) {
        setSwapSourceIdx(null);
        return;
      }
      onSwapSlots(swapSourceIdx, index);
      setSwapSourceIdx(null);
    },
    [hints, onSwapSlots, shots, swapSourceIdx],
  );

  const handleFilesSelected = useCallback(
    async (files: FileList | null) => {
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
    },
    [hints, layout.slotCount, layout.slots, onSetSlotShot, shots, stopCaptureSequence, targetedRetakeIdx],
  );

  const handleMarkFilmLiveSeen = useCallback(() => {
    hints?.markSeen('shoot-film-live');
  }, [hints]);

  const handleMarkReorderSeen = useCallback(() => {
    hints?.markSeen('shoot-retake-reorder');
  }, [hints]);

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
    !lightTrayOpen &&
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
          className="animate-shutter-flash pointer-events-none fixed inset-0 z-50 bg-[#FFFFFF]"
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="flex min-h-0 flex-1 flex-col lg:w-[68%]">
          <ViewfinderStage
            layoutId={layoutId}
            finishId={finishId}
            filterId={filterId}
            lightMode={lightMode}
            faceFilterId={faceFilterId}
            faceTrayOpen={faceTrayOpen}
            lightTrayOpen={lightTrayOpen}
            cameraStatus={cameraStatus}
            errorMessage={errorMessage}
            isMirrored={isMirrored}
            isCapturing={isCapturing}
            isUploading={isUploading}
            isComplete={isComplete}
            effectiveCountdown={effectiveCountdown}
            effectiveSlotIdx={effectiveSlotIdx}
            activePoseCue={activePoseCue}
            viewfinderStatus={viewfinderStatus}
            turnAlertBanner={turnAlertBanner}
            fittedViewfinder={fittedViewfinder}
            topHeadroomPx={Math.max(
              0,
              Math.floor((baySize.height - fittedViewfinder.height) / 2),
            )}
            viewfinderBayRef={viewfinderBayRef}
            videoRef={videoRef}
            remoteVideoRef={remoteVideoRef}
            faceOverlayCanvasRef={faceOverlayCanvasRef}
            isDuoConnected={isDuoConnected}
            isDuoHost={isDuoHost}
            isDuoGuest={isDuoGuest}
            duoStatus={duo?.status}
            duoSplitMode={duoSplitMode}
            duoSwapSides={duoSwapSides}
            effectiveDuoPlacement={effectiveDuoPlacement}
            isTogetherSplit={isTogetherSplit}
            isLocalMainTurn={isLocalMainTurn}
            localPanelFirst={localPanelFirst}
            activeCaptureHint={activeCaptureHint}
            isTouchDevice={Boolean(hints?.isTouchDevice)}
            hasSeenAnyHint={Boolean(hints?.hasSeenAny)}
            muted={muted}
            onDismissHint={hints ? hints.dismiss : () => {}}
            onDismissAllHints={hints ? hints.dismissAll : () => {}}
            onFilesDropped={(files) => void handleFilesSelected(files)}
            onRetryCamera={retryCamera}
            onTriggerUpload={handleTriggerUpload}
            onProceedToPrint={handleProceed}
            onToggleFaceTray={handleToggleFaceTray}
            onSelectFaceFilter={setFaceFilterId}
            onToggleLightTray={handleToggleLightTray}
            onSelectLightMode={onLightModeChange}
            onToggleMirror={handleToggleMirror}
            onToggleFacing={handleToggleFacing}
            onDuoPlacementChange={onDuoPlacementChange}
            onToggleSwapSides={duo?.toggleSwapSides}
            onOpenDuoModal={onOpenDuoModal}
          />

          {uploadError && (
            <p className="border-t border-[#D9381E]/30 bg-[#D9381E]/10 px-4 py-1.5 text-center text-xs font-medium text-[#B52D18]">
              {uploadError}
            </p>
          )}

          {/* Mount ONLY active viewport controls (halves DOM & observers) */}
          {!isDesktop ? (
            <div
              className={`flex flex-shrink-0 flex-col border-t transition-[background-color,border-color] duration-350 ${
                STUDIO_LIGHT_MODES[lightMode].isDark
                  ? 'border-[#F4F1EA]/10'
                  : 'border-[#181715]/10'
              }`}
              style={{ backgroundColor: STUDIO_LIGHT_MODES[lightMode].deckBg }}
            >
              <ContactSheetMobile
                layoutId={layoutId}
                finishId={finishId}
                filterId={filterId}
                filterTrayOpen={filterTrayOpen}
                lightMode={lightMode}
                shots={shots}
                filledCount={filledCount}
                isCapturing={isCapturing}
                targetedRetakeIdx={targetedRetakeIdx}
                swapSourceIdx={swapSourceIdx}
                highlightSlotIdx={highlightSlotIdx}
                hasSwapHandler={Boolean(onSwapSlots)}
                muted={muted}
                onToggleFilterTray={handleToggleFilterTray}
                onSelectRetakeSlot={handleSelectRetakeSlot}
                onTapSlotForSwap={handleTapSlotForSwap}
                onCancelSwap={handleCancelSwap}
                onCancelRetake={handleCancelRetake}
              />
              <CaptureControlDeck
                variant="mobile"
                layoutId={layoutId}
                finishId={finishId}
                filterId={filterId}
                filterTrayOpen={filterTrayOpen}
                lightMode={lightMode}
                videoRef={videoRef}
                cameraStatus={cameraStatus}
                isMirrored={isMirrored}
                timerMode={timerMode}
                liveBurstEnabled={liveBurstEnabled}
                isCapturing={isCapturing}
                isUploading={isUploading}
                isComplete={isComplete}
                filledCount={filledCount}
                isSpacePressed={isSpacePressed}
                isDuoConnected={isDuoConnected}
                isDuoGuest={isDuoGuest}
                isMyDuoTurn={isMyDuoTurn}
                isWaitingForFriendTurn={isWaitingForFriendTurn}
                receivingSlotIndex={duo?.transferProgress?.slotIndex ?? null}
                activeTargetSlot={activeTargetSlot}
                targetedRetakeIdx={targetedRetakeIdx}
                muted={muted}
                onFilterChange={onFilterChange}
                onTimerModeChange={setTimerMode}
                onToggleLiveBurst={handleToggleLiveBurst}
                onShutterPress={handleShutterPress}
                onTriggerUpload={handleTriggerUpload}
                onClearAll={handleClearAll}
                onProceedToPrint={handleProceed}
                onMarkFilmLiveSeen={handleMarkFilmLiveSeen}
              />
            </div>
          ) : (
            <CaptureControlDeck
              variant="desktop"
              layoutId={layoutId}
              finishId={finishId}
              filterId={filterId}
              lightMode={lightMode}
              videoRef={videoRef}
              cameraStatus={cameraStatus}
              isMirrored={isMirrored}
              timerMode={timerMode}
              liveBurstEnabled={liveBurstEnabled}
              isCapturing={isCapturing}
              isUploading={isUploading}
              isComplete={isComplete}
              filledCount={filledCount}
              isSpacePressed={isSpacePressed}
              isDuoConnected={isDuoConnected}
              isDuoGuest={isDuoGuest}
              isMyDuoTurn={isMyDuoTurn}
              isWaitingForFriendTurn={isWaitingForFriendTurn}
              receivingSlotIndex={duo?.transferProgress?.slotIndex ?? null}
              activeTargetSlot={activeTargetSlot}
              targetedRetakeIdx={targetedRetakeIdx}
              muted={muted}
              onFilterChange={onFilterChange}
              onTimerModeChange={setTimerMode}
              onToggleLiveBurst={handleToggleLiveBurst}
              onShutterPress={handleShutterPress}
              onTriggerUpload={handleTriggerUpload}
              onClearAll={handleClearAll}
              onProceedToPrint={handleProceed}
              onMarkFilmLiveSeen={handleMarkFilmLiveSeen}
            />
          )}
        </section>

        {isDesktop && (
          <ContactSheetDesktop
            layoutId={layoutId}
            finishId={finishId}
            filterId={filterId}
            lightMode={lightMode}
            shots={shots}
            filledCount={filledCount}
            isComplete={isComplete}
            isCapturing={isCapturing}
            isUploading={isUploading}
            isDuoConnected={isDuoConnected}
            isDuoHost={isDuoHost}
            isDuoGuest={isDuoGuest}
            duoSwapSides={duoSwapSides}
            effectiveDuoPlacement={effectiveDuoPlacement}
            targetedRetakeIdx={targetedRetakeIdx}
            swapSourceIdx={swapSourceIdx}
            effectiveSlotIdx={effectiveSlotIdx}
            nextEmptyIndex={nextEmptyIndex}
            muted={muted}
            onCancelSwap={handleCancelSwap}
            onCancelRetake={handleCancelRetake}
            onClearAll={handleClearAll}
            onSelectRetakeSlot={handleSelectRetakeSlot}
            onTapSlotForSwap={handleTapSlotForSwap}
            onSwapSlots={onSwapSlots}
            onMarkReorderSeen={handleMarkReorderSeen}
            onTriggerUpload={handleTriggerUpload}
            onProceedToPrint={handleProceed}
          />
        )}
      </div>
    </>
  );
}
