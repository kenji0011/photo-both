import { Camera, Users, X } from 'lucide-react';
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
      <div className="animate-panel-swap w-full max-w-[520px] overflow-hidden rounded-[24px] border border-[#181715]/14 bg-[#F4F1EA] text-[#181715] shadow-[0_4px_12px_rgba(22,21,19,0.16),0_28px_60px_-16px_rgba(22,21,19,0.42)]">
        <div className="flex items-start justify-between gap-3 border-b border-[#181715]/10 px-5 pt-5 pb-4">
          <h2
            id="booth-mode-title"
            className="font-editorial text-[30px] leading-none text-[#181715]"
          >
            How are you shooting?
          </h2>
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onClose();
            }}
            aria-label="Close"
            className="relative inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#181715] transition-[transform,colors] duration-150 after:absolute after:-inset-2 after:content-[''] hover:border-[#181715]/45 active:scale-[0.97] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChooseSolo();
            }}
            className="group flex flex-col items-start gap-3 rounded-[14px] border border-[#181715]/12 bg-[#FAF9F6] p-4 text-left transition-[transform,border-color,background-color] duration-150 hover:border-[#181715]/45 active:scale-[0.97] cursor-pointer"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#181715]">
              <Camera className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block font-editorial text-2xl leading-none text-[#181715]">
                Solo Booth
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-[#57534C]">
                One device, one camera. Shoot alone or squeeze in together.
              </span>
            </span>
            <span className="mt-auto text-xs font-medium text-[#181715] underline decoration-[#181715]/0 decoration-[1px] underline-offset-[0.22em] transition-colors duration-150 group-hover:decoration-[#181715]/50">
              Start shooting
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChooseDuo();
            }}
            className="group flex flex-col items-start gap-3 rounded-[14px] border border-[#181715] bg-[#181715] p-4 text-left text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-[transform,background-color] duration-150 hover:bg-[#262421] active:scale-[0.97] cursor-pointer"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F4F1EA]/18 bg-[#F4F1EA]/10 text-[#F4F1EA]">
              <Users className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block font-editorial text-2xl leading-none text-[#F4F1EA]">
                Duo Booth
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-[#C4BEB4]">
                Two devices, one strip. Invite a friend with a code or link and
                take turns filling the card.
              </span>
            </span>
            <span className="mt-auto text-xs font-medium text-[#F4F1EA] underline decoration-[#F4F1EA]/0 decoration-[1px] underline-offset-[0.22em] transition-colors duration-150 group-hover:decoration-[#F4F1EA]/55">
              Create or join a room
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
