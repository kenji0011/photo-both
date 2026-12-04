import { Volume2, VolumeX } from 'lucide-react';
import { useRef } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { playToggleClick } from '../lib/sound';
import { HoverTip } from './HoverTip';
import { SlidingPill } from './SlidingIndicator';

export type StudioStep = 'select-card' | 'capture' | 'dispenser';

interface StudioHeaderProps {
  activeStep: StudioStep;
  canAccessPrint: boolean;
  disabled?: boolean;
  muted: boolean;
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
export function StudioHeader({
  activeStep,
  canAccessPrint,
  disabled = false,
  muted,
  onToggleMute,
  onGoHome,
  onSelectStep,
}: StudioHeaderProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const pillRect = useSlidingIndicator(navRef, activeStep);

  return (
    <header className="grid h-13 flex-shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[#D6D0C4] bg-[#F4F1EA] px-3 sm:h-14 sm:px-6">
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
        className="relative inline-flex justify-self-center items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-1"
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
                className={`relative z-10 inline-flex min-h-[30px] items-center rounded-full px-3 text-xs font-medium transition-colors duration-200 sm:min-h-[32px] sm:px-4 sm:text-[13px] ${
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

      {/* Right: Sound Toggle */}
      <div className="justify-self-end">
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
            className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-all duration-150 hover:border-[#181715] active:scale-95 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#57534C]" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </HoverTip>
      </div>
    </header>
  );
}
