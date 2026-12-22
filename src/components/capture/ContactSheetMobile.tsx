import { ArrowLeftRight, ChevronDown, Film } from 'lucide-react';
import { memo } from 'react';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from '../../lib/studioLight';
import type {
  CapturedShot,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../../types/booth';
import { SubtleNumber } from '../SubtleNumber';
import { FILTER_THUMB_LABELS } from './FilmFilterCarousel';

interface ContactSheetMobileProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  filterTrayOpen: boolean;
  lightMode: StudioLightMode;
  shots: (CapturedShot | null)[];
  filledCount: number;
  isCapturing: boolean;
  targetedRetakeIdx: number | null;
  swapSourceIdx: number | null;
  highlightSlotIdx: number | null;
  hasSwapHandler: boolean;
  muted: boolean;
  onToggleFilterTray: () => void;
  onSelectRetakeSlot: (index: number) => void;
  onTapSlotForSwap: (index: number) => void;
  onCancelSwap: () => void;
  onCancelRetake: () => void;
}

export const ContactSheetMobile = memo(function ContactSheetMobile({
  layoutId,
  finishId,
  filterId,
  filterTrayOpen,
  lightMode,
  shots,
  filledCount,
  isCapturing,
  targetedRetakeIdx,
  swapSourceIdx,
  highlightSlotIdx,
  hasSwapHandler,
  onToggleFilterTray,
  onSelectRetakeSlot,
  onTapSlotForSwap,
  onCancelSwap,
  onCancelRetake,
}: ContactSheetMobileProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];
  const filterPreset = FILM_FILTERS[filterId];
  const filterButtonLabel =
    filterId === 'raw' ? 'Filters' : FILTER_THUMB_LABELS[filterId];
  const lightTokens = STUDIO_LIGHT_MODES[lightMode];
  const isDark = lightTokens.isDark;
  const hasRightActionButton =
    swapSourceIdx !== null ||
    targetedRetakeIdx !== null ||
    (filledCount >= 2 && hasSwapHandler && !isCapturing);
  const compactFilterTrigger = layout.slotCount >= 6;

  return (
    <div
      className={`flex items-center justify-between gap-2 border-b px-3 py-2 transition-[background-color,border-color,color] duration-350 ${
        isDark
          ? 'border-[#F4F1EA]/10 text-[#F4F1EA]'
          : 'border-[#181715]/10 text-[#181715]'
      }`}
      style={{ backgroundColor: lightTokens.deckBg }}
    >
      {/* Left: Collapsible Film Filters Toggle (sits directly above the expanding filter tray) */}
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={onToggleFilterTray}
          disabled={isCapturing}
          aria-expanded={filterTrayOpen}
          aria-label={`Toggle film filters (${filterPreset.label})`}
          className={`tactile-btn relative inline-flex h-[34px] items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap after:absolute after:-inset-1 after:content-[''] cursor-pointer disabled:opacity-40 ${
            filterId !== 'raw' || filterTrayOpen
              ? isDark
                ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
              : isDark
                ? 'border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA]'
                : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
          }`}
        >
          <Film className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
          <span
            className={`truncate ${
              compactFilterTrigger
                ? 'hidden min-[420px]:inline max-w-[64px]'
                : hasRightActionButton
                  ? 'max-w-[62px] min-[410px]:max-w-[78px]'
                  : 'max-w-[80px] min-[400px]:max-w-[96px]'
            }`}
          >
            {filterButtonLabel}
          </span>
          <ChevronDown
            className={`h-3 w-3 flex-shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              filterTrayOpen ? '-scale-y-100' : ''
            }`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div
        className="inline-flex min-w-0 items-center gap-1 overflow-x-auto rounded-[4px] border p-1 shadow-[0_1px_2px_rgba(24,23,21,0.08)] koma-no-scrollbar"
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
                ? '38px'
                : '42px';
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

      <div className="flex shrink-0 items-center justify-end gap-1">
        {swapSourceIdx !== null ? (
          <button
            type="button"
            onClick={onCancelSwap}
            className={`relative min-h-[32px] rounded-full border px-2.5 text-[11px] font-medium transition-transform duration-150 after:absolute after:-inset-1 after:content-[''] active:scale-[0.97] cursor-pointer ${
              isDark
                ? 'border-[#D9381E]/55 bg-[#D9381E]/20 text-[#FAF9F6]'
                : 'border-[#D9381E]/40 bg-[#D9381E]/10 text-[#B52D18]'
            }`}
          >
            Cancel
          </button>
        ) : targetedRetakeIdx !== null ? (
          <button
            type="button"
            onClick={onCancelRetake}
            className={`relative min-h-[32px] rounded-full border px-2.5 text-[11px] font-medium transition-transform duration-150 after:absolute after:-inset-1 after:content-[''] active:scale-[0.97] cursor-pointer ${
              isDark
                ? 'border-[#D9381E]/55 bg-[#D9381E]/20 text-[#FAF9F6]'
                : 'border-[#D9381E]/40 bg-[#D9381E]/10 text-[#B52D18]'
            }`}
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
            className={`tactile-btn relative inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium after:absolute after:-inset-1 after:content-[''] cursor-pointer ${
              isDark
                ? 'border-[#F4F1EA]/18 bg-[#24221F] text-[#F4F1EA]'
                : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
            }`}
          >
            <ArrowLeftRight className="h-3 w-3" strokeWidth={1.75} />
            <span>Swap</span>
          </button>
        ) : (
          <span
            className={`font-mono text-[11px] font-medium tabular-nums ${
              isDark ? 'text-[#A8A298]' : 'text-[#57534C]'
            }`}
          >
            <SubtleNumber value={filledCount} />/{layout.slotCount}
          </span>
        )}
      </div>
    </div>
  );
});
