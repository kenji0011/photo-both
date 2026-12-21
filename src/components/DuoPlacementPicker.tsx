import { ArrowLeftRight } from 'lucide-react';
import {
  getDuoPlacementOptions,
  getDuoSlotOwners,
  type DuoSlotOwner,
} from '../lib/duoPlacement';
import { LAYOUTS } from '../lib/layouts';
import type { DuoPlacementId, LayoutId } from '../types/booth';
import { HoverTip } from './HoverTip';

const OWNER_FILL: Record<DuoSlotOwner, string> = {
  host: '#F4F1EA',
  guest: '#D9381E',
  both: 'linear-gradient(90deg, #F4F1EA 0 50%, #D9381E 50% 100%)',
};

interface PlacementGlyphProps {
  layoutId: LayoutId;
  owners: DuoSlotOwner[];
  size?: 'sm' | 'md';
}

/** Tiny vector-free miniature of the photocard showing who appears in each slot. */
export function PlacementGlyph({ layoutId, owners, size = 'sm' }: PlacementGlyphProps) {
  const layout = LAYOUTS[layoutId];
  const isGrid = layoutId === 'grid-2x2' || layoutId === 'grid-2x3';
  const cell = size === 'sm' ? 5 : 8;
  const cellH = Math.round(cell / layout.slotAspect);

  return (
    <span
      aria-hidden="true"
      className={`inline-grid flex-shrink-0 gap-[1.5px] rounded-[2px] border border-[#F4F1EA]/35 bg-[#161513] p-[2px] ${
        isGrid ? 'grid-cols-2' : 'grid-cols-1'
      }`}
    >
      {owners.map((owner, i) => (
        <span
          key={i}
          className="block rounded-[1px]"
          style={{
            width: `${cell}px`,
            height: `${Math.max(3, cellH)}px`,
            background: OWNER_FILL[owner],
          }}
        />
      ))}
    </span>
  );
}

interface DuoPlacementPickerProps {
  layoutId: LayoutId;
  placement: DuoPlacementId;
  swap: boolean;
  editable: boolean;
  disabled?: boolean;
  isDark?: boolean;
  muted: boolean;
  onChange?: (placement: DuoPlacementId) => void;
  onToggleSwap?: () => void;
}

/**
 * Compact lighting-adaptive picker that lets the Duo Booth host choose who appears in
 * each slot of the current card format (Alternate, Halves, Columns, Rows, Checker...).
 */
export function DuoPlacementPicker({
  layoutId,
  placement,
  swap,
  editable,
  disabled = false,
  isDark = false,
  onChange,
  onToggleSwap,
}: DuoPlacementPickerProps) {
  const options = getDuoPlacementOptions(layoutId);

  if (!editable) {
    const active = options.find((o) => o.id === placement) ?? options[0];
    return (
      <span
        className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[11px] font-medium ${
          isDark
            ? 'border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
            : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715]'
        }`}
      >
        <PlacementGlyph
          layoutId={layoutId}
          owners={getDuoSlotOwners(layoutId, placement, swap)}
        />
        <span>{active.label}</span>
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`inline-flex items-center gap-0.5 rounded-full border p-0.5 ${
          isDark
            ? 'border-[#F4F1EA]/18 bg-[#201E1B] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
            : 'border-[#181715]/14 bg-[#FAF9F6]'
        }`}
      >
        {options.map((opt) => {
          const active = opt.id === placement;
          return (
            <HoverTip key={opt.id} text={opt.description}>
              <button
                type="button"
                onClick={() => {
                  if (active) return;
                  onChange?.(opt.id);
                }}
                disabled={disabled}
                aria-pressed={active}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                  active
                    ? isDark
                      ? 'bg-[#F4F1EA] text-[#181715]'
                      : 'bg-[#181715] text-[#F4F1EA]'
                    : isDark
                      ? 'text-[#F4F1EA]/80 hover:text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                }`}
              >
                <PlacementGlyph
                  layoutId={layoutId}
                  owners={getDuoSlotOwners(layoutId, opt.id, swap)}
                />
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            </HoverTip>
          );
        })}
      </div>

      <HoverTip text="Swap who goes first (or who takes the single portrait)">
        <button
          type="button"
          onClick={() => {
            onToggleSwap?.();
          }}
          disabled={disabled}
          aria-label="Swap who goes first"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
            swap
              ? isDark
                ? 'border-[#D9381E]/70 bg-[#D9381E]/20 text-[#F4F1EA]'
                : 'border-[#D9381E]/55 bg-[#D9381E]/12 text-[#B52D18]'
              : isDark
                ? 'border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-[#F4F1EA]/55'
                : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]/45'
          }`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </HoverTip>
    </div>
  );
}
