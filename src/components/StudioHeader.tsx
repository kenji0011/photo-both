import { Volume2, VolumeX } from 'lucide-react';
import { playToggleClick } from '../lib/sound';
import { HoverTip } from './HoverTip';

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

const STEPS: { id: StudioStep; num: string; label: string; tip: string }[] = [
  {
    id: 'select-card',
    num: '1',
    label: 'Card',
    tip: 'Pick your photocard design, format, and live film stock',
  },
  {
    id: 'capture',
    num: '2',
    label: 'Shoot',
    tip: 'Take your photos or upload images from your device',
  },
  {
    id: 'dispenser',
    num: '3',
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
  return (
    <header className="flex h-13 flex-shrink-0 items-center justify-between gap-2 border-b border-[#D6D0C4] bg-[#F4F1EA] px-3 sm:h-14 sm:px-6">
      {/* Left: Brand Home Link */}
      <HoverTip text="Return to KOMA Booth home page">
        <button
          type="button"
          onClick={onGoHome}
          disabled={disabled}
          className="font-editorial text-[22px] leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer disabled:opacity-40 sm:text-[26px]"
        >
          KOMA <span className="italic">Booth</span>
        </button>
      </HoverTip>

      {/* Center: Clean Pill-Shaped 3-Step Interactive Stepper */}
      <nav
        aria-label="Photobooth steps"
        className="inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-1"
      >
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
                onClick={() => {
                  if (!isLocked) {
                    playToggleClick(muted);
                    onSelectStep(step.id);
                  }
                }}
                disabled={disabled || isLocked}
                aria-current={isActive ? 'step' : undefined}
                className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors sm:px-4 sm:text-[13px] ${
                  isActive
                    ? 'bg-[#181715] text-[#F4F1EA] cursor-pointer'
                    : isLocked
                      ? 'text-[#57534C]/45 cursor-not-allowed'
                      : 'text-[#57534C] hover:text-[#181715] cursor-pointer'
                }`}
              >
                <span className="font-mono text-[11px] opacity-70">
                  {step.num}.
                </span>
                <span>{step.label}</span>
              </button>
            </HoverTip>
          );
        })}
      </nav>

      {/* Right: Sound Toggle */}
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
          className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#57534C]" strokeWidth={1.75} />
          ) : (
            <Volume2 className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </HoverTip>
    </header>
  );
}
