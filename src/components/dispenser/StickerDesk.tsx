import { Minus, Plus, RotateCcw, RotateCw, Trash2, X } from 'lucide-react';
import { memo, useMemo } from 'react';
import {
  STICKERS,
  STICKER_CATEGORIES,
  getStickersByCategory,
} from '../../lib/stickers';
import { playToggleClick } from '../../lib/sound';
import type {
  PlacedSticker,
  StickerCategoryId,
  StickerId,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { StickerSvg } from '../StickerSvg';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface StickerDeskProps {
  variant: 'mobile' | 'desktop';
  stickerCategory: StickerCategoryId;
  onSelectCategory: (category: StickerCategoryId) => void;
  stickerCount: number;
  selectedSticker: PlacedSticker | null;
  liftedStickerId: StickerId | null;
  muted: boolean;
  onLibraryPointerDown: (e: React.PointerEvent, stickerId: StickerId) => void;
  onClearAll: () => void;
  onUpdateSticker: (id: string, patch: Partial<PlacedSticker>) => void;
  onRemoveSticker: (id: string) => void;
}

export const StickerDesk = memo(function StickerDesk({
  variant,
  stickerCategory,
  onSelectCategory,
  stickerCount,
  selectedSticker,
  liftedStickerId,
  muted,
  onLibraryPointerDown,
  onClearAll,
  onUpdateSticker,
  onRemoveSticker,
}: StickerDeskProps) {
  const visibleStickerIds = useMemo(
    () => getStickersByCategory(stickerCategory),
    [stickerCategory],
  );
  const canScrollGrid =
    visibleStickerIds.length > (variant === 'mobile' ? 14 : 21);

  return (
    <div className="space-y-2.5">
      {variant === 'desktop' ? (
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#181715]">Stickers</h2>
            {stickerCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onClearAll();
                }}
                className="inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-[#181715]/14 bg-[#EAE5DA] px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#D9381E]/50 hover:text-[#D9381E] active:scale-[0.97] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                <span className="tabular-nums">Clear ({stickerCount})</span>
              </button>
            ) : (
              <span className="font-mono text-[10px] text-[#57534C]/75 tabular-nums">
                {visibleStickerIds.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#57534C]">
            {selectedSticker
              ? 'Drag the corner handle to resize & rotate'
              : 'Hold & drag onto your photocard, or click to place'}
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-[#57534C]">
            {selectedSticker
              ? 'Pinch & twist with 2 fingers to resize or rotate'
              : 'Tap to place · Hold & drag onto your card'}
          </span>
          {stickerCount > 0 && (
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                onClearAll();
              }}
              className="inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-[#181715]/14 bg-[#EAE5DA] px-2.5 py-0.5 text-[11px] font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:border-[#D9381E]/50 hover:text-[#D9381E] active:scale-[0.97] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" strokeWidth={1.75} />
              <span className="tabular-nums">Clear ({stickerCount})</span>
            </button>
          )}
        </div>
      )}

      {/* Unified Concentric Sticker Tray: Integrated Category Header + 7-Column Grid */}
      <div className="overflow-hidden rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/45">
        {variant === 'desktop' ? (
          <div
            role="tablist"
            aria-label="Sticker categories"
            className="grid grid-cols-4 gap-1 border-b border-[#181715]/8 bg-[#F4F1EA]/65 p-1.5"
          >
            {STICKER_CATEGORIES.map((cat) => {
              const active = stickerCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    playToggleClick(muted);
                    onSelectCategory(cat.id);
                  }}
                  className={`min-h-[30px] truncate rounded-[10px] px-2 text-[11.5px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'text-[#57534C] hover:bg-[#181715]/[0.06] hover:text-[#181715]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Sticker categories"
            className="flex items-center gap-1 overflow-x-auto border-b border-[#181715]/8 bg-[#F4F1EA]/65 p-1.5 pr-6 koma-no-scrollbar"
            style={{
              maskImage:
                'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
            }}
          >
            {STICKER_CATEGORIES.map((cat) => {
              const active = stickerCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={(e) => {
                    playToggleClick(muted);
                    onSelectCategory(cat.id);
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    });
                  }}
                  className={`min-h-[28px] flex-shrink-0 rounded-[10px] px-2.5 text-[11.5px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'text-[#57534C] hover:bg-[#181715]/[0.06] hover:text-[#181715]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="p-2 pt-1.5">
          <div
            key={stickerCategory}
            className={`animate-soft-fade grid grid-cols-7 gap-1 overflow-y-auto pr-0.5 koma-scroll ${
              variant === 'mobile'
                ? selectedSticker
                  ? 'max-h-[88px]'
                  : 'max-h-[120px]'
                : 'max-h-[152px]'
            }`}
            style={{
              ...(variant === 'mobile' ? { touchAction: 'pan-y' } : undefined),
              ...(canScrollGrid
                ? {
                    maskImage:
                      'linear-gradient(180deg, black 0%, black 88%, transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(180deg, black 0%, black 88%, transparent 100%)',
                  }
                : undefined),
            }}
          >
            {visibleStickerIds.map((id) => {
              const preset = STICKERS[id];
              const isLifted = liftedStickerId === id;
              const tile = (
                <button
                  key={id}
                  type="button"
                  onPointerDown={(e) => onLibraryPointerDown(e, id)}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label={`Hold and drag or tap to add ${preset.label} sticker`}
                  className={`group flex h-11 w-full select-none items-center justify-center rounded-lg transition-[transform,background-color,opacity] duration-150 cursor-grab active:cursor-grabbing ${
                    isLifted
                      ? 'scale-95 bg-[#EAE5DA] opacity-35'
                      : 'hover:bg-[#F4F1EA] active:scale-[0.97] active:bg-[#EAE5DA]'
                  }`}
                  style={
                    variant === 'mobile'
                      ? { touchAction: 'pan-y', WebkitTouchCallout: 'none' }
                      : undefined
                  }
                >
                  <StickerSvg
                    stickerId={id}
                    className="pointer-events-none h-7 w-7 transition-transform duration-150 group-hover:scale-110"
                  />
                </button>
              );

              return variant === 'desktop' ? (
                <HoverTip
                  key={id}
                  text={`${preset.label} — ${preset.description}`}
                  className="flex w-full"
                >
                  {tile}
                </HoverTip>
              ) : (
                tile
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Sticker Quick-Edit Pill Bar (Resize / Rotate / Delete) */}
      {selectedSticker && (
        <div
          key={selectedSticker.id}
          className="animate-panel-swap flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#181715] bg-[#EAE5DA] px-3 py-1.5"
        >
          <span className="text-xs font-medium text-[#181715]">
            {STICKERS[selectedSticker.stickerId].label}
          </span>
          <div className="flex items-center gap-1">
            <HoverTip text="Shrink sticker">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onUpdateSticker(selectedSticker.id, {
                    scale: clamp(selectedSticker.scale - 0.2, 0.45, 2.4),
                  });
                }}
                aria-label="Shrink sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Enlarge sticker">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onUpdateSticker(selectedSticker.id, {
                    scale: clamp(selectedSticker.scale + 0.2, 0.45, 2.4),
                  });
                }}
                aria-label="Enlarge sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Rotate left">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onUpdateSticker(selectedSticker.id, {
                    rotation: selectedSticker.rotation - 15,
                  });
                }}
                aria-label="Rotate sticker left"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Rotate right">
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onUpdateSticker(selectedSticker.id, {
                    rotation: selectedSticker.rotation + 15,
                  });
                }}
                aria-label="Rotate sticker right"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
            <HoverTip text="Remove sticker">
              <button
                type="button"
                onClick={() => onRemoveSticker(selectedSticker.id)}
                aria-label="Remove sticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D9381E]/40 bg-[#F4F1EA] text-[#D9381E] hover:bg-[#D9381E] hover:text-[#FAF9F6] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </HoverTip>
          </div>
        </div>
      )}
    </div>
  );
});
