import { CircleHelp, Users, Volume2, VolumeX } from 'lucide-react';
import { memo, useRef } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { playToggleClick } from '../lib/sound';
import type { DuoConnectionStatus } from '../types/booth';
import { HoverTip } from './HoverTip';
import { SlidingPill } from './SlidingIndicator';

export type StudioStep = 'select-card' | 'capture' | 'dispenser';

interface StudioHeaderProps {
  activeStep: StudioStep;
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
    tip: 'Customize captions, stamps, and export PNG, GIF, or 9:16 Story',
  },
];

/**
 * Unified, highly readable 3-step studio header shared across Card Selection, Capture, and Print.
 */
export const StudioHeader = memo(function StudioHeader({
  activeStep,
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
  const isDuoConnected = duoStatus === 'connected';
  const isDuoWaiting =
    duoStatus === 'waiting' ||
    duoStatus === 'creating' ||
    duoStatus === 'connecting';

  return (
    <header className="grid h-13 flex-shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[#181715]/10 bg-[#F4F1EA] px-3 sm:h-14 sm:px-6">
      {/* Left: Brand Home Link */}
      <div className="justify-self-start">
        <HoverTip text="Return to KOMA Booth home page">
          <button
            type="button"
            onClick={onGoHome}
            disabled={disabled}
            className="whitespace-nowrap font-editorial text-[19px] leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer disabled:opacity-40 sm:text-[26px]"
          >
            KOMA <span className="italic">Booth</span>
          </button>
        </HoverTip>
      </div>

      {/* Center: Mathematically Centered 3-Step Interactive Stepper with Sliding Active Highlight */}
      <nav
        ref={navRef}
        aria-label="Photobooth steps"
        className="relative inline-flex justify-self-center items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-1"
      >
        <SlidingPill rect={pillRect} className="bg-[#181715]" />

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
                    playToggleClick(muted);
                    onSelectStep(step.id);
                  }
                }}
                disabled={disabled || isLocked}
                aria-current={isActive ? 'step' : undefined}
                className={`relative z-10 inline-flex min-h-[30px] items-center rounded-full px-3 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] sm:min-h-[32px] sm:px-4 sm:text-[13px] ${
                  isActive
                    ? 'text-[#F4F1EA] cursor-pointer'
                    : isLocked
                      ? 'text-[#57534C]/45 cursor-not-allowed'
                      : 'text-[#57534C] hover:text-[#181715] cursor-pointer'
                }`}
              >
                <span>{step.label}</span>
              </button>
            </HoverTip>
          );
        })}
      </nav>

      {/* Right: Duo Booth Pairing + Sound Toggle */}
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
              onClick={() => {
                playToggleClick(muted);
                onOpenDuo();
              }}
              disabled={disabled}
              aria-label={
                isDuoConnected
                  ? 'Duo Booth connected (2 of 2) — open room'
                  : isDuoWaiting
                    ? 'Duo Booth waiting for friend — open room'
                    : 'Open Duo Booth cross-device sharing'
              }
              className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center gap-1.5 rounded-full border text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-45 sm:w-auto sm:px-3 ${
                isDuoConnected
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : isDuoWaiting
                    ? 'border-[#181715]/45 bg-[#EAE5DA] text-[#181715]'
                    : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/45'
              }`}
            >
              <Users className="h-4 w-4 flex-shrink-0 sm:h-3.5 sm:w-3.5" strokeWidth={1.75} />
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
              onClick={() => {
                playToggleClick(muted);
                onReplayHints();
              }}
              disabled={disabled}
              aria-label="Replay first-timer studio tips"
              className="hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#181715]/45 hover:text-[#181715] active:scale-[0.97] cursor-pointer disabled:opacity-45 sm:inline-flex"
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
            onClick={() => {
              if (muted) playToggleClick(false, true);
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute shutter sound' : 'Mute shutter sound'}
            className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#181715] transition-[transform,colors] duration-150 hover:border-[#181715]/45 active:scale-[0.97] cursor-pointer"
          >
            <span className="grid grid-cols-1 grid-rows-1 place-items-center">
              <VolumeX
                className={`icon-swap-layer col-start-1 row-start-1 h-4 w-4 text-[#57534C] ${
                  muted ? 'is-active' : 'is-inactive'
                }`}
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
