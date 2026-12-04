import { Volume2, VolumeX } from 'lucide-react';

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

const STEPS: { id: StudioStep; num: string; label: string }[] = [
  { id: 'select-card', num: '1', label: 'Card' },
  { id: 'capture', num: '2', label: 'Shoot' },
  { id: 'dispenser', num: '3', label: 'Print' },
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
      <button
        type="button"
        onClick={onGoHome}
        disabled={disabled}
        title="Return to entrance"
        className="font-editorial text-[22px] leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer disabled:opacity-40 sm:text-[26px]"
      >
        KOMA <span className="italic">Booth</span>
      </button>

      {/* Center: Clean 3-Step Interactive Stepper */}
      <nav
        aria-label="Photobooth steps"
        className="inline-flex items-center rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA] p-0.5"
      >
        {STEPS.map((step) => {
          const isActive = activeStep === step.id;
          const isLocked = step.id === 'dispenser' && !canAccessPrint;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                if (!isLocked) onSelectStep(step.id);
              }}
              disabled={disabled || isLocked}
              aria-current={isActive ? 'step' : undefined}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-[2px] px-2.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-[13px] ${
                isActive
                  ? 'bg-[#181715] text-[#F4F1EA] cursor-pointer'
                  : isLocked
                    ? 'text-[#57534C]/45 cursor-not-allowed'
                    : 'text-[#57534C] hover:text-[#181715] cursor-pointer'
              }`}
            >
              <span className="font-mono text-[11px] opacity-70">{step.num}.</span>
              <span>{step.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Sound Toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute shutter sound' : 'Mute shutter sound'}
        title={muted ? 'Unmute sound' : 'Mute sound'}
        className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
      >
        {muted ? (
          <VolumeX className="h-4 w-4 text-[#57534C]" strokeWidth={1.75} />
        ) : (
          <Volume2 className="h-4 w-4" strokeWidth={1.75} />
        )}
      </button>
    </header>
  );
}
