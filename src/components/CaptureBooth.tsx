import {
  ArrowRight,
  Camera,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  Square,
  SwitchCamera,
  Upload,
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
import { StudioHeader } from './StudioHeader';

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

type MobileControlTab = 'stock' | 'layout' | 'timer';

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
  const [mobileTab, setMobileTab] = useState<MobileControlTab>('stock');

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

  useEffect(() => {
    if (targetedRetakeIdx !== null && targetedRetakeIdx >= layout.slotCount) {
      setTargetedRetakeIdx(null);
    }
  }, [layout.slotCount, targetedRetakeIdx]);

  useEffect(() => {
    burstBufferRef.current.clear();
  }, [layoutId, isMirrored, facingMode]);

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
        // Ignore single sample drop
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

      const burstBlobs = liveBurstRef.current
        ? burstBufferRef.current.snapshot()
        : [];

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

    if (targetedRetakeIdx !== null) {
      void runCaptureForSlots([targetedRetakeIdx]);
      return;
    }

    if (timerMode === 0) {
      if (nextEmptyIndex !== null) {
        void runCaptureForSlots([nextEmptyIndex]);
      } else {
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
        setUploadError('Please select valid JPG, PNG, or WebP images.');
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
        };
        onSetSlotShot(slotIdx, shot);
      }
      setTargetedRetakeIdx(null);
    } catch {
      setUploadError('Could not read one of the selected photos.');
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

  // Single quiet optical indicator only for active states
  const viewfinderStatus = useMemo(() => {
    if (isCapturing && activeSlotIdx !== null) {
      return `REC 0${activeSlotIdx + 1}/0${layout.slotCount}`;
    }
    if (targetedRetakeIdx !== null) {
      return `RETAKE 0${targetedRetakeIdx + 1}`;
    }
    if (cameraStatus === 'ready') return 'READY';
    return null;
  }, [activeSlotIdx, cameraStatus, isCapturing, layout.slotCount, targetedRetakeIdx]);

  const highlightSlotIdx =
    activeSlotIdx ?? targetedRetakeIdx ?? nextEmptyIndex ?? null;
  const isSquareAspect = layout.slotAspect === 1;
  const activeTimerLabel = timerMode === 0 ? 'MANUAL' : `${timerMode}S`;

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F4F1EA] text-[#181715]">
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

      {/* Unified Top Studio Navigation */}
      <StudioHeader
        activeStep="capture"
        canAccessPrint={isComplete && !isCapturing}
        disabled={isCapturing}
        muted={muted}
        onToggleMute={onToggleMute}
        onGoHome={() => {
          stopCaptureSequence();
          onBackToEntrance();
        }}
        onSelectStep={(step) => {
          if (step === 'dispenser' && isComplete) {
            stopCaptureSequence();
            onProceedToDispenser();
          }
        }}
      />

      {/* Main Studio Body (Desktop 68/32 | Mobile Single-Viewport Stack) */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT COLUMN: Darkroom Viewfinder + Streamlined Hardware Controls */}
        <section className="flex min-h-0 flex-1 flex-col lg:w-[68%]">
          {/* Matte Darkroom Viewfinder Bay */}
          <div
            className="viewfinder-bay relative flex min-h-0 flex-1 items-center justify-center bg-[#161513] p-2.5 sm:p-4 lg:p-6"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFilesSelected(e.dataTransfer.files);
            }}
          >
            {/* Aspect-Matched Optical Frame */}
            <div
              className={`relative overflow-hidden border border-[#F4F1EA]/15 bg-[#0E0D0C] ${
                isSquareAspect ? 'viewfinder-frame-1-1' : 'viewfinder-frame-4-3'
              }`}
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
                className="pointer-events-none absolute inset-3 sm:inset-4"
              >
                <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t border-l border-[#F4F1EA]/50" />
                <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t border-r border-[#F4F1EA]/50" />
                <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[#F4F1EA]/50" />
                <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-[#F4F1EA]/50" />
              </div>

              {/* Minimal Optical HUD (Top-Left: single quiet status dot | Top-Right: camera controls) */}
              {cameraStatus === 'ready' && (
                <div className="absolute inset-x-3 top-3 flex items-center justify-between sm:inset-x-4 sm:top-4">
                  {viewfinderStatus && (
                    <div className="pointer-events-none inline-flex items-center gap-1.5 rounded-[2px] bg-[#161513]/75 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E] animate-rec-pulse" />
                      <span>{viewfinderStatus}</span>
                    </div>
                  )}

                  {/* Optical Utility Icons tucked cleanly inside viewfinder */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsMirrored((m) => !m)}
                      disabled={isCapturing}
                      aria-label={`Mirror camera (${isMirrored ? 'on' : 'off'})`}
                      title={`Mirror: ${isMirrored ? 'ON' : 'OFF'}`}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-40 ${
                        isMirrored
                          ? 'border-[#F4F1EA]/65 bg-[#161513]/80 text-[#F4F1EA]'
                          : 'border-[#F4F1EA]/20 bg-[#161513]/65 text-[#F4F1EA]/55 hover:text-[#F4F1EA]'
                      }`}
                    >
                      <FlipHorizontal2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleFacing}
                      disabled={isCapturing}
                      aria-label="Switch front and rear camera"
                      title="Flip camera"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#161513]/75 text-[#F4F1EA] transition-colors hover:border-[#F4F1EA]/70 cursor-pointer disabled:opacity-40"
                    >
                      <SwitchCamera className="h-4 w-4" strokeWidth={1.75} />
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isCapturing || isUploading}
                      aria-label="Upload photos from device"
                      title="Upload photos"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#161513]/75 text-[#F4F1EA] transition-colors hover:border-[#F4F1EA]/70 cursor-pointer disabled:opacity-40"
                    >
                      <Upload className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              )}

              {/* Crisp Editorial Countdown */}
              {countdown !== null && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#161513]/20">
                  <span
                    key={`${activeSlotIdx}-${countdown}`}
                    className="animate-countdown-punch font-editorial text-[112px] leading-none text-[#FAF9F6] drop-shadow-[0_4px_16px_rgba(22,21,19,0.7)] sm:text-[152px] tabular-nums"
                  >
                    {countdown}
                  </span>
                </div>
              )}

              {/* Clean Camera Fallback / Upload Ready Overlay */}
              {cameraStatus !== 'ready' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#161513]/95 p-5 text-center text-[#F4F1EA]">
                  <Camera
                    className="mb-2.5 h-6 w-6 text-[#6E6A63]"
                    strokeWidth={1.5}
                  />
                  {isComplete ? (
                    <>
                      <p className="font-editorial text-2xl text-[#F4F1EA] sm:text-3xl">
                        Ready to Print
                      </p>
                      <p className="mt-1.5 max-w-xs font-mono text-[11px] leading-relaxed text-[#A6A096]">
                        All frames loaded. Continue to customize your strip.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={onProceedToDispenser}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#181715] cursor-pointer"
                        >
                          <span>OPEN PRINT DESK</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#F4F1EA]/30 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>REPLACE</span>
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
                      <p className="mt-1.5 max-w-xs font-mono text-[11px] leading-relaxed text-[#A6A096]">
                        {cameraStatus === 'requesting'
                          ? 'Allow camera permission in your browser, or upload photos below.'
                          : errorMessage ?? 'Upload photos from your device instead.'}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        {cameraStatus !== 'requesting' && (
                          <button
                            type="button"
                            onClick={retryCamera}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#F4F1EA]/30 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA] cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>RETRY</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#181715] cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>UPLOAD PHOTOS</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {uploadError && (
            <p className="border-t border-[#D9381E]/30 bg-[#D9381E]/10 px-4 py-1.5 text-center font-mono text-[10px] text-[#B8251E]">
              {uploadError}
            </p>
          )}

          {/* MOBILE: Compact Filmstrip + Single-Row Tabbed Tray + Shutter Dock (< lg) */}
          <div className="flex flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:hidden">
            {/* Compact Tappable Filmstrip */}
            <div className="flex items-center justify-center gap-2 bg-[#EAE5DA] px-3 py-2">
              {layout.slots.map((slot) => {
                const shot = shots[slot.index] ?? null;
                const isTargeted = targetedRetakeIdx === slot.index;
                const isHighlighted = highlightSlotIdx === slot.index;
                return (
                  <button
                    key={slot.index}
                    type="button"
                    onClick={() =>
                      shot ? handleSelectRetakeSlot(slot.index) : undefined
                    }
                    aria-label={
                      shot
                        ? `Retake frame ${slot.index + 1}`
                        : `Empty slot ${slot.index + 1}`
                    }
                    className={`relative h-12 overflow-hidden rounded-[2px] border bg-[#161513] transition-colors ${
                      isTargeted
                        ? 'border-[#D9381E] ring-1 ring-[#D9381E]'
                        : isHighlighted
                          ? 'border-[#181715]'
                          : 'border-[#D6D0C4]'
                    } ${shot ? 'cursor-pointer' : 'cursor-default'}`}
                    style={{
                      width: isSquareAspect ? '48px' : '64px',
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
                          <span className="absolute inset-0 flex items-center justify-center bg-[#161513]/70 font-mono text-[8px] uppercase tracking-wider text-[#F4F1EA]">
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

            {/* Compact 3-Tab Setting Switcher (Eliminates Multi-Row Mobile Clutter) */}
            <div className="border-t border-[#D6D0C4] bg-[#F4F1EA]">
              <div className="grid grid-cols-3 border-b border-[#D6D0C4]/70">
                <button
                  type="button"
                  onClick={() => setMobileTab('stock')}
                  className={`py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    mobileTab === 'stock'
                      ? 'border-b-2 border-[#181715] font-semibold text-[#181715]'
                      : 'text-[#6E6A63]'
                  }`}
                >
                  {filterPreset.label}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('layout')}
                  className={`py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    mobileTab === 'layout'
                      ? 'border-b-2 border-[#181715] font-semibold text-[#181715]'
                      : 'text-[#6E6A63]'
                  }`}
                >
                  {layout.shortLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('timer')}
                  className={`py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    mobileTab === 'timer'
                      ? 'border-b-2 border-[#181715] font-semibold text-[#181715]'
                      : 'text-[#6E6A63]'
                  }`}
                >
                  {activeTimerLabel}
                </button>
              </div>

              {/* Single Clean Option Strip for Active Mobile Tab */}
              <div className="flex h-11 items-center gap-1.5 overflow-x-auto px-3 koma-scroll">
                {mobileTab === 'stock' &&
                  FILTER_ORDER.map((id) => {
                    const f = FILM_FILTERS[id];
                    const active = id === filterId;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onFilterChange(id)}
                        className={`flex-shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                          active
                            ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                            : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}

                {mobileTab === 'layout' &&
                  LAYOUT_ORDER.map((id) => {
                    const def = LAYOUTS[id];
                    const active = id === layoutId;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleLayoutSelect(id)}
                        disabled={isCapturing}
                        className={`flex-shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                            : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                        }`}
                      >
                        {def.shortLabel}
                      </button>
                    );
                  })}

                {mobileTab === 'timer' && (
                  <>
                    {TIMER_OPTIONS.map((opt) => {
                      const active = timerMode === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setTimerMode(opt.value)}
                          disabled={isCapturing}
                          className={`flex-shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer disabled:opacity-45 ${
                            active
                              ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                              : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setLiveBurstEnabled((v) => !v)}
                      disabled={isCapturing}
                      className={`ml-auto inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                        liveBurstEnabled
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          liveBurstEnabled ? 'bg-[#D9381E]' : 'bg-[#6E6A63]/50'
                        }`}
                      />
                      <span>1.5S LIVE</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Thumb-Reachable Mobile Shutter Dock */}
            <div className="flex items-center justify-between border-t border-[#D6D0C4] bg-[#EAE5DA] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="w-24">
                {filledCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopCaptureSequence();
                      setTargetedRetakeIdx(null);
                      onClearAllShots();
                    }}
                    disabled={isCapturing}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA] px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] cursor-pointer disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>RESET</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCapturing || isUploading}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA] px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] cursor-pointer disabled:opacity-40"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>UPLOAD</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleShutterPress}
                disabled={isUploading}
                aria-label={isCapturing ? 'Stop capture' : 'Take photo'}
                className="tactile-btn relative flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#181715] bg-[#F4F1EA] p-1.5 cursor-pointer disabled:opacity-50"
              >
                <span
                  className={`flex h-full w-full items-center justify-center rounded-full transition-colors ${
                    isCapturing
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'bg-[#D9381E]'
                  }`}
                >
                  {isCapturing && <Square className="h-4 w-4 fill-current" />}
                </span>
              </button>

              <div className="flex w-24 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    stopCaptureSequence();
                    onProceedToDispenser();
                  }}
                  disabled={!isComplete || isCapturing}
                  className={`tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border px-3.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
                    isComplete
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63]'
                  }`}
                >
                  <span>PRINT</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP: Calm, Balanced Hardware Control Deck (lg+) */}
          <div className="hidden flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#EAE5DA] px-5 py-3.5 lg:flex">
            {/* Row 1: Layout + Film Stocks cleanly aligned */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1">
                {LAYOUT_ORDER.map((id) => {
                  const def = LAYOUTS[id];
                  const active = id === layoutId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLayoutSelect(id)}
                      disabled={isCapturing}
                      className={`rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-45 ${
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

              <div className="flex items-center gap-1">
                {FILTER_ORDER.map((id) => {
                  const f = FILM_FILTERS[id];
                  const active = id === filterId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onFilterChange(id)}
                      className={`rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        active
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63] hover:border-[#181715] hover:text-[#181715]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Timer + Physical Shutter + Clean Status Prompt */}
            <div className="mt-3 flex items-center justify-between border-t border-[#D6D0C4] pt-3">
              <div className="flex flex-1 items-center gap-2">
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
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-45 ${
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
                  <span>LIVE 1.5S</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleShutterPress}
                disabled={isUploading}
                aria-label={isCapturing ? 'Stop capture sequence' : 'Trigger shutter'}
                className="tactile-btn relative flex h-15 w-15 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#181715] bg-[#F4F1EA] p-1.5 cursor-pointer disabled:opacity-50"
              >
                <span
                  className={`flex h-full w-full items-center justify-center rounded-full transition-colors ${
                    isCapturing
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'bg-[#D9381E]'
                  }`}
                >
                  {isCapturing && <Square className="h-4 w-4 fill-current" />}
                </span>
              </button>

              <div className="flex flex-1 justify-end">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63]">
                  {targetedRetakeIdx !== null
                    ? `RETAKING FRAME 0${targetedRetakeIdx + 1}`
                    : isCapturing
                      ? 'CLICK SHUTTER TO STOP'
                      : 'SPACE TO SNAP'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (Desktop 32%): Uncluttered Contact Sheet */}
        <aside className="hidden w-[32%] flex-col border-l border-[#D6D0C4] bg-[#EAE5DA] lg:flex lg:min-h-0">
          <div className="flex items-center justify-between border-b border-[#D6D0C4] px-5 py-3">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#181715]">
              Contact Sheet
            </h2>
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#6E6A63] tabular-nums">
              0{filledCount} / 0{layout.slotCount}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 koma-scroll">
            <div
              className={
                layoutId === 'grid-2x2'
                  ? 'grid grid-cols-2 gap-3'
                  : 'mx-auto flex max-w-[248px] flex-col gap-3'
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

                        <span className="pointer-events-none absolute top-2 left-2 rounded-[2px] bg-[#161513]/75 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-[#F4F1EA] tabular-nums">
                          0{slot.index + 1}
                        </span>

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
                          <span>{isTargeted ? 'PRESS SHUTTER' : 'RETAKE'}</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="font-editorial text-3xl text-[#F4F1EA]/25 tabular-nums">
                          0{slot.index + 1}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-[#D6D0C4] bg-[#F4F1EA] p-4">
            {filledCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopCaptureSequence();
                  setTargetedRetakeIdx(null);
                  onClearAllShots();
                }}
                disabled={isCapturing}
                title="Retake all frames"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA] px-3.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>RESET</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                stopCaptureSequence();
                onProceedToDispenser();
              }}
              disabled={!isComplete || isCapturing}
              className="tactile-btn flex h-11 flex-1 items-center justify-center gap-2 rounded-[3px] border border-[#181715] bg-[#181715] px-4 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span>CONTINUE TO PRINT</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
