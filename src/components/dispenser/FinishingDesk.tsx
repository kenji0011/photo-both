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
  if (id === 'tape') return <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />;
  if (id === 'star') return <Star className="h-3.5 w-3.5" strokeWidth={1.75} />;
  if (id === 'heart') return <Heart className="h-3.5 w-3.5" strokeWidth={1.75} />;
  if (id === 'sparkle') return <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />;
  return <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.75} />;
}

function DateModePillSwitch({
  value,
  onChange,
}: {
  value: DateMode;
  onChange: (next: DateMode) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, value);

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label="Date stamp style"
      className="relative grid grid-cols-3 rounded-full border border-[#181715]/12 bg-[#EAE5DA] p-0.5"
    >
      <SlidingPill rect={pillRect} className="bg-[#181715]" />
      {(
        [
          {
            id: 'off',
            label: 'Off',
            tip: 'Hide date stamp from your photocard',
          },
          {
            id: 'quartz',
            label: 'Orange',
            tip: 'Classic 90s quartz orange-red date burned onto the last photo',
          },
          {
            id: 'mono',
            label: 'Mono',
            tip: 'Clean muted monospace date printed in the card footer',
          },
        ] as const
      ).map((opt) => {
        const active = value === opt.id;
        return (
          <HoverTip key={opt.id} text={opt.tip} className="flex w-full">
            <button
              type="button"
              role="radio"
              aria-checked={active}
              data-pill-key={opt.id}
              onClick={() => onChange(opt.id)}
              className={`relative z-10 inline-flex h-8 w-full items-center justify-center rounded-full px-3 text-xs leading-none font-medium transition-colors duration-200 cursor-pointer ${
                active
                  ? 'text-[#F4F1EA]'
                  : 'text-[#57534C] hover:text-[#181715]'
              }`}
            >
              <span className="trim-cap">{opt.label}</span>
            </button>
          </HoverTip>
        );
      })}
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
      quartz: `'${yy} ${mm} ${dd}`,
      mono: `${yyyy}.${mm}.${dd}`,
    };
  }, []);

  const dateMode: DateMode = !showDateStamp ? 'off' : dateStyle;

  const toggleStamp = (stampId: StampId) => {
    const exists = stamps.includes(stampId);
    const next = exists
      ? stamps.filter((s) => s !== stampId)
      : [...stamps, stampId];
    onChangeOptions({ stamps: next });
  };

  const reorderGridCols =
    layout.slotCount === 3 || layout.slotCount >= 5
      ? 'grid-cols-3'
      : layout.slotCount === 4
        ? 'grid-cols-4'
        : 'grid-cols-2';

  const thumbAspectClass =
    layout.slotAspect === 1
      ? 'aspect-square'
      : layout.slotAspect < 1
        ? 'aspect-[4/5]'
        : 'aspect-[4/3]';

  return (
    <div className="space-y-4">
      {/* 1. Footer Note + Quick Preset Pills */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="koma-caption-input"
            className="text-xs font-medium text-[#181715]"
          >
            Footer note
          </label>
          <span className="font-mono text-[10.5px] text-[#57534C] tabular-nums">
            {caption.length}/28
          </span>
        </div>

        <div className="flex h-10 items-center gap-2 rounded-full border border-[#181715]/14 bg-[#FAF9F6] px-3.5 transition-colors focus-within:border-[#181715]">
          <PenLine
            className="h-3.5 w-3.5 flex-shrink-0 text-[#57534C]"
            strokeWidth={1.75}
          />
          <input
            id="koma-caption-input"
            type="text"
            maxLength={28}
            value={caption}
            onChange={(e) => onChangeOptions({ caption: e.target.value })}
            placeholder="e.g. SEOUL 2026"
            className="min-w-0 flex-1 bg-transparent text-xs text-[#181715] placeholder:text-[#57534C]/60 focus:outline-none sm:text-[13px]"
          />
          {caption.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeOptions({ caption: '' })}
              aria-label="Clear footer note"
              className="relative inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#57534C] transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-[#181715] cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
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
                onClick={() =>
                  onChangeOptions({ caption: isCurrent ? '' : preset })
                }
                className={`tactile-btn inline-flex h-7 flex-shrink-0 items-center justify-center rounded-full border px-2.5 font-mono text-[10px] tracking-[0.06em] cursor-pointer ${
                  isCurrent
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#181715]/12 bg-[#FAF9F6] text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
                }`}
              >
                <span>{preset}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Date Stamp & Analog Film Markings */}
      <section className="space-y-3 border-t border-[#181715]/10 pt-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#181715]">
              Date stamp
            </span>
            <span
              className={`font-mono text-[10.5px] tabular-nums ${
                dateMode === 'quartz' ? 'text-[#C8361D]' : 'text-[#57534C]'
              }`}
            >
              {dateMode === 'quartz'
                ? dateStrings.quartz
                : dateMode === 'mono'
                  ? dateStrings.mono
                  : 'Hidden'}
            </span>
          </div>
          <DateModePillSwitch
            value={dateMode}
            onChange={(next) => {
              if (next === 'off') {
                onChangeOptions({ showDateStamp: false });
              } else {
                onChangeOptions({ showDateStamp: true, dateStyle: next });
              }
            }}
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#181715]">
            Film details
          </span>
          <div className="grid grid-cols-3 gap-2">
            <HoverTip
              text="Print film-roll frame codes (01A–04A) below each shot"
              className="flex w-full"
            >
              <button
                type="button"
                aria-pressed={showFrameNumbers}
                onClick={() =>
                  onChangeOptions({ showFrameNumbers: !showFrameNumbers })
                }
                className={`tactile-btn inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-medium cursor-pointer ${
                  showFrameNumbers
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <Hash className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Frame #</span>
              </button>
            </HoverTip>

            <HoverTip
              text="Adds fine 35mm analog grain across every photo frame"
              className="flex w-full"
            >
              <button
                type="button"
                aria-pressed={filmGrain}
                onClick={() => onChangeOptions({ filmGrain: !filmGrain })}
                className={`tactile-btn inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-medium cursor-pointer ${
                  filmGrain
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <Grip className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Grain</span>
              </button>
            </HoverTip>

            <HoverTip
              text="Adds subtle scanned negative specks and hairline dust"
              className="flex w-full"
            >
              <button
                type="button"
                aria-pressed={lightDust}
                onClick={() => onChangeOptions({ lightDust: !lightDust })}
                className={`tactile-btn inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-medium cursor-pointer ${
                  lightDust
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <CircleDot className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Dust</span>
              </button>
            </HoverTip>
          </div>
        </div>
      </section>

      {/* 3. Margin Ink Stamps */}
      <section className="space-y-2 border-t border-[#181715]/10 pt-4">
        <div className="flex h-5 items-center justify-between gap-2">
          <span className="text-xs leading-none font-medium text-[#181715]">
            Ink stamps
          </span>
          {stamps.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeOptions({ stamps: [] })}
              className="text-[11px] leading-none font-medium text-[#57534C] hover:text-[#181715] tabular-nums cursor-pointer"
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
                  aria-pressed={selected}
                  onClick={() => toggleStamp(item.id)}
                  className={`tactile-btn inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium cursor-pointer ${
                    selected
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
                  }`}
                >
                  <StampIcon id={item.id} />
                  <span>{item.label}</span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </section>

      {/* 4. Full-Width Proportional Photo Reorder Grid */}
      {onSwapSlots && layout.slotCount > 1 && (
        <section className="space-y-2 border-t border-[#181715]/10 pt-4">
          <div className="flex h-5 items-center justify-between gap-2">
            <span className="text-xs leading-none font-medium text-[#181715]">
              Photo order
            </span>
            {swapOriginIdx !== null ? (
              <button
                type="button"
                onClick={() => setSwapOriginIdx(null)}
                className="text-[11px] leading-none font-medium text-[#B52D18] hover:underline cursor-pointer"
              >
                Tap target for 0{swapOriginIdx + 1} (Cancel)
              </button>
            ) : (
              <span className="text-[11px] leading-none text-[#57534C]">
                Drag or tap two frames
              </span>
            )}
          </div>

          <div className={`grid gap-2 ${reorderGridCols}`}>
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
                      setSwapOriginIdx(slot.index);
                    } else if (swapOriginIdx === slot.index) {
                      setSwapOriginIdx(null);
                    } else {
                      onSwapSlots(swapOriginIdx, slot.index);
                      setSwapOriginIdx(null);
                    }
                  }}
                  aria-label={`Photo slot ${slot.index + 1}`}
                  className={`group relative w-full overflow-hidden rounded-[10px] border bg-[#EAE5DA] transition-[border-color,transform] duration-150 cursor-grab active:scale-[0.97] active:cursor-grabbing ${thumbAspectClass} ${
                    isSelected || isDropTarget
                      ? 'border-[#D9381E] ring-2 ring-[#D9381E]'
                      : swapOriginIdx !== null
                        ? 'border-dashed border-[#181715]/60 hover:border-[#181715]'
                        : 'border-[#181715]/14 hover:border-[#181715]'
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
                    <span className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#57534C]">
                      0{slot.index + 1}
                    </span>
                  )}
                  <span className="pointer-events-none absolute right-1 bottom-1 rounded-[4px] bg-[#161513]/80 px-1.5 py-[1px] font-mono text-[9.5px] font-medium text-[#F4F1EA] tabular-nums">
                    0{slot.index + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
});
