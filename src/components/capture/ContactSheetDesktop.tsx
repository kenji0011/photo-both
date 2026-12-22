import { ArrowLeftRight, Loader2, Printer, RotateCcw, Upload } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { useMeasuredSize } from '../../hooks/useMeasuredSize';
import { resolveDuoSlotOwner } from '../../lib/duoPlacement';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS, getEffectiveLayout } from '../../lib/layouts';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from '../../lib/studioLight';
import type {
  CapturedShot,
  DuoPlacementId,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { SubtleNumber } from '../SubtleNumber';

interface ContactSheetDesktopProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  lightMode: StudioLightMode;
  shots: (CapturedShot | null)[];
  filledCount: number;
  isComplete: boolean;
  isCapturing: boolean;
  isUploading: boolean;
  isDuoConnected: boolean;
  isDuoHost: boolean;
  isDuoGuest: boolean;
  duoSwapSides: boolean;
  effectiveDuoPlacement: DuoPlacementId;
  targetedRetakeIdx: number | null;
  swapSourceIdx: number | null;
  effectiveSlotIdx: number | null;
  nextEmptyIndex: number | null;
  muted: boolean;
  onCancelSwap: () => void;
  onCancelRetake: () => void;
  onClearAll: () => void;
  onSelectRetakeSlot: (index: number) => void;
  onTapSlotForSwap: (index: number) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  onMarkReorderSeen?: () => void;
  onTriggerUpload: () => void;
  onProceedToPrint: () => void;
}

export const ContactSheetDesktop = memo(function ContactSheetDesktop({
  layoutId,
  finishId,
  filterId,
  lightMode,
  shots,
  filledCount,
  isComplete,
  isCapturing,
  isUploading,
  isDuoConnected,
  isDuoHost,
  isDuoGuest,
  duoSwapSides,
  effectiveDuoPlacement,
  targetedRetakeIdx,
  swapSourceIdx,
  effectiveSlotIdx,
  nextEmptyIndex,
  onCancelSwap,
  onCancelRetake,
  onClearAll,
  onSelectRetakeSlot,
  onTapSlotForSwap,
  onSwapSlots,
  onMarkReorderSeen,
  onTriggerUpload,
  onProceedToPrint,
}: ContactSheetDesktopProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];
  const geom = getEffectiveLayout(layoutId, finishId);
  const lightTokens = STUDIO_LIGHT_MODES[lightMode];
  const isTwoColGrid = layoutId === 'grid-2x2' || layoutId === 'grid-2x3';

  const bodyRef = useRef<HTMLDivElement | null>(null);
  const bodySize = useMeasuredSize(bodyRef, { width: 320, height: 640 });
  const availCardW = Math.min(260, Math.max(132, bodySize.width - 40));
  const availCardH = Math.max(240, bodySize.height - 64);
  const fittedCardWidth = Math.round(
    Math.min(availCardW, availCardH * (geom.canvasWidth / geom.canvasHeight)),
  );

  const [dragSlotIdx, setDragSlotIdx] = useState<number | null>(null);
  const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);

  return (
    <aside
      className="relative flex w-[32%] flex-col border-l border-[#181715]/12 text-[#181715] transition-[background-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-h-0"
      style={{ backgroundColor: lightTokens.sidebarBg }}
    >
      {lightTokens.showGrid && (
        <div
          aria-hidden="true"
          className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-65"
        />
      )}
      <div
        className="relative z-10 flex items-center justify-between gap-2 border-b border-[#181715]/10 px-5 py-3 backdrop-blur-xs transition-[background-color] duration-350"
        style={{ backgroundColor: lightTokens.sidebarHeaderBg }}
      >
        <h2 className="font-editorial text-[20px] leading-none text-[#181715]">
          Your photocard
        </h2>
        <div className="flex items-center gap-2.5">
          {swapSourceIdx !== null ? (
            <button
              type="button"
              onClick={onCancelSwap}
              className="tactile-btn rounded-full border border-[#D9381E]/40 bg-[#D9381E]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B52D18] cursor-pointer"
            >
              Cancel swap
            </button>
          ) : filledCount > 0 && !isDuoGuest ? (
            <button
              type="button"
              onClick={onClearAll}
              disabled={isCapturing}
              className="tactile-btn inline-flex items-center gap-1 rounded-full border border-[#181715]/12 bg-[#FAF9F6]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] hover:border-[#D9381E]/45 hover:text-[#B52D18] cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              <span>Clear shots</span>
            </button>
          ) : null}
          <span className="font-mono text-xs text-[#57534C] tabular-nums">
            <SubtleNumber value={filledCount} /> / {layout.slotCount}
          </span>
        </div>
      </div>

      <div
        ref={bodyRef}
        className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-y-auto p-4 koma-scroll"
      >
        <div
          className="strip-paper-lift w-full rounded-[2px] p-3 pb-4 transition-[width] duration-250 ease-out"
          style={{
            maxWidth: `${fittedCardWidth}px`,
            backgroundColor: finish.paperHex,
            color: finish.inkHex,
          }}
        >
          <div
            className={
              layoutId === 'grid-2x2'
                ? 'grid grid-cols-2 gap-2'
                : isTwoColGrid
                  ? 'grid grid-cols-2 gap-1.5'
                  : 'flex flex-col gap-1.5'
            }
          >
            {layout.slots.map((slot) => {
              const shot = shots[slot.index] ?? null;
              const isTargeted = targetedRetakeIdx === slot.index;
              const isSwapOrigin = swapSourceIdx === slot.index;
              const isDragOver =
                dragOverSlotIdx === slot.index && dragSlotIdx !== slot.index;
              const isActive = effectiveSlotIdx === slot.index;
              const isNext = !shot && nextEmptyIndex === slot.index;

              return (
                <div
                  key={slot.index}
                  draggable={Boolean(shot && onSwapSlots && !isCapturing)}
                  onDragStart={(e) => {
                    if (!shot || !onSwapSlots || isCapturing) return;
                    setDragSlotIdx(slot.index);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(slot.index));
                  }}
                  onDragOver={(e) => {
                    if (dragSlotIdx === null || !onSwapSlots) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlotIdx !== slot.index) {
                      setDragOverSlotIdx(slot.index);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverSlotIdx === slot.index) {
                      setDragOverSlotIdx(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = dragSlotIdx;
                    setDragSlotIdx(null);
                    setDragOverSlotIdx(null);
                    if (from !== null && from !== slot.index && onSwapSlots) {
                      onMarkReorderSeen?.();
                      onSwapSlots(from, slot.index);
                    }
                  }}
                  onDragEnd={() => {
                    setDragSlotIdx(null);
                    setDragOverSlotIdx(null);
                  }}
                  onClick={() => {
                    if (swapSourceIdx !== null) {
                      onTapSlotForSwap(slot.index);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-[2px] border transition-colors ${
                    isDragOver || isSwapOrigin || isTargeted || isActive
                      ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                      : swapSourceIdx !== null
                        ? 'cursor-pointer border-dashed border-[#181715]'
                        : isNext
                          ? 'border-[#181715]'
                          : ''
                  } ${
                    shot && onSwapSlots && !isCapturing
                      ? 'cursor-grab active:cursor-grabbing'
                      : ''
                  }`}
                  style={{
                    aspectRatio: `${layout.slotAspect}`,
                    borderColor:
                      isDragOver || isSwapOrigin || isTargeted || isActive
                        ? '#D9381E'
                        : finish.photoBorderHex,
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
                          draggable={false}
                          className="h-full w-full object-cover"
                          style={{
                            filter:
                              FILM_FILTERS[shot.filterId ?? filterId].cssFilter,
                          }}
                        />
                      </div>
                      {swapSourceIdx === null && (
                        <div
                          className={`absolute inset-0 flex items-center justify-center bg-[#161513]/72 p-1.5 text-xs font-medium text-[#F4F1EA] transition-opacity ${
                            isTwoColGrid
                              ? 'flex-col gap-1.5'
                              : 'flex-row flex-wrap gap-2'
                          } ${
                            isTargeted
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRetakeSlot(slot.index);
                            }}
                            disabled={isCapturing}
                            className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/40 bg-[#161513]/90 px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                              isTwoColGrid ? 'min-w-[76px]' : ''
                            }`}
                          >
                            <RotateCcw className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                            <span>{isTargeted ? 'Snap' : 'Retake'}</span>
                          </button>
                          {isTargeted ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCancelRetake();
                              }}
                              disabled={isCapturing}
                              className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/30 bg-[#161513]/85 px-2.5 py-1 text-[11px] font-medium text-[#C4BEB4] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] hover:text-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                                isTwoColGrid ? 'min-w-[76px]' : ''
                              }`}
                            >
                              <span>Cancel</span>
                            </button>
                          ) : onSwapSlots && layout.slotCount > 1 ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onTapSlotForSwap(slot.index);
                              }}
                              disabled={isCapturing}
                              className={`inline-flex items-center justify-center gap-1 rounded-full border border-[#F4F1EA]/40 bg-[#161513]/90 px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] transition-[transform,colors] duration-150 hover:border-[#F4F1EA] active:scale-[0.97] cursor-pointer disabled:pointer-events-none ${
                                isTwoColGrid ? 'min-w-[76px]' : ''
                              }`}
                            >
                              <ArrowLeftRight className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                              <span>Move</span>
                            </button>
                          ) : null}
                        </div>
                      )}
                      {isSwapOrigin && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#D9381E]/80 px-2 text-center text-[11px] leading-tight font-medium text-[#FAF9F6]">
                          Pick target slot
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1">
                      <span
                        className="font-editorial text-2xl opacity-35 tabular-nums"
                        style={{ color: finish.inkHex }}
                      >
                        0{slot.index + 1}
                      </span>
                      {isDuoConnected && (
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] opacity-70"
                          style={{
                            color: finish.inkHex,
                            backgroundColor: finish.isDark
                              ? 'rgba(244,241,234,0.12)'
                              : 'rgba(24,23,21,0.08)',
                          }}
                        >
                          {(() => {
                            const owner = resolveDuoSlotOwner(
                              layoutId,
                              effectiveDuoPlacement,
                              slot.index,
                              duoSwapSides,
                            );
                            if (owner === 'both') return 'Both';
                            const isMine =
                              (isDuoHost && owner === 'host') ||
                              (isDuoGuest && owner === 'guest');
                            return isMine ? 'You' : 'Friend';
                          })()}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            className="mt-3 border-t pt-2.5 text-center"
            style={{
              borderColor: finish.isDark
                ? 'rgba(244,241,234,0.16)'
                : 'rgba(24,23,21,0.14)',
            }}
          >
            <p className="font-editorial text-lg italic leading-none">
              Koma Booth
            </p>
          </div>
        </div>

        {filledCount >= 2 && onSwapSlots && swapSourceIdx === null && (
          <p className="mt-3 text-center text-[11px] text-[#57534C]">
            Drag any frame to reorder
          </p>
        )}
      </div>

      <div
        className="relative z-10 flex items-center gap-2 border-t border-[#181715]/10 p-4 transition-[background-color] duration-350"
        style={{ backgroundColor: lightTokens.sidebarFooterBg }}
      >
        {!isDuoGuest && (
          <HoverTip
            text={
              targetedRetakeIdx !== null
                ? `Upload a photo to replace slot 0${targetedRetakeIdx + 1}`
                : filledCount > 0 && !isComplete
                  ? 'Upload more photos from your device'
                  : 'Upload existing photos from your device'
            }
            className="flex-shrink-0"
          >
            <button
              type="button"
              onClick={onTriggerUpload}
              disabled={isCapturing || isUploading}
              aria-label={
                targetedRetakeIdx !== null
                  ? `Upload photo for slot ${targetedRetakeIdx + 1}`
                  : 'Upload photos from device'
              }
              className="tactile-btn inline-flex h-11 flex-shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#181715]/14 bg-[#181715]/[0.055] px-4 text-xs font-medium text-[#181715] hover:border-[#181715]/45 hover:bg-[#181715]/[0.09] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>
                {isUploading
                  ? 'Loading…'
                  : targetedRetakeIdx !== null
                    ? `Upload 0${targetedRetakeIdx + 1}`
                    : 'Upload'}
              </span>
            </button>
          </HoverTip>
        )}
        <button
          type="button"
          onClick={onProceedToPrint}
          disabled={!isComplete || isCapturing}
          className="group tactile-btn flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-4 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Printer className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
          <span>Continue to print</span>
        </button>
      </div>
    </aside>
  );
});
