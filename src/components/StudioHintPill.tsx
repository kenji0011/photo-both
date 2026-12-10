import { X } from 'lucide-react';
import type { StudioHintDefinition } from '../lib/hints';
import { playToggleClick } from '../lib/sound';

interface StudioHintPillProps {
  hint: StudioHintDefinition | null;
  isTouchDevice: boolean;
  tone?: 'paper' | 'darkroom';
  /** 'card' = single elevated slip in open studio bay; 'bar' = flat architectural top strip inside a panel */
  variant?: 'card' | 'bar';
  showHideAll?: boolean;
  muted?: boolean;
  onDismiss: (id: StudioHintDefinition['id']) => void;
  onDismissAll?: () => void;
  className?: string;
}

/**
 * Quiet, high-contrast editorial whisper tip shown strictly one at a time for first-time visitors.
 * Built to sit in dedicated layout slots (never floating over the camera lens or photocard preview).
 */
export function StudioHintPill({
  hint,
  isTouchDevice,
  tone = 'paper',
  variant = 'card',
  showHideAll = false,
  muted = false,
  onDismiss,
  onDismissAll,
  className = '',
}: StudioHintPillProps) {
  if (!hint) return null;

  const body = isTouchDevice && hint.touchBody ? hint.touchBody : hint.body;
  const isDark = tone === 'darkroom';
  const isBar = variant === 'bar';

  const surfaceClass = isBar
    ? isDark
      ? 'w-full border-b border-[#F4F1EA]/12 bg-[#211F1C] px-3.5 py-2.5 text-[#FAF9F6] sm:px-5'
      : 'w-full border-b border-[#181715]/10 bg-[#EAE5DA]/75 px-3.5 py-2.5 text-[#181715] sm:px-6'
    : isDark
      ? 'w-full max-w-[540px] rounded-2xl border border-[#F4F1EA]/15 bg-[#22201D] px-3.5 py-2.5 text-[#FAF9F6] shadow-[inset_0_1px_0_rgba(255,252,246,0.07),0_8px_20px_-14px_rgba(0,0,0,0.7)]'
      : 'w-full max-w-[540px] rounded-2xl border border-[#181715]/12 bg-[#FAF9F6] px-3.5 py-2.5 text-[#181715] shadow-[0_6px_18px_-12px_rgba(24,23,21,0.2)]';

  return (
    <div
      key={hint.id}
      role="status"
      aria-live="polite"
      className={`animate-hint-enter flex items-center justify-between gap-3 text-left ${surfaceClass} ${className}`}
    >
      <p className="min-w-0 flex-1 text-[12.5px] leading-[1.45] font-normal text-pretty sm:text-[13px]">
        <span
          className={`font-medium ${
            isDark ? 'text-[#FAF9F6]' : 'text-[#181715]'
          }`}
        >
          {hint.title}
        </span>
        <span
          aria-hidden="true"
          className={`mx-1.5 ${
            isDark ? 'text-[#F4F1EA]/40' : 'text-[#181715]/30'
          }`}
        >
          —
        </span>
        <span className={isDark ? 'text-[#D8D3C9]' : 'text-[#4A4640]'}>
          {body}
        </span>
      </p>

      <div className="flex flex-shrink-0 items-center gap-1.5">
        {showHideAll && onDismissAll && (
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onDismissAll();
            }}
            className={`inline-flex min-h-[28px] items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              isDark
                ? 'border border-[#F4F1EA]/16 bg-[#F4F1EA]/6 text-[#D8D3C9] hover:border-[#F4F1EA]/40 hover:text-[#FAF9F6]'
                : 'border border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] hover:border-[#181715]/40 hover:text-[#181715]'
            }`}
          >
            Hide all
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playToggleClick(muted);
            onDismiss(hint.id);
          }}
          aria-label={`Dismiss tip: ${hint.title}`}
          className={`relative inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full transition-[transform,colors] duration-150 after:absolute after:-inset-2 after:content-[''] active:scale-[0.97] cursor-pointer ${
            isDark
              ? 'text-[#D8D3C9] hover:bg-[#F4F1EA]/12 hover:text-[#FAF9F6]'
              : 'text-[#57534C] hover:bg-[#181715]/8 hover:text-[#181715]'
          }`}
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
