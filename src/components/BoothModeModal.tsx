import { ArrowRight, Camera, Users, X } from 'lucide-react';
import { useEffect } from 'react';
import { useModalPresence } from '../hooks/useModalPresence';

interface BoothModeModalProps {
  open: boolean;
  muted?: boolean;
  onClose: () => void;
  onChooseSolo: () => void;
  onChooseDuo: () => void;
}

/**
 * Compact mode chooser shown when entering the booth:
 * Solo Booth on this device or Duo Booth linked across two devices.
 */
export function BoothModeModal({
  open,
  onClose,
  onChooseSolo,
  onChooseDuo,
}: BoothModeModalProps) {
  const { mounted, phase } = useModalPresence(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!mounted) return null;

  const stateClass =
    phase === 'open' ? 'is-open' : phase === 'closing' ? 'is-closing' : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booth-mode-title"
      className={`t-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/52 px-4 py-6 backdrop-blur-[2px] ${stateClass}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`t-modal w-full max-w-[404px] overflow-hidden rounded-[22px] border border-[#181715]/14 bg-[#F4F1EA] text-[#181715] shadow-[0_4px_12px_rgba(22,21,19,0.14),0_26px_56px_-16px_rgba(22,21,19,0.4)] ${stateClass}`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4.5 pb-3">
          <h2
            id="booth-mode-title"
            className="font-editorial text-[26px] leading-none tracking-[-0.015em] text-[#181715]"
          >
            How are you shooting?
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="relative inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#181715] transition-[transform,border-color,background-color] duration-150 after:absolute after:-inset-2 after:content-[''] hover:border-[#181715]/45 active:scale-[0.95] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 px-3 pt-1 pb-3">
          <button
            type="button"
            onClick={onChooseSolo}
            className="group flex w-full items-center gap-3.5 rounded-[14px] border border-[#181715]/12 bg-[#FAF9F6] px-4 py-3.5 text-left transition-[transform,border-color,background-color] duration-150 hover:border-[#181715]/45 hover:bg-white active:scale-[0.985] cursor-pointer"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#181715] text-[#F4F1EA]">
              <Camera className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-editorial text-[21px] leading-tight text-[#181715]">
                Solo Booth
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#57534C]">
                Use this camera alone or together
              </span>
            </span>
            <ArrowRight
              className="h-4 w-4 flex-shrink-0 text-[#57534C] transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-[#181715]"
              strokeWidth={1.75}
            />
          </button>

          <button
            type="button"
            onClick={onChooseDuo}
            className="group flex w-full items-center gap-3.5 rounded-[14px] border border-[#181715]/12 bg-[#FAF9F6] px-4 py-3.5 text-left transition-[transform,border-color,background-color] duration-150 hover:border-[#181715]/45 hover:bg-white active:scale-[0.985] cursor-pointer"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/14 bg-[#EAE5DA] text-[#181715]">
              <Users className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-editorial text-[21px] leading-tight text-[#181715]">
                Duo Booth
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#57534C]">
                Link two devices with a room code
              </span>
            </span>
            <ArrowRight
              className="h-4 w-4 flex-shrink-0 text-[#57534C] transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-[#181715]"
              strokeWidth={1.75}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
