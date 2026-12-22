import type { LayoutId } from '../types/booth';

export interface DispenserSpec {
  animClass: string;
  durationMs: number;
  minWidthPx: number;
  extraPaddingPx: number;
}

export const DISPENSER_SPECS: Record<LayoutId, DispenserSpec> = {
  'strip-4': {
    animClass: 'animate-dispense-strip-4',
    durationMs: 2240,
    minWidthPx: 196,
    extraPaddingPx: 50,
  },
  'strip-3': {
    animClass: 'animate-dispense-strip-3',
    durationMs: 1720,
    minWidthPx: 196,
    extraPaddingPx: 50,
  },
  'grid-2x3': {
    animClass: 'animate-dispense-sheet-6',
    durationMs: 1980,
    minWidthPx: 244,
    extraPaddingPx: 46,
  },
  'grid-2x2': {
    animClass: 'animate-dispense-grid-2x2',
    durationMs: 1760,
    minWidthPx: 252,
    extraPaddingPx: 44,
  },
  polaroid: {
    animClass: 'animate-dispense-polaroid',
    durationMs: 1240,
    minWidthPx: 244,
    extraPaddingPx: 44,
  },
};

export interface PhotoDispenserPartProps {
  layoutId: LayoutId;
  isDispensing: boolean;
  cardWidthPx: number;
  maxWidthPx: number;
}

function computeDispenserMetrics(
  layoutId: LayoutId,
  cardWidthPx: number,
  maxWidthPx: number,
) {
  const spec = DISPENSER_SPECS[layoutId];
  const safeMax = Math.max(200, Math.floor(maxWidthPx));
  const widthPx = Math.min(
    safeMax,
    Math.max(spec.minWidthPx, Math.round(cardWidthPx + spec.extraPaddingPx)),
  );
  const slotWidthPx = Math.min(
    widthPx - 20,
    Math.max(116, Math.round(cardWidthPx + 14)),
  );
  return { widthPx, slotWidthPx };
}

/**
 * LAYER 3 (z-20, IN FRONT of the emerging photocard):
 * The upper printer hood & top slot lip. The photocard is clipped flush to the
 * bottom edge of this hood so it emerges directly out of the slot opening beneath it.
 */
export function PhotoDispenserUpper({
  layoutId,
  isDispensing,
  cardWidthPx,
  maxWidthPx,
}: PhotoDispenserPartProps) {
  const { widthPx, slotWidthPx } = computeDispenserMetrics(
    layoutId,
    cardWidthPx,
    maxWidthPx,
  );

  // 1. POLAROID — Matte instant-camera upper hood with 3-stripe accent
  if (layoutId === 'polaroid') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="flex h-[28px] flex-col justify-end rounded-t-[9px] border-x border-t border-[#181715] bg-[#161513] px-3 pb-1.5">
          <div className="flex flex-col items-center">
            <div className="mb-1.5 flex items-center gap-[3px]">
              <span className="h-[3px] w-4 rounded-full bg-[#C93A22]" />
              <span className="h-[3px] w-4 rounded-full bg-[#D9A441]" />
              <span className="h-[3px] w-4 rounded-full bg-[#2F5E44]" />
            </div>
            <div
              className={`h-[2px] rounded-full transition-colors duration-300 ${
                isDispensing ? 'bg-[#E5C478]/55' : 'bg-[#F4F1EA]/16'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        {/* Subtle upper-lip shadow cast directly onto the emerging photocard */}
        <div
          className="pointer-events-none absolute top-full left-1/2 h-2.5 -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 2. 2×2 SQUARE GRID — Two-tone warm-stone & charcoal tabletop dye-sub upper cap
  if (layoutId === 'grid-2x2') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="flex h-[28px] flex-col justify-between overflow-hidden rounded-t-[9px] border-x border-t border-[#181715] bg-[#161513]">
          <div className="flex h-2.5 items-center justify-center gap-6 border-b border-[#181715] bg-[#EAE5DA]">
            <span className="h-[2px] w-5 rounded-full bg-[#181715]/25" />
            <span className="h-[2px] w-5 rounded-full bg-[#181715]/25" />
          </div>
          <div className="flex justify-center px-3 pt-1.5 pb-1">
            <div
              className={`h-[1.5px] rounded-full transition-colors duration-300 ${
                isDispensing ? 'bg-[#E5C478]/50' : 'bg-[#F4F1EA]/14'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-2.5 -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 3. 6-CUT (2×3) — Wide pro-lab dark olive-slate feeder upper bezel with calibration ticks
  if (layoutId === 'grid-2x3') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="flex h-[28px] flex-col justify-end rounded-t-[6px] border-x border-t border-[#181715] bg-[#191D1A] px-3 pb-1.5">
          <div
            className="mx-auto flex items-end justify-between px-1"
            style={{ width: `${slotWidthPx}px` }}
          >
            {Array.from({ length: 13 }).map((_, i) => (
              <span
                key={i}
                className={`w-[1px] transition-colors duration-300 ${
                  isDispensing ? 'bg-[#E5C478]/55' : 'bg-[#E5DEC7]/35'
                } ${i % 4 === 0 ? 'h-2' : 'h-1'}`}
              />
            ))}
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-2.5 -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 4. 3-CUT TALL — Compact vintage arcade chute upper hood
  if (layoutId === 'strip-3') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="flex h-[28px] flex-col justify-center rounded-t-[7px] border-x border-t border-[#181715] bg-[#1E1A17] px-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-[3px]">
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/22" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/22" />
            </div>
            <div
              className={`h-[2px] flex-1 rounded-full transition-colors duration-300 ${
                isDispensing ? 'bg-[#E5C478]/60' : 'bg-[#E5C478]/25'
              }`}
              style={{ maxWidth: `${slotWidthPx}px` }}
            />
            <div className="flex gap-[3px]">
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/22" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/22" />
            </div>
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-2.5 -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 5. 4-CUT CLASSIC — Narrow thermal kiosk upper hood with brass index bar
  return (
    <div
      aria-hidden="true"
      className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
      style={{ width: `${widthPx}px` }}
    >
      <div className="flex h-[28px] flex-col justify-end rounded-t-[7px] border-x border-t border-[#181715] bg-[#161513] px-3 pb-1.5">
        <div className="flex flex-col items-center">
          <span
            className={`mb-1 h-[2px] w-5 rounded-full transition-colors duration-300 ${
              isDispensing ? 'bg-[#E5C478]' : 'bg-[#E5C478]/55'
            }`}
          />
          <div className="flex w-full items-center justify-center gap-1.5">
            <span className="h-1.5 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
            <div
              className={`h-[1.5px] rounded-full transition-colors duration-300 ${
                isDispensing ? 'bg-[#E5C478]/45' : 'bg-[#F4F1EA]/14'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
            <span className="h-1.5 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
          </div>
        </div>
      </div>
      <div
        className="pointer-events-none absolute top-full left-1/2 h-2.5 -translate-x-1/2 bg-gradient-to-b from-black/55 to-transparent"
        style={{ width: `${slotWidthPx}px` }}
      />
    </div>
  );
}

/**
 * LAYER 1 (z-0, BEHIND the emerging photocard):
 * The dark recessed exit hole & lower printer chin. Because the photocard sits at z-10
 * between PhotoDispenserUpper (z-20) and PhotoDispenserLower (z-0), the card visibly
 * slides OUT OF the black slot opening and OVER the lower bezel lip.
 */
export function PhotoDispenserLower({
  layoutId,
  isDispensing,
  cardWidthPx,
  maxWidthPx,
}: PhotoDispenserPartProps) {
  const { widthPx, slotWidthPx } = computeDispenserMetrics(
    layoutId,
    cardWidthPx,
    maxWidthPx,
  );

  const housingBg =
    layoutId === 'grid-2x3'
      ? 'bg-[#191D1A]'
      : layoutId === 'strip-3'
        ? 'bg-[#1E1A17]'
        : 'bg-[#161513]';

  const bottomRadius =
    layoutId === 'grid-2x3'
      ? 'rounded-b-[6px]'
      : layoutId === 'polaroid' || layoutId === 'grid-2x2'
        ? 'rounded-b-[9px]'
        : 'rounded-b-[7px]';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 z-0 -translate-x-1/2 transition-[width] duration-300 ease-out"
      style={{ width: `${widthPx}px` }}
    >
      <div
        className={`${housingBg} ${bottomRadius} border-x border-b border-[#181715] px-2.5 pt-0 pb-2 shadow-[0_8px_18px_-4px_rgba(22,21,19,0.34)]`}
      >
        {/* Deep dark recessed exit hole that the photocard visibly slides out of */}
        <div
          className={`mx-auto flex h-2.5 items-center justify-between rounded-b-[3px] border-x border-b bg-[#040403] px-3 shadow-[inset_0_3px_6px_rgba(0,0,0,0.98)] transition-colors duration-300 ${
            isDispensing ? 'border-[#E5C478]/45' : 'border-[#F4F1EA]/12'
          }`}
          style={{ width: `${slotWidthPx}px` }}
        >
          {layoutId === 'grid-2x3' && (
            <>
              <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
              <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
              <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
            </>
          )}
        </div>
      </div>
      {/* Soft ambient shadow under the dispenser body */}
      <div className="mx-3 h-2.5 bg-gradient-to-b from-[#161513]/20 to-transparent" />
    </div>
  );
}
