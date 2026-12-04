import { Square } from 'lucide-react';

interface ShutterButtonProps {
  isCapturing: boolean;
  disabled?: boolean;
  pressed?: boolean;
  size?: 'md' | 'lg';
  ariaLabel: string;
  onClick: () => void;
}

/**
 * Leica-inspired 3D concave anodized soft-release shutter button:
 * thin matte darkroom collar, deep recessed black channel, bright-top
 * beveled anodized red lip, and smooth satin concave dish.
 */
export function ShutterButton({
  isCapturing,
  disabled = false,
  pressed = false,
  size = 'lg',
  ariaLabel,
  onClick,
}: ShutterButtonProps) {
  const dimensionClass =
    size === 'lg' ? 'h-[68px] w-[68px]' : 'h-[64px] w-[64px]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-pressed={pressed ? 'true' : undefined}
      aria-label={ariaLabel}
      className={`shutter-3d ${dimensionClass} flex-shrink-0 cursor-pointer select-none disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <span className="shutter-3d-well" aria-hidden="true">
        <span
          className={`shutter-3d-plunger ${
            isCapturing ? 'is-capturing text-[#F4F1EA]' : ''
          }`}
        >
          <span className="shutter-3d-dish">
            {isCapturing && (
              <Square className="relative z-10 h-4 w-4 fill-current drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" />
            )}
          </span>
        </span>
      </span>
    </button>
  );
}
