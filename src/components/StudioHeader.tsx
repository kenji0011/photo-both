import { CircleHelp, Users, Volume2, VolumeX } from 'lucide-react';
import { memo, useRef } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from '../lib/studioLight';
import type { DuoConnectionStatus } from '../types/booth';
import { HoverTip } from './HoverTip';
import { SlidingPill } from './SlidingIndicator';

export type StudioStep = 'select-card' | 'capture' | 'dispenser';

interface StudioHeaderProps {
  activeStep: StudioStep;
  lightMode?: StudioLightMode;
  canAccessPrint: boolean;
  disabled?: boolean;
  muted: boolean;
  duoStatus?: DuoConnectionStatus;
  onOpenDuo?: () => void;
  onReplayHints?: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
  onSelectStep: (step: StudioStep) => void;
}

const STEPS: { id: StudioStep; label: string; tip: string }[] = [
  {
    id: 'select-card',
    label: 'Card',
    tip: 'Pick your photocard theme and layout format',
  },
  {
    id: 'capture',
    label: 'Shoot',
    tip: 'Take your photos or upload images from your device',
  },
  {
    id: 'dispenser',
    label: 'Print',
    tip: 'Customize captions, stickers, and export PNG, GIF, or 9:16 Story',
  },
];

/**
 * Adaptive minimalist 3-step studio header shared across Card, Shoot, and Print:
 * defaults to warm archival paper (#F4F1EA) across the full booth and smoothly
 * harmonizes with Softbox, Warm, or Darkroom screen fill lighting during Capture.
 */
export const StudioHeader = memo(function StudioHeader({
  activeStep,
  lightMode = 'studio',
  canAccessPrint,
  disabled = false,
  muted,
  duoStatus = 'idle',
  onOpenDuo,
  onReplayHints,
  onToggleMute,
  onGoHome,
  onSelectStep,
}: StudioHeaderProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const pillRect = useSlidingIndicator(navRef, activeStep);
  const lightTokens = STUDIO_LIGHT_MODES[lightMode];
  const isDark = lightTokens.isDark;
  const isDuoConnected = duoStatus === 'connected';
  const isDuoWaiting =
    duoStatus === 'waiting' ||
    duoStatus === 'creating' ||
    duoStatus === 'connecting';

  return (
    <header
      className={`grid h-13 flex-shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-b px-2.5 transition-[background-color,border-color,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] min-[390px]:gap-2 min-[390px]:px-3 sm:h-14 sm:px-6 ${
        isDark
          ? 'border-[#F4F1EA]/10 text-[#F4F1EA]'
          : 'border-[#181715]/10 text-[#181715]'
      }`}
      style={{ backgroundColor: lightTokens.headerBg }}
    >
      {/* Left: Brand Home Link */}
      <div className="justify-self-start">
        <HoverTip text="Return to KOMA Booth home page">
          <button
            type="button"
            onClick={onGoHome}
            disabled={disabled}
            className={`whitespace-nowrap font-editorial text-[17px] leading-none transition-opacity hover:opacity-70 cursor-pointer disabled:opacity-40 min-[390px]:text-[19px] sm:text-[24px] ${
              isDark ? 'text-[#F4F1EA]' : 'text-[#181715]'
            }`}
          >
            KOMA <span className="italic">Booth</span>
          </button>
        </HoverTip>
      </div>

      {/* Center: Mathematically Centered 3-Step SlidingPill Stepper */}
      <nav
        ref={navRef}
        aria-label="Photobooth steps"
        className={`relative inline-flex justify-self-center items-center rounded-full border p-1 transition-[background-color,border-color] duration-350 ${
          isDark
            ? 'border-[#F4F1EA]/12 bg-[#22201D]'
            : 'border-[#181715]/10 bg-[#181715]/[0.05]'
        }`}
      >
        <SlidingPill
          rect={pillRect}
          className={isDark ? 'bg-[#F4F1EA]' : 'bg-[#181715]'}
        />

        {STEPS.map((step) => {
          const isActive = activeStep === step.id;
          const isLocked = step.id === 'dispenser' && !canAccessPrint;
          return (
            <HoverTip
              key={step.id}
              text={
                isLocked
                  ? 'Finish taking your photos first to unlock the Print Desk'
                  : step.tip
              }
            >
              <button
                type="button"
                data-pill-key={step.id}
                onClick={() => {
                  if (!isLocked) {
                    onSelectStep(step.id);
                  }
                }}
                disabled={disabled || isLocked}
                aria-current={isActive ? 'step' : undefined}
                className={`relative z-10 inline-flex min-h-[32px] items-center justify-center rounded-full px-2.5 text-xs leading-none font-medium transition-[transform,color] duration-200 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] active:scale-[0.97] min-[390px]:px-3 sm:px-4.5 sm:text-[13px] ${
                  isActive
                    ? isDark
                      ? 'text-[#181715] cursor-pointer'
                      : 'text-[#F4F1EA] cursor-pointer'
                    : isLocked
                      ? isDark
                        ? 'text-[#A8A298]/40 cursor-not-allowed'
                        : 'text-[#57534C]/45 cursor-not-allowed'
                      : isDark
                        ? 'text-[#C4BEB4] hover:text-[#F4F1EA] cursor-pointer'
                        : 'text-[#57534C] hover:text-[#181715] cursor-pointer'
                }`}
              >
                <span className="trim-cap">{step.label}</span>
              </button>
            </HoverTip>
          );
        })}
      </nav>

      {/* Right: Duo Booth Pairing, Tips & Shutter Sound Toggle */}
      <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
        {onOpenDuo && (
          <HoverTip
            text={
              isDuoConnected
                ? 'Duo Booth live (2/2 connected) — click to view room or leave'
                : isDuoWaiting
                  ? 'Waiting for your friend to join Duo Booth — click for room code'
                  : 'Pair two devices with a code or link to shoot a split-frame strip together'
            }
          >
            <button
              type="button"
              onClick={onOpenDuo}
              disabled={disabled}
              aria-label={
                isDuoConnected
                  ? 'Duo Booth connected (2 of 2) — open room'
                  : isDuoWaiting
                    ? 'Duo Booth waiting for friend — open room'
                    : 'Open Duo Booth cross-device sharing'
              }
              className={`tactile-btn relative inline-flex h-9 w-9 flex-shrink-0 items-center justify-center gap-1.5 rounded-full border text-xs font-medium after:absolute after:-inset-1 after:content-[''] cursor-pointer disabled:opacity-45 sm:w-auto sm:px-3.5 sm:after:inset-0 ${
                isDuoConnected
                  ? isDark
                    ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                    : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : isDuoWaiting
                    ? isDark
                      ? 'border-[#F4F1EA]/45 bg-[#22201D] text-[#F4F1EA]'
                      : 'border-[#181715]/45 bg-[#181715]/[0.06] text-[#181715]'
                    : isDark
                      ? 'border-[#F4F1EA]/15 bg-[#22201D] text-[#F4F1EA] hover:border-[#F4F1EA]/45'
                      : 'border-[#181715]/12 bg-[#181715]/[0.045] text-[#181715] hover:border-[#181715]/45'
              }`}
            >
              <Users
                className="h-4 w-4 flex-shrink-0 sm:h-3.5 sm:w-3.5"
                strokeWidth={1.75}
              />
              <span className="hidden tabular-nums sm:inline">
                {isDuoConnected ? 'Duo 2/2' : isDuoWaiting ? 'Waiting' : 'Duo'}
              </span>
            </button>
          </HoverTip>
        )}

        {onReplayHints && (
          <HoverTip text="Show first-timer studio tips again">
            <button
              type="button"
              onClick={onReplayHints}
              disabled={disabled}
              aria-label="Replay first-timer studio tips"
              className={`hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,border-color,color,background-color] duration-200 active:scale-[0.95] cursor-pointer disabled:opacity-45 sm:inline-flex ${
                isDark
                  ? 'border-[#F4F1EA]/15 bg-[#22201D] text-[#C4BEB4] hover:border-[#F4F1EA]/45 hover:text-[#F4F1EA]'
                  : 'border-[#181715]/12 bg-[#181715]/[0.045] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
              }`}
            >
              <CircleHelp className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </HoverTip>
        )}

        <HoverTip
          text={
            muted
              ? 'Sound is muted — click to enable mechanical shutter audio'
              : 'Click to mute countdown ticks & shutter sound'
          }
        >
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute shutter sound' : 'Mute shutter sound'}
            className={`relative inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,border-color,color,background-color] duration-200 after:absolute after:-inset-1 after:content-[''] active:scale-[0.95] cursor-pointer sm:after:inset-0 ${
              isDark
                ? 'border-[#F4F1EA]/15 bg-[#22201D] text-[#F4F1EA] hover:border-[#F4F1EA]/45'
                : 'border-[#181715]/12 bg-[#181715]/[0.045] text-[#181715] hover:border-[#181715]/45'
            }`}
          >
            <span className="grid grid-cols-1 grid-rows-1 place-items-center">
              <VolumeX
                className={`icon-swap-layer col-start-1 row-start-1 h-4 w-4 ${
                  isDark ? 'text-[#A8A298]' : 'text-[#57534C]'
                } ${muted ? 'is-active' : 'is-inactive'}`}
                strokeWidth={1.75}
              />
              <Volume2
                className={`icon-swap-layer col-start-1 row-start-1 h-4 w-4 ${
                  !muted ? 'is-active' : 'is-inactive'
                }`}
                strokeWidth={1.75}
              />
            </span>
          </button>
        </HoverTip>
      </div>
    </header>
  );
});
