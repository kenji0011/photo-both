import {
  ArrowLeft,
  ArrowRight,
  Camera,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  Square,
  SwitchCamera,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera';
import {
  BURST_FRAME_COUNT,
  BURST_INTERVAL_MS,
  RingBuffer,
  captureHighResStill,
  normalizeUploadedImage,
  sampleVideoFrameBlob,
} from '../lib/burstBuffer';
import { FILM_FILTERS, FILTER_ORDER } from '../lib/filters';
import { LAYOUTS, LAYOUT_ORDER } from '../lib/layouts';
import { playCountdownTick, playShutterClick } from '../lib/sound';
import type {
  CapturedShot,
  FacingMode,
  FilterId,
  LayoutId,
  TimerMode,
} from '../types/booth';

interface CaptureBoothProps {
  layoutId: LayoutId;
  onLayoutChange: (layoutId: LayoutId) => void;
  filterId: FilterId;
  onFilterChange: (filterId: FilterId) => void;
  shots: (CapturedShot | null)[];
  onSetSlotShot: (index: number, shot: CapturedShot | null) => void;
  onClearAllShots: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onBackToEntrance: () => void;
  onProceedToDispenser: () => void;
}

const TIMER_OPTIONS: { value: TimerMode; label: string }[] = [
  { value: 3, label: '3S' },
  { value: 5, label: '5S' },
  { value: 0, label: 'MANUAL' },
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function CaptureBooth({
  layoutId,
  onLayoutChange,
  filterId,
  onFilterChange,
  shots,
  onSetSlotShot,
  onClearAllShots,
  muted,
  onToggleMute,
  onBackToEntrance,
  onProceedToDispenser,
}: CaptureBoothProps) {
  const layout = LAYOUTS[layoutId];
  const filterPreset = FILM_FILTERS[filterId];

  const [facingMode, setFacingMode] = useState<FacingMode>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [timerMode, setTimerMode] = useState<TimerMode>(3);
  const [liveBurstEnabled, setLiveBurstEnabled] = useState(true);

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [targetedRetakeIdx, setTargetedRetakeIdx] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortSessionRef = useRef(0);
  const burstBufferRef = useRef<RingBuffer<Blob>>(new RingBuffer(BURST_FRAME_COUNT));
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplingLockRef = useRef(false);

  // Keep refs synced for async countdown / ring-buffer callbacks
  const mirrorRef = useRef(isMirrored);
  mirrorRef.current = isMirrored;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const liveBurstRef = useRef(liveBurstEnabled);
  liveBurstRef.current = liveBurstEnabled;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const {
    videoRef,
    status: cameraStatus,
    errorMessage,
    hasMultipleCameras,
    retry: retryCamera,
  } = useCamera({
    active: true,
    facingMode,
  });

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

  // Clear targeted retake if layout shrinks below it
  useEffect(() => {
    if (targetedRetakeIdx !== null && targetedRetakeIdx >= layout.slotCount) {
      setTargetedRetakeIdx(null);
    }
  }, [layout.slotCount, targetedRetakeIdx]);

  // Clear rolling burst buffer whenever geometry or mirror orientation changes
  useEffect(() => {
    burstBufferRef.current.clear();
  }, [layoutId, isMirrored, facingMode]);

  // Abort any in-flight countdown sequence on unmount
  useEffect(() => {
    return () => {
      abortSessionRef.current += 1;
    };
  }, []);

  // Rolling 1.5s Live Burst sampler (10 FPS -> 15 compact JPEG frames in circular buffer)
  useEffect(() => {
    if (cameraStatus !== 'ready' || !liveBurstEnabled) {
      burstBufferRef.current.clear();
      return;
    }

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    let cancelled = false;
    const intervalId = window.setInterval(async () => {
      if (cancelled || samplingLockRef.current) return;
      const video = videoRef.current;
      const scratch = scratchCanvasRef.current;
      if (!video || !scratch) return;

      samplingLockRef.current = true;
      try {
        const currentLayout = layoutRef.current;
        const blob = await sampleVideoFrameBlob(
          video,
          scratch,
          currentLayout.burstWidth,
          currentLayout.burstHeight,
          mirrorRef.current,
          0.78,
        );
        if (blob && !cancelled) {
          burstBufferRef.current.push(blob);
        }
      } catch {
        // Skip single frame sample errors silently
      } finally {
        samplingLockRef.current = false;
      }
    }, BURST_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [cameraStatus, liveBurstEnabled, videoRef]);

  const stopCaptureSequence = useCallback(() => {
    abortSessionRef.current += 1;
    setIsCapturing(false);
    setCountdown(null);
    setActiveSlotIdx(null);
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

      // Snapshot rolling 1.5s motion burst BEFORE flash so white flash never bleeds into burst
      const burstBlobs = liveBurstRef.current
        ? burstBufferRef.current.snapshot()
        : [];

      // Trigger shutter flash & mechanical audio
      setFlashKey((k) => k + 1);
      playShutterClick(mutedRef.current);

      const stillBlob = await captureHighResStill(
        video,
        slot.width,
        slot.height,
        mirrorRef.current,
      );

      const shot: CapturedShot = {
        id: `${Date.now()}-${slotIndex}-${Math.random().toString(36).slice(2, 7)}`,
        stillBlob,
        stillUrl: URL.createObjectURL(stillBlob),
        burstBlobs,
        capturedAt: Date.now(),
        source: 'camera',
      };

      onSetSlotShot(slotIndex, shot);
      return true;
    },
    [onSetSlotShot, videoRef],
  );

  const runCaptureForSlots = useCallback(
    async (targetSlots: number[]) => {
      if (cameraStatus !== 'ready' || targetSlots.length === 0) return;

      const token = abortSessionRef.current + 1;
      abortSessionRef.current = token;
      setIsCapturing(true);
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
              await sleep(1000);
            }
            if (abortSessionRef.current !== token) return;
            setCountdown(null);
          }

          await snapSingleSlot(slotIndex);

          // Brief darkroom settle pause between multi-shot frames so user sees frame populate
          if (i < targetSlots.length - 1) {
            await sleep(750);
          }
        }
      } finally {
        if (abortSessionRef.current === token) {
          setIsCapturing(false);
          setCountdown(null);
          setActiveSlotIdx(null);
          setTargetedRetakeIdx(null);
        }
      }
    },
    [cameraStatus, snapSingleSlot, timerMode],
  );

  const handleShutterPress = useCallback(() => {
    if (isCapturing) {
      stopCaptureSequence();
      return;
    }
    if (cameraStatus !== 'ready') {
      fileInputRef.current?.click();
      return;
    }

    // Retaking a specific frame shoots ONLY that frame
    if (targetedRetakeIdx !== null) {
      void runCaptureForSlots([targetedRetakeIdx]);
      return;
    }

    // Manual mode shoots one frame per click; timer modes run full remaining sequence
    if (timerMode === 0) {
      if (nextEmptyIndex !== null) {
        void runCaptureForSlots([nextEmptyIndex]);
      } else {
        // All filled in manual mode -> retake last slot or user can click any thumbnail
        void runCaptureForSlots([layout.slotCount - 1]);
      }
      return;
    }

    const emptySlots: number[] = [];
    for (let i = 0; i < layout.slotCount; i++) {
      if (!shots[i]) emptySlots.push(i);
    }

    if (emptySlots.length > 0) {
      void runCaptureForSlots(emptySlots);
    } else {
      // All slots full and user hits shutter -> re-shoot entire sequence cleanly
      const allSlots = Array.from({ length: layout.slotCount }, (_, i) => i);
      void runCaptureForSlots(allSlots);
    }
  }, [
    cameraStatus,
    isCapturing,
    layout.slotCount,
    nextEmptyIndex,
    runCaptureForSlots,
    shots,
    stopCaptureSequence,
    targetedRetakeIdx,
    timerMode,
  ]);

  // Keyboard shortcut: Space triggers shutter on desktop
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
      handleShutterPress();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleShutterPress]);

  const handleToggleFacing = () => {
    if (isCapturing) return;
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    // Natural default: mirror front selfie cam, un-mirror rear cam
    setIsMirrored(next === 'user');
  };

  const handleSelectRetakeSlot = (index: number) => {
    if (isCapturing) return;
    setTargetedRetakeIdx((prev) => (prev === index ? null : index));
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    stopCaptureSequence();
    setIsUploading(true);
    setUploadError(null);

    try {
      const imageFiles = Array.from(files).filter((f) =>
        f.type.startsWith('image/'),
      );
      if (imageFiles.length === 0) {
        setUploadError('Please select valid image files (JPG, PNG, WebP).');
        return;
      }

      // Determine destination slots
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
        };
        onSetSlotShot(slotIdx, shot);
      }
      setTargetedRetakeIdx(null);
    } catch {
      setUploadError('Could not read one of the selected photos. Try JPG or PNG.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleLayoutSelect = (nextLayout: LayoutId) => {
    if (isCapturing) stopCaptureSequence();
    setTargetedRetakeIdx(null);
    onLayoutChange(nextLayout);
  };

  const statusText = useMemo(() => {
    if (isCapturing && activeSlotIdx !== null) {
      return `CAPTURING 0${activeSlotIdx + 1}/0${layout.slotCount}`;
    }
    if (targetedRetakeIdx !== null) {
      return `RETAKE SLOT 0${targetedRetakeIdx + 1}`;
    }
    if (cameraStatus === 'ready') {
      return liveBurstEnabled ? 'LIVE 1.5S READY' : 'READY';
    }
    if (cameraStatus === 'requesting') return 'CONNECTING CAM';
    return 'UPLOAD MODE';
  }, [
    activeSlotIdx,
    cameraStatus,
    isCapturing,
    layout.slotCount,
    liveBurstEnabled,
    targetedRetakeIdx,
  ]);

  const highlightSlotIdx =
    activeSlotIdx ?? targetedRetakeIdx ?? nextEmptyIndex ?? null;

  const isSquareAspect = layout.slotAspect === 1;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715] lg:h-[100dvh] lg:overflow-hidden">
      {/* Hidden shared file uploader */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => void handleFilesSelected(e.target.files)}
      />

      {/* Full-screen white 300ms shutter flash overlay */}
      {flashKey > 0 && (
        <div
          key={flashKey}
          aria-hidden="true"
          className="animate-shutter-flash pointer-events-none fixed inset-0 z-50 bg-[#FAF9F6]"
        />
      )}

      {/* Top Studio Header Bar */}
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#D6D0C4] bg-[#F4F1EA] px-3 sm:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopCaptureSequence();
              onBackToEntrance();
            }}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">EXIT</span>
          </button>
          <span className="font-editorial text-xl leading-none text-[#181715] sm:text-2xl">
            KOMA <span className="italic">Booth</span>
          </span>
        </div>

        {/* Viewfinder utility switches */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setIsMirrored((m) => !m)}
            disabled={isCapturing}
            title="Mirror preview & capture"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-40 ${
              isMirrored
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63] hover:text-[#181715]'
            }`}
          >
            <FlipHorizontal2 className="h-3 w-3" />
            <span className="hidden md:inline">
              MIRROR: {isMirrored ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleFacing}
            disabled={isCapturing || cameraStatus !== 'ready'}
            title={
              hasMultipleCameras
                ? 'Switch front / rear camera'
                : 'Switch camera facing mode'
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:opacity-40"
          >
            <SwitchCamera className="h-3 w-3" />
            <span className="hidden sm:inline">
              {facingMode === 'user' ? 'FRONT' : 'REAR'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isCapturing || isUploading}
            title="Upload photos from device"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:opacity-40"
          >
            <Upload className="h-3 w-3" />
            <span className="hidden sm:inline">UPLOAD</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute shutter audio' : 'Mute shutter audio'}
            aria-label={muted ? 'Unmute shutter audio' : 'Mute shutter audio'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#6E6A63]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Main 2-Column Studio Body (Desktop 65/35 | Mobile Stacked) */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* LEFT COLUMN (65%): Darkroom Viewfinder + Compact Hardware Controls */}
        <section className="flex flex-1 flex-col lg:w-[65%] lg:min-h-0">
          {/* Matte Darkroom Viewfinder Chassis */}
          <div
            className="viewfinder-bay relative flex flex-1 items-center justify-center bg-[#161513] p-3 sm:p-5 lg:min-h-0"
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              void handleFilesSelected(e.dataTransfer.files);
            }}
          >
            {/* Aspect-matched Live Viewfinder Mask */}
            <div
              className={`relative overflow-hidden border border-[#F4F1EA]/15 bg-[#0E0D0C] ${
                isSquareAspect ? 'viewfinder-frame-1-1' : 'viewfinder-frame-4-3'
              }`}
            >
              {/* Live video stream */}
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

              {/* Subtle color-wash tint to match Canvas film filter */}
              {cameraStatus === 'ready' && filterPreset.previewTint && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                  style={{ backgroundColor: filterPreset.previewTint }}
                />
              )}

              {/* Corner L-Bracket Focus Guides */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 sm:inset-4"
              >
                <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-[#F4F1EA]/55" />
                <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-[#F4F1EA]/55" />
                <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[#F4F1EA]/55" />
                <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-[#F4F1EA]/55" />
                {/* Delicate center crosshair */}
                <span className="absolute top-1/2 left-1/2 h-3 w-[1px] -translate-x-1/2 -translate-y-1/2 bg-[#F4F1EA]/25" />
                <span className="absolute top-1/2 left-1/2 h-[1px] w-3 -translate-x-1/2 -translate-y-1/2 bg-[#F4F1EA]/25" />
              </div>

              {/* Viewfinder Top HUD */}
              <div className="pointer-events-none absolute inset-x-4 top-3.5 flex items-center justify-between sm:inset-x-5 sm:top-4">
                <div className="inline-flex items-center gap-2 rounded-[2px] bg-[#161513]/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] tabular-nums">
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      cameraStatus === 'ready'
                        ? 'bg-[#D9381E] animate-rec-pulse'
                        : 'bg-[#6E6A63]'
                    }`}
                  />
                  <span>{statusText}</span>
                </div>

                <div className="rounded-[2px] bg-[#161513]/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA]/80 tabular-nums">
                  {layout.aspectLabel} · {filterPreset.label}
                </div>
              </div>

              {/* Center Countdown Overlay */}
              {countdown !== null && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#161513]/20">
                  <span
                    key={`${activeSlotIdx}-${countdown}`}
                    className="animate-countdown-punch font-editorial text-[112px] leading-none text-[#FAF9F6] drop-shadow-[0_4px_16px_rgba(22,21,19,0.7)] sm:text-[148px] tabular-nums"
                  >
                    {countdown}
                  </span>
                  {liveBurstEnabled && countdown <= 2 && (
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-[2px] bg-[#161513]/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E]" />
                      RECORDING 1.5S LIVE BURST
                    </span>
                  )}
                </div>
              )}

              {/* Camera Permission / Fallback State Overlay */}
              {cameraStatus !== 'ready' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#161513]/95 p-6 text-center text-[#F4F1EA]">
                  <Camera
                    className="mb-3 h-7 w-7 text-[#6E6A63]"
                    strokeWidth={1.5}
                  />
                  {isComplete ? (
                    <>
                      <p className="font-editorial text-2xl text-[#F4F1EA] sm:text-3xl">
                        Roll Loaded · Ready to Print
                      </p>
                      <p className="mt-2 max-w-sm font-mono text-[11px] leading-relaxed text-[#A6A096]">
                        All {layout.slotCount} frame
                        {layout.slotCount === 1 ? '' : 's'} are loaded in your
                        contact sheet. Proceed to the Print Desk to customize
                        and export.
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={onProceedToDispenser}
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#181715] hover:bg-[#EAE5DA] cursor-pointer"
                        >
                          <span>DEVELOP &amp; PRINT</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#F4F1EA]/30 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] hover:border-[#F4F1EA] cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
                          <span>REPLACE PHOTOS</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-editorial text-2xl text-[#F4F1EA] sm:text-3xl">
                        {cameraStatus === 'requesting'
                          ? 'Opening Darkroom Lens…'
                          : 'Camera Unavailable'}
                      </p>
                      <p className="mt-2 max-w-sm font-mono text-[11px] leading-relaxed text-[#A6A096]">
                        {cameraStatus === 'requesting'
                          ? 'Approve camera access in your browser prompt to shoot live, or upload existing photos.'
                          : errorMessage ??
                            'Grant camera permission or upload photos directly from your device.'}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        {cameraStatus !== 'requesting' && (
                          <button
                            type="button"
                            onClick={retryCamera}
                            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#F4F1EA]/30 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] hover:border-[#F4F1EA] cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>RETRY CAMERA</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#181715] hover:bg-[#EAE5DA] cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
                          <span>UPLOAD PHOTOS</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Compact Horizontal Filmstrip Thumbnails (< lg only) */}
          <div className="border-t border-[#D6D0C4] bg-[#EAE5DA] px-3 py-2.5 lg:hidden">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63]">
              <span>
                CONTACT SHEET · 0{filledCount}/0{layout.slotCount}
              </span>
              {targetedRetakeIdx !== null ? (
                <button
                  type="button"
                  onClick={() => setTargetedRetakeIdx(null)}
                  className="text-[#D9381E] underline cursor-pointer"
                >
                  CANCEL RETAKE 0{targetedRetakeIdx + 1}
                </button>
              ) : (
                filledCount > 0 && (
                  <span>TAP FRAME TO RETAKE</span>
                )
              )}
            </div>
            <div
              className="grid gap-2"
              style={{
                gridTemplateColumns: `repeat(${layout.slotCount}, minmax(0, 1fr))`,
              }}
            >
              {layout.slots.map((slot) => {
                const shot = shots[slot.index] ?? null;
                const isHighlighted = highlightSlotIdx === slot.index;
                const isTargeted = targetedRetakeIdx === slot.index;
                return (
                  <button
                    key={slot.index}
                    type="button"
                    onClick={() =>
                      shot ? handleSelectRetakeSlot(slot.index) : undefined
                    }
                    className={`relative overflow-hidden rounded-[2px] border bg-[#161513] transition-colors ${
                      isTargeted
                        ? 'border-[#D9381E] ring-1 ring-[#D9381E]'
                        : isHighlighted
                          ? 'border-[#181715]'
                          : 'border-[#D6D0C4]'
                    } ${shot ? 'cursor-pointer' : 'cursor-default'}`}
                    style={{
                      aspectRatio: isSquareAspect ? '1 / 1' : '4 / 3',
                    }}
                  >
                    {shot ? (
                      <>
                        <img
                          src={shot.stillUrl}
                          alt={`Frame ${slot.label}`}
                          className="h-full w-full object-cover"
                          style={{ filter: filterPreset.cssFilter }}
                        />
                        {isTargeted && (
                          <span className="absolute inset-0 flex items-center justify-center bg-[#161513]/65 font-mono text-[9px] uppercase tracking-widest text-[#F4F1EA]">
                            RETAKE
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#6E6A63] tabular-nums">
                        0{slot.index + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pre-Shoot Hardware Control Strip */}
          <div className="flex-shrink-0 border-t border-[#D6D0C4] bg-[#EAE5DA] px-3 py-3 sm:px-5">
            {uploadError && (
              <p className="mb-2 rounded-[2px] border border-[#D9381E]/40 bg-[#D9381E]/10 px-2.5 py-1 font-mono text-[10px] text-[#B8251E]">
                {uploadError}
              </p>
            )}

            {/* Row 1: Layout Picker + Timer + Live Burst Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Layout Segmented Control */}
              <div className="flex items-center gap-1 overflow-x-auto koma-scroll">
                {LAYOUT_ORDER.map((id) => {
                  const def = LAYOUTS[id];
                  const active = id === layoutId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLayoutSelect(id)}
                      disabled={isCapturing}
                      className={`flex-shrink-0 rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-45 ${
                        active
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63] hover:border-[#181715] hover:text-[#181715]'
                      }`}
                    >
                      {def.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Timer + Live Burst Controls */}
              <div className="flex items-center gap-2">
                <div className="inline-flex overflow-hidden rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA]">
                  {TIMER_OPTIONS.map((opt) => {
                    const active = timerMode === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setTimerMode(opt.value)}
                        disabled={isCapturing}
                        className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'bg-[#181715] text-[#F4F1EA]'
                            : 'text-[#6E6A63] hover:text-[#181715]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setLiveBurstEnabled((v) => !v)}
                  disabled={isCapturing}
                  title="Capture a 1.5s Live Photo burst right before every snap"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-45 ${
                    liveBurstEnabled
                      ? 'border-[#181715] bg-[#F4F1EA] text-[#181715]'
                      : 'border-[#D6D0C4] bg-transparent text-[#6E6A63]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      liveBurstEnabled ? 'bg-[#D9381E]' : 'bg-[#6E6A63]/50'
                    }`}
                  />
                  <span>LIVE</span>
                </button>
              </div>
            </div>

            {/* Row 2: Live Film Filter Stock Strip */}
            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 koma-scroll">
              <span className="mr-1 hidden flex-shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63] sm:inline">
                STOCK
              </span>
              {FILTER_ORDER.map((id) => {
                const f = FILM_FILTERS[id];
                const active = id === filterId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onFilterChange(id)}
                    className={`flex-shrink-0 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      active
                        ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                        : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63] hover:border-[#181715] hover:text-[#181715]'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span
                      className={`ml-1.5 text-[9px] ${
                        active ? 'text-[#F4F1EA]/60' : 'text-[#6E6A63]/70'
                      }`}
                    >
                      {f.code}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Row 3: Physical Circular Shutter Console */}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#D6D0C4] pt-3">
              {/* Left info / mobile retake-all */}
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {filledCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopCaptureSequence();
                      setTargetedRetakeIdx(null);
                      onClearAllShots();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA] px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] hover:border-[#181715] cursor-pointer lg:hidden"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>CLEAR</span>
                  </button>
                ) : (
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6A63] lg:hidden">
                    {timerMode === 0 ? 'TAP TO SNAP' : `${timerMode}S AUTO`}
                  </span>
                )}

                <div className="hidden flex-col lg:flex">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#181715]">
                    {targetedRetakeIdx !== null
                      ? `RETAKING FRAME 0${targetedRetakeIdx + 1}`
                      : isCapturing
                        ? 'HOLD POSE · CLICK SHUTTER TO STOP'
                        : isComplete
                          ? 'ROLL COMPLETE · READY TO DEVELOP'
                          : timerMode === 0
                            ? 'PRESS SHUTTER OR SPACE TO SNAP'
                            : `${timerMode}S AUTO SEQUENCE · SPACE TO START`}
                  </span>
                  <span className="font-mono text-[10px] text-[#6E6A63]">
                    {liveBurstEnabled
                      ? '1.5s live motion burst armed before every frame'
                      : 'Still-frame capture only'}
                  </span>
                </div>
              </div>

              {/* Tactile Circular Physical Shutter Button */}
              <button
                type="button"
                onClick={handleShutterPress}
                disabled={isUploading}
                aria-label={isCapturing ? 'Stop capture sequence' : 'Trigger shutter'}
                className="tactile-btn relative flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#181715] bg-[#F4F1EA] p-1.5 cursor-pointer disabled:opacity-50"
              >
                <span
                  className={`flex h-full w-full items-center justify-center transition-all duration-150 ${
                    isCapturing
                      ? 'rounded-full bg-[#181715] text-[#F4F1EA]'
                      : 'rounded-full bg-[#D9381E]'
                  }`}
                >
                  {isCapturing && <Square className="h-4 w-4 fill-current" />}
                </span>
              </button>

              {/* Right slot: Mobile Develop & Print button / Desktop slot telemetry */}
              <div className="flex flex-1 items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    stopCaptureSequence();
                    onProceedToDispenser();
                  }}
                  disabled={!isComplete || isCapturing}
                  className={`tactile-btn inline-flex items-center gap-1.5 rounded-[2px] border px-3.5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 lg:hidden ${
                    isComplete
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63]'
                  }`}
                >
                  <span>PRINT</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <div className="hidden text-right font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63] tabular-nums lg:block">
                  <div>
                    EXPOSED{' '}
                    <span className="font-semibold text-[#181715]">
                      0{filledCount}/0{layout.slotCount}
                    </span>
                  </div>
                  <div className="text-[9px]">{layout.label}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (35%, Desktop Only): Vertical Studio Contact Sheet */}
        <aside className="hidden w-[35%] flex-col border-l border-[#D6D0C4] bg-[#EAE5DA] lg:flex lg:min-h-0">
          <div className="flex items-center justify-between border-b border-[#D6D0C4] px-5 py-3">
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#181715]">
                CONTACT SHEET
              </h2>
              <p className="mt-0.5 font-mono text-[10px] text-[#6E6A63]">
                Click any frame to retake individually
              </p>
            </div>
            <span className="rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#181715] tabular-nums">
              0{filledCount}/0{layout.slotCount}
            </span>
          </div>

          {/* Scrollable Contact Sheet Slots */}
          <div className="flex-1 overflow-y-auto p-5 koma-scroll">
            <div
              className={
                layoutId === 'grid-2x2'
                  ? 'grid grid-cols-2 gap-3'
                  : 'mx-auto flex max-w-[260px] flex-col gap-3'
              }
            >
              {layout.slots.map((slot) => {
                const shot = shots[slot.index] ?? null;
                const isTargeted = targetedRetakeIdx === slot.index;
                const isActive = activeSlotIdx === slot.index;
                const isNext = !shot && nextEmptyIndex === slot.index;

                return (
                  <div
                    key={slot.index}
                    className={`group relative overflow-hidden rounded-[2px] border bg-[#161513] transition-colors ${
                      isTargeted || isActive
                        ? 'border-[#D9381E] ring-1 ring-[#D9381E]'
                        : isNext
                          ? 'border-[#181715]'
                          : 'border-[#D6D0C4]'
                    }`}
                    style={{
                      aspectRatio: isSquareAspect ? '1 / 1' : '4 / 3',
                    }}
                  >
                    {shot ? (
                      <>
                        <img
                          src={shot.stillUrl}
                          alt={`Frame ${slot.label}`}
                          className="h-full w-full object-cover"
                          style={{ filter: filterPreset.cssFilter }}
                        />

                        {/* Slot index & live badge */}
                        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
                          <span className="rounded-[2px] bg-[#161513]/80 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-[#F4F1EA] tabular-nums">
                            0{slot.index + 1}
                          </span>
                          {shot.burstBlobs.length > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#161513]/80 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-widest text-[#F4F1EA]">
                              <span className="h-1 w-1 rounded-full bg-[#D9381E]" />
                              LIVE
                            </span>
                          )}
                        </div>

                        {/* Individual Retake Overlay */}
                        <button
                          type="button"
                          onClick={() => handleSelectRetakeSlot(slot.index)}
                          disabled={isCapturing}
                          className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#161513]/65 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] transition-opacity cursor-pointer disabled:pointer-events-none ${
                            isTargeted
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                          }`}
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>
                            {isTargeted ? 'ARMED · PRESS SHUTTER' : 'RETAKE FRAME'}
                          </span>
                        </button>
                      </>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#6E6A63]">
                        <span className="font-editorial text-3xl text-[#F4F1EA]/30 tabular-nums">
                          0{slot.index + 1}
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.18em]">
                          {isActive
                            ? 'EXPOSING…'
                            : isNext
                              ? 'NEXT FRAME'
                              : 'UNEXPOSED'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Sheet Footer Actions */}
          <div className="flex flex-col gap-2.5 border-t border-[#D6D0C4] bg-[#F4F1EA] p-4">
            <button
              type="button"
              onClick={() => {
                stopCaptureSequence();
                onProceedToDispenser();
              }}
              disabled={!isComplete || isCapturing}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-[3px] border border-[#181715] bg-[#181715] px-4 py-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span>
                {isComplete
                  ? 'DEVELOP & PRINT'
                  : `${layout.slotCount - filledCount} FRAME${
                      layout.slotCount - filledCount === 1 ? '' : 'S'
                    } REMAINING`}
              </span>
              {isComplete && <ArrowRight className="h-3.5 w-3.5" />}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  stopCaptureSequence();
                  setTargetedRetakeIdx(null);
                  onClearAllShots();
                }}
                disabled={filledCount === 0 || isCapturing}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-3 w-3" />
                <span>RETAKE ALL</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isCapturing || isUploading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Upload className="h-3 w-3" />
                <span>UPLOAD</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
