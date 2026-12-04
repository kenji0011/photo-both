import { Volume2, VolumeX } from 'lucide-react';

interface StudioHeaderProps {
  activeStep: 'capture' | 'dispenser';
  canAccessPrint: boolean;
  disabled?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onGoHome: () => void;
  onSelectStep: (step: 'capture' | 'dispenser') => void;
}

/**
 * Unified calm studio header shared across Capture Booth and Print Desk.
 * Provides one clear brand home link, a 2-step interactive kiosk stepper, and sound toggle.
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
    <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#D6D0C4] bg-[#F4F1EA] px-3 sm:h-13 sm:px-6">
      {/* Left: Quiet Brand Home Link */}
      <button
        type="button"
        onClick={onGoHome}
        disabled={disabled}
        title="Return to entrance"
        className="font-editorial text-[22px] leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer disabled:opacity-40 sm:text-2xl"
      >
        KOMA <span className="italic">Booth</span>
      </button>

      {/* Center: Minimal 2-Step Kiosk Stepper */}
      <nav
        aria-label="Photobooth steps"
        className="inline-flex items-center rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] p-0.5"
      >
        <button
          type="button"
          onClick={() => onSelectStep('capture')}
          disabled={disabled}
          aria-current={activeStep === 'capture' ? 'step' : undefined}
          className={`rounded-[2px] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-40 sm:px-3.5 ${
            activeStep === 'capture'
              ? 'bg-[#181715] text-[#F4F1EA]'
              : 'text-[#6E6A63] hover:text-[#181715]'
          }`}
        >
          01 Capture
        </button>

        <button
          type="button"
          onClick={() => {
            if (canAccessPrint) onSelectStep('dispenser');
          }}
          disabled={disabled || !canAccessPrint}
          aria-current={activeStep === 'dispenser' ? 'step' : undefined}
          className={`rounded-[2px] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors sm:px-3.5 ${
            activeStep === 'dispenser'
              ? 'bg-[#181715] text-[#F4F1EA] cursor-pointer'
              : canAccessPrint
                ? 'text-[#181715] hover:bg-[#F4F1EA]/70 cursor-pointer'
                : 'text-[#6E6A63]/50 cursor-not-allowed'
          }`}
        >
          02 Print
        </button>
      </nav>

      {/* Right: Single Global Utility (Sound Toggle) */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute shutter audio' : 'Mute shutter audio'}
          title={muted ? 'Unmute sound' : 'Mute sound'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#6E6A63]" strokeWidth={1.75} />
          ) : (
            <Volume2 className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </header>
  );
}
