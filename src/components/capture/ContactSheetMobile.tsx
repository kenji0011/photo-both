import { ArrowLeftRight } from 'lucide-react';
import { memo } from 'react';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import { playToggleClick } from '../../lib/sound';
import type {
  CapturedShot,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../../types/booth';

interface ContactSheetMobileProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  shots: (CapturedShot | null)[];
  filledCount: number;
  isCapturing: boolean;
  targetedRetakeIdx: number | null;
  swapSourceIdx: number | null;
  highlightSlotIdx: number | null;
  hasSwapHandler: boolean;
  muted: boolean;
  onSelectRetakeSlot: (index: number) => void;
  onTapSlotForSwap: (index: number) => void;
  onCancelSwap: () => void;
  onCancelRetake: () => void;
}

export const ContactSheetMobile = memo(function ContactSheetMobile({
  layoutId,
  finishId,
  filterId,
  shots,
  filledCount,
  isCapturing,
  targetedRetakeIdx,
  swapSourceIdx,
  highlightSlotIdx,
  hasSwapHandler,
  muted,
  onSelectRetakeSlot,
  onTapSlotForSwap,
  onCancelSwap,
  onCancelRetake,
}: ContactSheetMobileProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[#181715]/10 bg-[#EAE5DA]/85 px-3.5 py-2">
      <span className="justify-self-start font-mono text-[11px] font-medium text-[#57534C] tabular-nums">
        {filledCount}/{layout.slotCount}
      </span>

      <div
        className="inline-flex justify-self-center items-center gap-1 rounded-[4px] border p-1 shadow-[0_1px_2px_rgba(24,23,21,0.08)]"
        style={{
          backgroundColor: finish.paperHex,
          borderColor: finish.photoBorderHex,
        }}
      >
        {layout.slots.map((slot) => {
          const shot = shots[slot.index] ?? null;
          const isTargeted = targetedRetakeIdx === slot.index;
          const isSwapOrigin = swapSourceIdx === slot.index;
          const isHighlighted = highlightSlotIdx === slot.index;
          const thumbWidth =
            layout.slotCount >= 6
              ? '32px'
              : layout.slotAspect === 1
                ? '40px'
                : '48px';
          return (
            <button
              key={slot.index}
              type="button"
              onClick={() => {
                if (swapSourceIdx !== null) {
                  onTapSlotForSwap(slot.index);
                } else if (shot) {
                  onSelectRetakeSlot(slot.index);
                }
              }}
              aria-label={
                swapSourceIdx !== null
                  ? `Swap with slot ${slot.index + 1}`
                  : shot
                    ? `Retake shot ${slot.index + 1}`
                    : `Empty slot ${slot.index + 1}`
              }
              className={`relative h-10 overflow-hidden rounded-[2px] border transition-colors ${
                isSwapOrigin
                  ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                  : isTargeted
                    ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                    : swapSourceIdx !== null
                      ? 'border-dashed border-[#181715]'
                      : isHighlighted
                        ? 'border-[#181715]'
                        : 'border-black/20'
              } ${shot || swapSourceIdx !== null ? 'cursor-pointer' : 'cursor-default'}`}
              style={{
                width: thumbWidth,
                backgroundColor: finish.isDark ? '#201F1C' : '#DFD9CB',
              }}
            >
              {shot ? (
                <>
                  <div
                    key={shot.id}
                    className="animate-shot-develop h-full w-full"
                  >
                    <img
                      src={shot.stillUrl}
                      alt={`Shot ${slot.index + 1}`}
                      className="h-full w-full object-cover"
                      style={{
                        filter:
                          FILM_FILTERS[shot.filterId ?? filterId].cssFilter,
                      }}
                    />
                  </div>
                  {isSwapOrigin ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#D9381E]/80 text-[9px] font-medium text-[#FAF9F6]">
                      Move
                    </span>
                  ) : isTargeted ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#161513]/75 text-[9px] font-medium text-[#F4F1EA]">
                      Retake
                    </span>
                  ) : null}
                </>
              ) : (
                <span
                  className="flex h-full w-full items-center justify-center font-mono text-[11px] tabular-nums opacity-60"
                  style={{ color: finish.inkHex }}
                >
                  0{slot.index + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center justify-end justify-self-end gap-1">
        {swapSourceIdx !== null ? (
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onCancelSwap();
            }}
            className="rounded-full border border-[#D9381E]/35 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            Cancel swap
          </button>
        ) : targetedRetakeIdx !== null ? (
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onCancelRetake();
            }}
            className="rounded-full border border-[#D9381E]/35 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            Cancel
          </button>
        ) : filledCount >= 2 && hasSwapHandler && !isCapturing ? (
          <button
            type="button"
            onClick={() => {
              const firstFilled = shots.findIndex(Boolean);
              if (firstFilled !== -1) onTapSlotForSwap(firstFilled);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px] font-medium text-[#181715] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            <ArrowLeftRight className="h-3 w-3" strokeWidth={1.75} />
            <span>Swap</span>
          </button>
        ) : filledCount > 0 && !isCapturing ? (
          <span className="text-[11px] font-medium text-[#57534C]">
            Tap to retake
          </span>
        ) : (
          <span className="font-mono text-[10px] font-medium text-[#57534C]">
            {layout.shortLabel}
          </span>
        )}
      </div>
    </div>
  );
});
