import {
  BadgeCheck,
  Bookmark,
  CircleDot,
  Grip,
  Hash,
  Heart,
  PenLine,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { memo, useMemo, useRef, useState } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { FILM_FILTERS } from '../../lib/filters';
import { LAYOUTS } from '../../lib/layouts';
import { playToggleClick } from '../../lib/sound';
import type {
  CapturedShot,
  CustomizationOptions,
  FilterId,
  LayoutId,
  StampId,
} from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { SlidingPill } from '../SlidingIndicator';

const CAPTION_PRESETS = ['2026', 'BEST NIGHT', 'WITH YOU', 'MEMORIES'];

const STAMP_ITEMS: { id: StampId; label: string; tip: string }[] = [
  { id: 'tape', label: 'Tape', tip: 'Translucent matte masking tape pinned along the top edge' },
  { id: 'star', label: 'Star', tip: 'Minimalist four-point ink star on the footer margin' },
  { id: 'heart', label: 'Heart', tip: 'Fine editorial heart outline tucked near the footer' },
  { id: 'sparkle', label: 'Sparkle', tip: 'Delicate twin geometric sparkles in the top corner' },
  { id: 'approved', label: 'Approved', tip: 'Tilted vermilion rubber-ink studio approval stamp' },
];

type DateMode = 'off' | 'quartz' | 'mono';

function StampIcon({ id }: { id: StampId }) {
  if (id === 'tape') return <Bookmark className="h-3.5 w-3.5" />;
  if (id === 'star') return <Star className="h-3.5 w-3.5" />;
  if (id === 'heart') return <Heart className="h-3.5 w-3.5" />;
  if (id === 'sparkle') return <Sparkles className="h-3.5 w-3.5" />;
  return <BadgeCheck className="h-3.5 w-3.5" />;
}

function DateModePillSwitch({
  value,
  muted,
  onChange,
}: {
  value: DateMode;
  muted: boolean;
  onChange: (next: DateMode) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, value);

  const activePillColor =
    value === 'quartz'
      ? 'bg-[#D9381E]'
      : value === 'mono'
        ? 'bg-[#181715]'
        : 'bg-[#57534C]';

  return (
    <div
      ref={trackRef}
      className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#D6D0C4] bg-[#F4F1EA] p-0.5"
    >
      <SlidingPill rect={pillRect} className={activePillColor} />
      <HoverTip text="Hide date stamp from your photocard">
        <button
          type="button"
          data-pill-key="off"
          onClick={() => {
            playToggleClick(muted);
            onChange('off');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'off'
              ? 'text-[#FAF9F6]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Off
        </button>
      </HoverTip>
      <HoverTip text="Classic 90s quartz orange-red date burned onto the last photo">
        <button
          type="button"
          data-pill-key="quartz"
          onClick={() => {
            playToggleClick(muted);
            onChange('quartz');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'quartz'
              ? 'text-[#FAF9F6]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Orange
        </button>
      </HoverTip>
      <HoverTip text="Clean muted monospace date printed in the card footer">
        <button
          type="button"
          data-pill-key="mono"
          onClick={() => {
            playToggleClick(muted);
            onChange('mono');
          }}
          className={`relative z-10 min-h-[28px] rounded-full px-2.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
            value === 'mono'
              ? 'text-[#F4F1EA]'
              : 'text-[#57534C] hover:text-[#181715]'
          }`}
        >
          Mono
        </button>
      </HoverTip>
    </div>
  );
}

interface FinishingDeskProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  caption: string;
  showDateStamp: boolean;
  dateStyle: 'quartz' | 'mono';
  showFrameNumbers: boolean;
  filmGrain: boolean;
  lightDust: boolean;
  stamps: StampId[];
  filter: FilterId;
  applyFilterToAll: boolean;
  muted: boolean;
  onChangeOptions: (patch: Partial<CustomizationOptions>) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
}

export const FinishingDesk = memo(function FinishingDesk({
  layoutId,
  shots,
  caption,
  showDateStamp,
  dateStyle,
  showFrameNumbers,
  filmGrain,
  lightDust,
  stamps,
  filter,
  applyFilterToAll,
  muted,
  onChangeOptions,
  onSwapSlots,
}: FinishingDeskProps) {
  const layout = LAYOUTS[layoutId];
  const [swapOriginIdx, setSwapOriginIdx] = useState<number | null>(null);
  const [dragOriginIdx, setDragOriginIdx] = useState<number | null>(null);
  const [dragTargetIdx, setDragTargetIdx] = useState<number | null>(null);

  const dateStrings = useMemo(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const yy = String(yyyy).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return {
      quartz: `Quartz '${yy} ${mm} ${dd}`,
      mono: `Mono ${yyyy}.${mm}.${dd}`,
    };
  }, []);

  const dateMode: DateMode = !showDateStamp ? 'off' : dateStyle;

  const toggleStamp = (stampId: StampId) => {
    playToggleClick(muted);
    const exists = stamps.includes(stampId);
    const next = exists
      ? stamps.filter((s) => s !== stampId)
      : [...stamps, stampId];
    onChangeOptions({ stamps: next });
  };

  return (
    <div className="space-y-3">
      {/* Caption Pill Input with Explicit Label + Quick One-Tap Memory Chips */}
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between px-1">
          <label
            htmlFor="koma-caption-input"
            className="text-xs font-medium text-[#181715]"
          >
            Footer note
          </label>
          <span className="font-mono text-[10px] text-[#57534C]/80 tabular-nums">
            {caption.length}/28
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 transition-colors focus-within:border-[#181715]">
          <PenLine className="h-3.5 w-3.5 flex-shrink-0 text-[#57534C]" />
          <input
            id="koma-caption-input"
            type="text"
            maxLength={28}
            value={caption}
            onChange={(e) => onChangeOptions({ caption: e.target.value })}
            placeholder="e.g. NAGCARLAN · 2026"
            className="min-w-0 flex-1 bg-transparent text-xs text-[#181715] placeholder:text-[#57534C]/60 focus:outline-none sm:text-sm"
          />
          {caption.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                onChangeOptions({ caption: '' });
              }}
              aria-label="Clear footer note"
              className="relative inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#57534C] transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-[#181715] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CAPTION_PRESETS.map((preset) => {
            const isCurrent = caption.trim().toUpperCase() === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onChangeOptions({ caption: isCurrent ? '' : preset });
                }}
                className={`flex-shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#D6D0C4] bg-[#EAE5DA]/60 text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Analog Date Row (Unified 3-way sliding pill) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#181715]/10 pt-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#181715]">Date stamp</div>
          <div className="truncate font-mono text-[10px] text-[#57534C] tabular-nums">
            {dateMode === 'quartz'
              ? dateStrings.quartz
              : dateMode === 'mono'
                ? dateStrings.mono
                : 'Off'}
          </div>
        </div>
        <DateModePillSwitch
          value={dateMode}
          muted={muted}
          onChange={(next) => {
            if (next === 'off') {
              onChangeOptions({ showDateStamp: false });
            } else {
              onChangeOptions({ showDateStamp: true, dateStyle: next });
            }
          }}
        />
      </div>

      {/* Film & Frame Details Row */}
      <div className="grid grid-cols-3 gap-1.5 border-t border-[#181715]/10 pt-3">
        <HoverTip
          text="Print film-roll frame codes (01A–04A) below each shot"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ showFrameNumbers: !showFrameNumbers });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              showFrameNumbers
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <Hash className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Frame #</span>
          </button>
        </HoverTip>

        <HoverTip
          text="Adds fine 35mm analog grain across every photo frame"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ filmGrain: !filmGrain });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              filmGrain
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <Grip className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Grain</span>
          </button>
        </HoverTip>

        <HoverTip
          text="Adds subtle scanned negative specks and hairline dust"
          className="flex w-full"
        >
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onChangeOptions({ lightDust: !lightDust });
            }}
            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              lightDust
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
            }`}
          >
            <CircleDot className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
            <span>Dust</span>
          </button>
        </HoverTip>
      </div>

      {/* Reorder / Swap Individual Photos on Photocard */}
      {onSwapSlots && layout.slotCount > 1 && (
        <div className="border-t border-[#181715]/10 pt-3.5">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#181715]">
              Reorder photos
            </span>
            <span className="text-[11px] text-[#57534C]">
              {swapOriginIdx !== null
                ? `Tap another frame to swap with 0${swapOriginIdx + 1}`
                : 'Drag or tap two frames'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 koma-no-scrollbar">
            {layout.slots.map((slot) => {
              const shot = shots[slot.index] ?? null;
              const isSelected = swapOriginIdx === slot.index;
              const isDropTarget =
                dragTargetIdx === slot.index && dragOriginIdx !== slot.index;
              return (
                <button
                  key={slot.index}
                  type="button"
                  draggable={Boolean(shot)}
                  onDragStart={(e) => {
                    if (!shot) return;
                    setDragOriginIdx(slot.index);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(slot.index));
                  }}
                  onDragOver={(e) => {
                    if (dragOriginIdx === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragTargetIdx !== slot.index) setDragTargetIdx(slot.index);
                  }}
                  onDragLeave={() => {
                    if (dragTargetIdx === slot.index) setDragTargetIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = dragOriginIdx;
                    setDragOriginIdx(null);
                    setDragTargetIdx(null);
                    if (from !== null && from !== slot.index) {
                      playToggleClick(muted);
                      onSwapSlots(from, slot.index);
                    }
                  }}
                  onDragEnd={() => {
                    setDragOriginIdx(null);
                    setDragTargetIdx(null);
                  }}
                  onClick={() => {
                    if (swapOriginIdx === null) {
                      if (!shot) return;
                      playToggleClick(muted);
                      setSwapOriginIdx(slot.index);
                    } else if (swapOriginIdx === slot.index) {
                      playToggleClick(muted);
                      setSwapOriginIdx(null);
                    } else {
                      playToggleClick(muted);
                      onSwapSlots(swapOriginIdx, slot.index);
                      setSwapOriginIdx(null);
                    }
                  }}
                  aria-label={`Photo slot ${slot.index + 1}`}
                  className={`relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border transition-all cursor-grab active:cursor-grabbing ${
                    isSelected || isDropTarget
                      ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                      : swapOriginIdx !== null
                        ? 'border-dashed border-[#181715]'
                        : 'border-[#D6D0C4] hover:border-[#181715]'
                  }`}
                >
                  {shot ? (
                    <img
                      src={shot.stillUrl}
                      alt={`Frame ${slot.index + 1}`}
                      draggable={false}
                      className="h-full w-full object-cover"
                      style={{
                        filter:
                          FILM_FILTERS[
                            applyFilterToAll
                              ? filter
                              : (shot.filterId ?? filter)
                          ].cssFilter,
                      }}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-[#EAE5DA] font-mono text-[10px] text-[#57534C]">
                      0{slot.index + 1}
                    </span>
                  )}
                  <span className="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-[#161513]/80 px-1 py-[1px] font-mono text-[9px] text-[#F4F1EA]">
                    0{slot.index + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Margin Ink Stamps Row */}
      <div className="border-t border-[#181715]/10 pt-3.5">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-xs font-medium text-[#181715]">
            Ink stamps
          </span>
          {stamps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playToggleClick(muted);
                onChangeOptions({ stamps: [] });
              }}
              className="text-[11px] font-medium text-[#57534C] hover:text-[#181715] cursor-pointer"
            >
              Clear ({stamps.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STAMP_ITEMS.map((item) => {
            const selected = stamps.includes(item.id);
            return (
              <HoverTip key={item.id} text={item.tip}>
                <button
                  type="button"
                  onClick={() => toggleStamp(item.id)}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    selected
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/12 bg-[#EAE5DA]/55 text-[#57534C] hover:border-[#181715]/50 hover:text-[#181715]'
                  }`}
                >
                  <StampIcon id={item.id} />
                  <span>{item.label}</span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>
    </div>
  );
});
