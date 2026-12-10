import { X } from 'lucide-react';
import type { StudioHintDefinition } from '../lib/hints';
import { playToggleClick } from '../lib/sound';

interface StudioHintPillProps {
  hint: StudioHintDefinition | null;
  isTouchDevice: boolean;
  tone?: 'paper' | 'darkroom';
  showHideAll?: boolean;
  muted?: boolean;
  onDismiss: (id: StudioHintDefinition['id']) => void;
  onDismissAll?: () => void;
  className?: string;
}

/**
 * Quiet, editorial archival whisper slip shown strictly one at a time for first-time visitors.
 * Auto-adapts phrasing for touch vs fine-pointer devices and never blocks primary studio controls.
 */
export function StudioHintPill({
  hint,
  isTouchDevice,
  tone = 'paper',
  showHideAll = false,
  muted = false,
  onDismiss,
  onDismissAll,
  className = '',
}: StudioHintPillProps) {
  if (!hint) return null;

  const body = isTouchDevice && hint.touchBody ? hint.touchBody : hint.body;
  const isDark = tone === 'darkroom';

  return (
    <div
      key={hint.id}
      role="status"
      aria-live="polite"
      className={`animate-hint-enter pointer-events-auto flex w-full max-w-[440px] items-start gap-2.5 rounded-2xl border px-3 py-2 text-left ${
        isDark
          ? 'border-[#F4F1EA]/18 bg-[#161513]/92 text-[#F4F1EA] shadow-[0_10px_28px_-14px_rgba(0,0,0,0.75)] backdrop-blur-sm'
          : 'border-[#181715]/14 bg-[#FAF9F6]/96 text-[#181715] shadow-[0_10px_24px_-14px_rgba(24,23,21,0.28)] backdrop-blur-sm'
      } ${className}`}
    >
      {/* Crisp hardware vermilion left registration rule */}
      <span
        aria-hidden="true"
        className="mt-0.5 h-7 w-[2.5px] flex-shrink-0 rounded-full bg-[#D9381E]"
      />

      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] leading-snug text-pretty sm:text-xs">
          <strong
            className={`font-medium ${
              isDark ? 'text-[#FAF9F6]' : 'text-[#181715]'
            }`}
          >
            {hint.title}
          </strong>
          <span
            className={`mx-1.5 ${
              isDark ? 'text-[#F4F1EA]/35' : 'text-[#181715]/30'
            }`}
          >
            —
          </span>
          <span className={isDark ? 'text-[#F4F1EA]/80' : 'text-[#57534C]'}>
            {body}
          </span>
        </p>

        {showHideAll && onDismissAll && (
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onDismissAll();
            }}
            className={`mt-1 text-[10.5px] font-medium underline underline-offset-2 transition-opacity hover:opacity-100 cursor-pointer ${
              isDark
                ? 'text-[#F4F1EA]/60 opacity-85'
                : 'text-[#57534C] opacity-80'
            }`}
          >
            Hide all tips
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          playToggleClick(muted);
          onDismiss(hint.id);
        }}
        aria-label={`Dismiss tip: ${hint.title}`}
        className={`relative mt-0.5 inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full transition-[transform,colors] duration-150 after:absolute after:-inset-2 after:content-[''] active:scale-[0.95] cursor-pointer ${
          isDark
            ? 'text-[#F4F1EA]/60 hover:bg-[#F4F1EA]/12 hover:text-[#FAF9F6]'
            : 'text-[#57534C] hover:bg-[#181715]/8 hover:text-[#181715]'
        }`}
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
    </div>
  );
}
