import {
  Loader2,
  Printer,
  RotateCcw,
  Upload,
  Users,
} from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from '../../lib/studioLight';
import type {
  CameraStatus,
  FilterId,
  LayoutId,
  PaperFinishId,
  TimerMode,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { LivePhotoIcon } from '../LivePhotoIcon';
import { ShutterButton } from '../ShutterButton';
import { SlidingPill } from '../SlidingIndicator';
import { FilmFilterCarousel } from './FilmFilterCarousel';

const TIMER_OPTIONS: { value: TimerMode; label: string; tip: string }[] = [
  { value: 3, label: '3s', tip: '3-second countdown before each automatic shot' },
  { value: 5, label: '5s', tip: '5-second countdown with extra time for group poses' },
  { value: 10, label: '10s', tip: '10-second countdown to step back for full-body or group shots' },
  { value: 0, label: 'Manual', tip: 'Snap one frame each time you click the shutter' },
];

interface CaptureControlDeckProps {
  variant: 'desktop' | 'mobile';
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  filterTrayOpen?: boolean;
  lightMode: StudioLightMode;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraStatus: CameraStatus;
  isMirrored: boolean;
  timerMode: TimerMode;
  liveBurstEnabled: boolean;
  isCapturing: boolean;
  isUploading: boolean;
  isComplete: boolean;
  filledCount: number;
  isSpacePressed: boolean;
  isDuoConnected: boolean;
  isDuoGuest: boolean;
  isMyDuoTurn: boolean;
  isWaitingForFriendTurn: boolean;
  receivingSlotIndex: number | null;
  activeTargetSlot: number;
  targetedRetakeIdx: number | null;
  muted: boolean;
  onFilterChange: (filterId: FilterId) => void;
  onTimerModeChange: (mode: TimerMode) => void;
  onToggleLiveBurst: () => void;
  onShutterPress: () => void;
  onTriggerUpload: () => void;
  onClearAll: () => void;
  onProceedToPrint: () => void;
  onMarkFilmLiveSeen?: () => void;
}

/**
 * Lighting-adaptive Camera Control Deck (desktop & mobile) paired seamlessly
 * beneath `ViewfinderStage` with live-thumbnail film filter previews, timer,
 * Live Photo toggle, and 3D Leica mechanical shutter.
 */
export const CaptureControlDeck = memo(function CaptureControlDeck({
  variant,
  filterId,
  filterTrayOpen = false,
  lightMode,
  videoRef,
  cameraStatus,
  isMirrored,
  timerMode,
  liveBurstEnabled,
  isCapturing,
  isUploading,
  isComplete,
  filledCount,
  isSpacePressed,
  isDuoConnected,
  isDuoGuest,
  isMyDuoTurn,
  isWaitingForFriendTurn,
  receivingSlotIndex,
  activeTargetSlot,
  targetedRetakeIdx,
  onFilterChange,
  onTimerModeChange,
  onToggleLiveBurst,
  onShutterPress,
  onTriggerUpload,
  onClearAll,
  onProceedToPrint,
  onMarkFilmLiveSeen,
}: CaptureControlDeckProps) {
  const lightTokens = STUDIO_LIGHT_MODES[lightMode];
  const isDark = lightTokens.isDark;

  const timerTrackRef = useRef<HTMLDivElement | null>(null);
  const timerRect = useSlidingIndicator(timerTrackRef, timerMode);
  const [mobileTimerOpen, setMobileTimerOpen] = useState(false);
  const mobileTimerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isCapturing) {
      setMobileTimerOpen(false);
    }
  }, [isCapturing]);

  useEffect(() => {
    if (!mobileTimerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        mobileTimerRef.current &&
        !mobileTimerRef.current.contains(e.target as Node)
      ) {
        setMobileTimerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileTimerOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileTimerOpen]);

  if (variant === 'mobile') {
    const activeTimerOption =
      TIMER_OPTIONS.find((opt) => opt.value === timerMode) ?? TIMER_OPTIONS[0];
    const otherTimerOptions = TIMER_OPTIONS.filter(
      (opt) => opt.value !== activeTimerOption.value,
    );

    const mobileFiltersVisible = filterTrayOpen && !isCapturing;

    return (
      <>
        {/* Collapsible Adaptive Mobile Film Strip (frees ~86px for viewfinder & countdown when closed) */}
        <div
          aria-hidden={!mobileFiltersVisible}
          className={`drawer-collapse ${
            mobileFiltersVisible
              ? isDark
                ? 'is-open border-t border-[#F4F1EA]/10 text-[#F4F1EA]'
                : 'is-open border-t border-[#181715]/10 text-[#181715]'
              : 'pointer-events-none border-t border-transparent'
          }`}
          style={{ backgroundColor: lightTokens.deckBg }}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="pt-2 pb-2 transition-[background-color,color] duration-350">
              <FilmFilterCarousel
                variant="mobile"
                filterId={filterId}
                videoRef={videoRef}
                cameraStatus={cameraStatus}
                isMirrored={isMirrored}
                isCapturing={isCapturing}
                isDark={isDark}
                active={mobileFiltersVisible}
                onFilterChange={onFilterChange}
                onMarkFilmLiveSeen={onMarkFilmLiveSeen}
              />
            </div>
          </div>
        </div>

        {/* Balanced 3-Column Thumb-Reachable Mechanical Shutter Dock: Upload + Timer · Shutter · Live Photo + Print */}
        <div
          className={`relative grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-t px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[background-color,border-color,color] duration-350 min-[390px]:gap-2 min-[390px]:px-3.5 ${
            isDark
              ? 'border-[#F4F1EA]/10 text-[#F4F1EA]'
              : 'border-[#181715]/10 text-[#181715]'
          }`}
          style={{ backgroundColor: lightTokens.mobileDockBg }}
        >
          {/* Left: Clear (when shots exist) + Upload + Expandable Timer */}
          <div className="flex items-center gap-1.5 justify-self-start">
            {!isDuoGuest && filledCount > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                disabled={isCapturing}
                aria-label="Clear all shots"
                className={`tactile-btn inline-flex h-[36px] w-[36px] flex-shrink-0 items-center justify-center rounded-full border cursor-pointer disabled:opacity-40 min-[420px]:h-[38px] min-[420px]:w-[38px] ${
                  isDark
                    ? 'border-[#F4F1EA]/16 bg-[#22201D] text-[#C4BEB4] hover:border-[#D9381E]/60 hover:text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#57534C] hover:border-[#D9381E]/55 hover:text-[#B52D18]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}

            {!isDuoGuest && (
              <button
                type="button"
                onClick={onTriggerUpload}
                disabled={isCapturing || isUploading}
                aria-label={
                  targetedRetakeIdx !== null
                    ? `Upload photo for slot ${targetedRetakeIdx + 1}`
                    : 'Upload photos from device'
                }
                className={`tactile-btn inline-flex flex-shrink-0 items-center justify-center gap-1.5 rounded-full border text-xs font-medium cursor-pointer disabled:opacity-40 ${
                  filledCount === 0
                    ? 'h-[38px] w-[38px] min-[390px]:h-[42px] min-[390px]:w-[42px] min-[430px]:w-auto min-[430px]:px-3'
                    : 'h-[36px] w-[36px] min-[420px]:h-[38px] min-[420px]:w-[38px]'
                } ${
                  isDark
                    ? 'border-[#F4F1EA]/16 bg-[#22201D] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
                }`}
              >
                {isUploading ? (
                  <Loader2 className="h-3.5 w-3.5 flex-shrink-0 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Upload className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
                )}
                {filledCount === 0 && (
                  <span className="hidden min-[430px]:inline">
                    {isUploading ? 'Loading…' : 'Upload'}
                  </span>
                )}
              </button>
            )}

            {/* Vertically Expandable Timer Circle (matches Upload & Live Photo circles when collapsed) */}
            <div
              ref={mobileTimerRef}
              className="relative inline-flex h-[38px] flex-shrink-0 items-center min-[390px]:h-[42px]"
            >
              {/* Invisible width-reserver matching the collapsed circle/pill */}
              <span
                aria-hidden="true"
                className={`invisible inline-flex h-full items-center justify-center rounded-full border text-xs font-medium select-none ${
                  activeTimerOption.value === 0
                    ? 'px-3'
                    : 'w-[38px] min-[390px]:w-[42px]'
                }`}
              >
                {activeTimerOption.label}
              </span>

              <div
                role="group"
                aria-label="Capture countdown timer"
                className={`absolute bottom-0 left-0 inline-flex flex-col-reverse items-stretch rounded-[19px] border transition-[box-shadow,border-color,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] min-[390px]:rounded-[21px] ${
                  mobileTimerOpen
                    ? isDark
                      ? 'z-40 border-[#F4F1EA]/28 bg-[#181715] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.7)]'
                      : 'z-40 border-[#181715]/22 bg-[#FAF9F6] shadow-[0_14px_30px_-8px_rgba(22,21,19,0.28)]'
                    : isDark
                      ? 'z-10 border-[#F4F1EA] bg-[#F4F1EA]'
                      : 'z-10 border-[#181715] bg-[#181715]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setMobileTimerOpen((open) => !open)}
                  disabled={isCapturing}
                  aria-expanded={mobileTimerOpen}
                  aria-label={`Timer: ${activeTimerOption.label}. Tap to change countdown`}
                  className={`tactile-btn inline-flex h-[36px] min-w-[36px] w-full flex-shrink-0 items-center justify-center rounded-full text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-45 min-[390px]:h-[40px] min-[390px]:min-w-[40px] ${
                    activeTimerOption.value === 0 || mobileTimerOpen ? 'px-3' : 'px-0'
                  } ${
                    isDark
                      ? 'bg-[#F4F1EA] text-[#181715]'
                      : 'bg-[#181715] text-[#F4F1EA]'
                  }`}
                >
                  <span
                    key={activeTimerOption.value}
                    className="animate-text-swap inline-block tabular-nums"
                  >
                    {activeTimerOption.label}
                  </span>
                </button>

                <div
                  className="mobile-timer-tray w-full"
                  data-open={mobileTimerOpen}
                  aria-hidden={!mobileTimerOpen}
                >
                  <div className="flex flex-col-reverse items-stretch gap-0.5 px-1 pt-1.5 pb-1">
                    {otherTimerOptions.map((opt, idx) => (
                      <button
                        key={opt.value}
                        type="button"
                        tabIndex={mobileTimerOpen ? 0 : -1}
                        disabled={isCapturing || !mobileTimerOpen}
                        onClick={() => {
                          onTimerModeChange(opt.value);
                          setMobileTimerOpen(false);
                        }}
                        style={
                          {
                            '--opt-delay': `${20 + idx * 40}ms`,
                          } as React.CSSProperties
                        }
                        className={`mobile-timer-opt inline-flex h-[32px] w-full flex-shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap tabular-nums cursor-pointer min-[390px]:h-[34px] ${
                          mobileTimerOpen ? '' : 'pointer-events-none'
                        } ${
                          isDark
                            ? 'text-[#C4BEB4] active:bg-[#F4F1EA]/12 active:text-[#F4F1EA]'
                            : 'text-[#57534C] active:bg-[#181715]/8 active:text-[#181715]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center: 3D Leica Mechanical Shutter */}
          <div className="justify-self-center">
            {isWaitingForFriendTurn ? (
              <div
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-medium tabular-nums ${
                  isDark
                    ? 'border-[#F4F1EA]/16 bg-[#22201D] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
                }`}
              >
                {receivingSlotIndex !== null ? (
                  <Loader2
                    className={`h-3.5 w-3.5 animate-spin ${
                      isDark ? 'text-[#C4BEB4]' : 'text-[#57534C]'
                    }`}
                    strokeWidth={1.75}
                  />
                ) : (
                  <Users
                    className={`h-3.5 w-3.5 ${
                      isDark ? 'text-[#C4BEB4]' : 'text-[#57534C]'
                    }`}
                    strokeWidth={1.75}
                  />
                )}
                <span>
                  {receivingSlotIndex !== null
                    ? `Receiving shot ${receivingSlotIndex + 1}…`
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
                onClick={onShutterPress}
              />
            )}
          </div>

          {/* Right: Live Photo Toggle + Print */}
          <div className="flex items-center gap-1.5 justify-self-end">
            <button
              type="button"
              onClick={() => {
                onMarkFilmLiveSeen?.();
                onToggleLiveBurst();
              }}
              disabled={isCapturing}
              aria-pressed={liveBurstEnabled}
              aria-label={
                liveBurstEnabled
                  ? 'Live photo motion capture on'
                  : 'Live photo motion capture off'
              }
              className={`tactile-btn inline-flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-full border cursor-pointer disabled:opacity-45 min-[390px]:h-[42px] min-[390px]:w-[42px] ${
                liveBurstEnabled
                  ? isDark
                    ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                    : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : isDark
                    ? 'border-[#F4F1EA]/16 bg-[#22201D] text-[#B8B2A8]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#57534C]'
              }`}
            >
              <LivePhotoIcon active={liveBurstEnabled} className="h-[18px] w-[18px] flex-shrink-0" />
            </button>

            <button
              type="button"
              onClick={onProceedToPrint}
              disabled={!isComplete || isCapturing}
              className={`tactile-btn inline-flex h-[38px] items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 min-[390px]:h-[42px] min-[390px]:px-3.5 ${
                isComplete
                  ? isDark
                    ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                    : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : isDark
                    ? 'border-[#F4F1EA]/16 bg-[#22201D] text-[#A8A298]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#57534C]'
              }`}
            >
              <Printer className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
              <span>Print</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  const rightStatusHint = isWaitingForFriendTurn
    ? 'Waiting for friend'
    : isDuoConnected && isMyDuoTurn && !isComplete
      ? `Your turn — 0${activeTargetSlot + 1}`
      : targetedRetakeIdx !== null
        ? `Retaking 0${targetedRetakeIdx + 1}`
        : isCapturing
          ? 'Press shutter to stop'
          : null;

  return (
    <div
      className={`flex flex-shrink-0 flex-col border-t px-6 py-3 transition-[background-color,border-color,color] duration-350 ${
        isDark
          ? 'border-[#F4F1EA]/10 text-[#F4F1EA]'
          : 'border-[#181715]/10 text-[#181715]'
      }`}
      style={{ backgroundColor: lightTokens.deckBg }}
    >
      {/* Full-Width Centered Live-Thumbnail Film Filter Carousel */}
      <FilmFilterCarousel
        variant="desktop"
        filterId={filterId}
        videoRef={videoRef}
        cameraStatus={cameraStatus}
        isMirrored={isMirrored}
        isCapturing={isCapturing}
        isDark={isDark}
        onFilterChange={onFilterChange}
        onMarkFilmLiveSeen={onMarkFilmLiveSeen}
      />

      {/* Bottom Mechanical Leica Shutter Dock: Timer · Shutter · Live Photo */}
      <div
        className={`mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-t pt-2.5 ${
          isDark ? 'border-[#F4F1EA]/10' : 'border-[#181715]/10'
        }`}
      >
        {/* Left: Timer SlidingPill */}
        <div className="flex items-center justify-start">
          <div
            ref={timerTrackRef}
            className={`relative inline-flex items-center rounded-full border p-0.5 ${
              isDark
                ? 'border-[#F4F1EA]/12 bg-[#12110F]'
                : 'border-[#181715]/10 bg-[#FAF9F6]/85'
            }`}
          >
            <SlidingPill
              rect={timerRect}
              className={isDark ? 'bg-[#F4F1EA]' : 'bg-[#181715]'}
            />
            {TIMER_OPTIONS.map((opt) => {
              const active = timerMode === opt.value;
              return (
                <HoverTip key={opt.label} text={opt.tip}>
                  <button
                    type="button"
                    data-pill-key={opt.value}
                    onClick={() => onTimerModeChange(opt.value)}
                    disabled={isCapturing}
                    className={`relative z-10 min-h-[34px] rounded-full px-3.5 text-xs font-medium transition-colors duration-200 cursor-pointer disabled:opacity-45 ${
                      active
                        ? isDark
                          ? 'text-[#181715]'
                          : 'text-[#F4F1EA]'
                        : isDark
                          ? 'text-[#B8B2A8] hover:text-[#F4F1EA]'
                          : 'text-[#57534C] hover:text-[#181715]'
                    }`}
                  >
                    {opt.label}
                  </button>
                </HoverTip>
              );
            })}
          </div>
        </div>

        {/* Center: 3D Leica Mechanical Shutter */}
        <div className="justify-self-center">
          {isWaitingForFriendTurn ? (
            <div
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-xs font-medium tabular-nums ${
                isDark
                  ? 'border-[#F4F1EA]/16 bg-[#24221F] text-[#F4F1EA]'
                  : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
              }`}
            >
              {receivingSlotIndex !== null ? (
                <Loader2
                  className={`h-3.5 w-3.5 animate-spin ${
                    isDark ? 'text-[#C4BEB4]' : 'text-[#57534C]'
                  }`}
                  strokeWidth={1.75}
                />
              ) : (
                <Users
                  className={`h-3.5 w-3.5 ${
                    isDark ? 'text-[#C4BEB4]' : 'text-[#57534C]'
                  }`}
                  strokeWidth={1.75}
                />
              )}
              <span>
                {receivingSlotIndex !== null
                  ? `Receiving shot ${receivingSlotIndex + 1}…`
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
              onClick={onShutterPress}
            />
          )}
        </div>

        {/* Right: Active Turn/Retake Cue + Live Photo Toggle */}
        <div className="flex items-center justify-end gap-3">
          {rightStatusHint && (
            <span
              className={`hidden font-mono text-[11px] tracking-[0.06em] xl:inline ${
                isDark ? 'text-[#A8A298]' : 'text-[#57534C]'
              }`}
            >
              {rightStatusHint}
            </span>
          )}

          <HoverTip text="Records a Live Photo motion burst before each snap for Animated GIF & 9:16 Story exports">
            <button
              type="button"
              onClick={() => {
                onMarkFilmLiveSeen?.();
                onToggleLiveBurst();
              }}
              disabled={isCapturing}
              aria-pressed={liveBurstEnabled}
              className={`tactile-btn inline-flex min-h-[36px] flex-shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium cursor-pointer disabled:opacity-45 ${
                liveBurstEnabled
                  ? isDark
                    ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                    : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : isDark
                    ? 'border-[#F4F1EA]/16 bg-[#24221F] text-[#B8B2A8] hover:border-[#F4F1EA]/45 hover:text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
              }`}
            >
              <LivePhotoIcon active={liveBurstEnabled} className="h-4 w-4" />
              <span>Live Photo</span>
            </button>
          </HoverTip>
        </div>
      </div>
    </div>
  );
});
