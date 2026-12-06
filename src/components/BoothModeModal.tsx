import { ArrowRight, Camera, Users, X } from 'lucide-react';
import { useEffect } from 'react';
import { playToggleClick } from '../lib/sound';

interface BoothModeModalProps {
  open: boolean;
  muted: boolean;
  onClose: () => void;
  onChooseSolo: () => void;
  onChooseDuo: () => void;
}

/**
 * First prompt shown when entering the booth: shoot Solo on this device,
 * or pair two devices for a Duo Booth session.
 */
export function BoothModeModal({
  open,
  muted,
  onClose,
  onChooseSolo,
  onChooseDuo,
}: BoothModeModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booth-mode-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/55 px-4 py-6 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-panel-swap w-full max-w-[520px] overflow-hidden rounded-[22px] border border-[#181715] bg-[#F4F1EA] text-[#181715] shadow-[0_4px_12px_rgba(22,21,19,0.16),0_28px_60px_-16px_rgba(22,21,19,0.42)]">
        <div className="flex items-start justify-between gap-3 border-b border-[#D6D0C4] px-5 pt-5 pb-4">
          <div>
            <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#57534C]">
              Step Inside
            </p>
            <h2
              id="booth-mode-title"
              className="font-editorial text-[30px] leading-none text-[#181715]"
            >
              How are you <span className="italic">shooting?</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onClose();
            }}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChooseSolo();
            }}
            className="group flex flex-col items-start gap-3 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] p-4 text-left transition-colors hover:border-[#181715] cursor-pointer"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715]">
              <Camera className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block font-editorial text-2xl leading-none text-[#181715]">
                Solo <span className="italic">Booth</span>
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-[#57534C]">
                One device, one camera. Shoot alone or squeeze in together.
              </span>
            </span>
            <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-[#181715]">
              Start shooting
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChooseDuo();
            }}
            className="group flex flex-col items-start gap-3 rounded-2xl border border-[#181715] bg-[#181715] p-4 text-left text-[#F4F1EA] transition-colors hover:bg-[#262421] cursor-pointer"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#F4F1EA]/10 text-[#F4F1EA]">
              <Users className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block font-editorial text-2xl leading-none text-[#F4F1EA]">
                Duo <span className="italic">Booth</span>
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-[#C4BEB4]">
                Two devices, one strip. Invite a friend with a code or link and
                take turns filling the card.
              </span>
            </span>
            <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-[#F4F1EA]">
              Create or join a room
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
