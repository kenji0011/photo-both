import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Printer,
  RotateCcw,
  Upload,
  Users,
} from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { FILM_FILTERS, FILTER_ORDER } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import { playToggleClick } from '../../lib/sound';
import type {
  FilterId,
  LayoutId,
  PaperFinishId,
  TimerMode,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { LivePhotoIcon } from '../LivePhotoIcon';
import { ShutterButton } from '../ShutterButton';
import { SlidingPill } from '../SlidingIndicator';

const TIMER_OPTIONS: { value: TimerMode; label: string; tip: string }[] = [
  { value: 3, label: '3s', tip: '3-second countdown before each automatic shot' },
  { value: 5, label: '5s', tip: '5-second countdown with extra time for group poses' },
  { value: 0, label: 'Manual', tip: 'Snap one frame each time you click the shutter' },
];

interface CaptureControlDeckProps {
  variant: 'desktop' | 'mobile';
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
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

export const CaptureControlDeck = memo(function CaptureControlDeck({
  variant,
  layoutId,
  finishId,
  filterId,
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
  muted,
  onFilterChange,
  onTimerModeChange,
  onToggleLiveBurst,
  onShutterPress,
  onTriggerUpload,
  onClearAll,
  onProceedToPrint,
  onMarkFilmLiveSeen,
}: CaptureControlDeckProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];

  const filmTrackRef = useRef<HTMLDivElement | null>(null);
  const timerTrackRef = useRef<HTMLDivElement | null>(null);
  const desktopFilmScrollRef = useRef<HTMLDivElement | null>(null);
  const [filmEdges, setFilmEdges] = useState({ left: false, right: false });

  const filmRect = useSlidingIndicator(filmTrackRef, filterId);
  const timerRect = useSlidingIndicator(timerTrackRef, timerMode);

  const syncDesktopFilmScroll = useCallback(() => {
    const el = desktopFilmScrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setFilmEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    if (variant !== 'desktop') return;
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
  }, [syncDesktopFilmScroll, variant]);

  if (variant === 'mobile') {
    return (
      <>
        {/* Always-Visible Controls: Film Stock + Timer & Live */}
        <div className="flex flex-col gap-2.5 bg-[#F4F1EA] px-3.5 py-2.5">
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
                ref={filmTrackRef}
                className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-0.5"
              >
                <SlidingPill rect={filmRect} className="bg-[#181715]" />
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
                        onMarkFilmLiveSeen?.();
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

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-10 shrink-0 text-xs font-medium text-[#57534C]">
                Timer
              </span>
              <div
                ref={timerTrackRef}
                className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-0.5"
              >
                <SlidingPill rect={timerRect} className="bg-[#181715]" />
                {TIMER_OPTIONS.map((opt) => {
                  const active = timerMode === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      data-pill-key={opt.value}
                      onClick={() => {
                        playToggleClick(muted);
                        onTimerModeChange(opt.value);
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
                  onClick={onClearAll}
                  disabled={isCapturing}
                  aria-label="Clear all shots"
                  className="tactile-btn inline-flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] hover:border-[#D9381E]/45 hover:text-[#D9381E] cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={onTriggerUpload}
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
                onClick={onTriggerUpload}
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
                {receivingSlotIndex !== null ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#57534C]" strokeWidth={1.75} />
                ) : (
                  <Users className="h-3.5 w-3.5 text-[#57534C]" strokeWidth={1.75} />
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

          <div className="justify-self-end">
            <button
              type="button"
              onClick={onProceedToPrint}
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
      </>
    );
  }

  return (
    <div className="flex flex-shrink-0 flex-col border-t border-[#181715]/10 bg-[#EAE5DA] px-6 py-3.5">
      <div className="flex items-center justify-between gap-4">
        {/* Film Stock Quick Picker */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {filmEdges.left && (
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
              filmEdges.left && filmEdges.right
                ? {
                    maskImage:
                      'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
                  }
                : filmEdges.right
                  ? {
                      maskImage:
                        'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                      WebkitMaskImage:
                        'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
                    }
                  : filmEdges.left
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
              ref={filmTrackRef}
              className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#F4F1EA] p-0.5"
            >
              <SlidingPill rect={filmRect} className="bg-[#181715]" />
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
                        onMarkFilmLiveSeen?.();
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

          {filmEdges.right && (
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
            ref={timerTrackRef}
            className="relative inline-flex items-center rounded-full border border-[#181715]/10 bg-[#F4F1EA] p-0.5"
          >
            <SlidingPill rect={timerRect} className="bg-[#181715]" />
            {TIMER_OPTIONS.map((opt) => {
              const active = timerMode === opt.value;
              return (
                <HoverTip key={opt.label} text={opt.tip}>
                  <button
                    type="button"
                    data-pill-key={opt.value}
                    onClick={() => {
                      playToggleClick(muted);
                      onTimerModeChange(opt.value);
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
                onMarkFilmLiveSeen?.();
                onToggleLiveBurst();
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
              {receivingSlotIndex !== null ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#57534C]" strokeWidth={1.75} />
              ) : (
                <Users className="h-3.5 w-3.5 text-[#57534C]" strokeWidth={1.75} />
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
  );
});
