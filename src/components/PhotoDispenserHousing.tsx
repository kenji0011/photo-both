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

interface PhotoDispenserHousingProps {
  layoutId: LayoutId;
  isDispensing: boolean;
  cardWidthPx: number;
  maxWidthPx: number;
}

/**
 * Pure minimalist, text-free analog hardware dispenser silhouettes tailored
 * to each print layout's width and physical ejection mechanism.
 */
export function PhotoDispenserHousing({
  layoutId,
  isDispensing,
  cardWidthPx,
  maxWidthPx,
}: PhotoDispenserHousingProps) {
  const spec = DISPENSER_SPECS[layoutId];
  const safeMax = Math.max(200, Math.floor(maxWidthPx));
  const widthPx = Math.min(
    safeMax,
    Math.max(spec.minWidthPx, Math.round(cardWidthPx + spec.extraPaddingPx)),
  );
  const slotWidthPx = Math.min(
    widthPx - 20,
    Math.max(116, Math.round(cardWidthPx + 16)),
  );

  // 1. POLAROID — Matte instant-camera film door with classic 3-stripe accent & bottom exit mouth
  if (layoutId === 'polaroid') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-t-[9px] rounded-b-[5px] border border-[#181715] bg-[#161513] px-3 pt-2.5 pb-1 shadow-[0_8px_16px_-4px_rgba(22,21,19,0.34)]">
          <div className="flex flex-col items-center">
            <div className="mb-1.5 flex items-center gap-[3px]">
              <span className="h-[3px] w-4 rounded-full bg-[#C93A22]" />
              <span className="h-[3px] w-4 rounded-full bg-[#D9A441]" />
              <span className="h-[3px] w-4 rounded-full bg-[#2F5E44]" />
            </div>
            <div
              className="mb-1 h-[2px] rounded-full bg-[#F4F1EA]/12"
              style={{ width: `${slotWidthPx}px` }}
            />
            {/* Deep recessed bottom exit slot */}
            <div
              className={`h-2.5 rounded-t-[2px] rounded-b-[3px] border-x border-t bg-[#040403] shadow-[inset_0_3px_5px_rgba(0,0,0,0.98)] transition-colors duration-300 ${
                isDispensing ? 'border-[#E5C478]/45' : 'border-[#F4F1EA]/16'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-3.5 -translate-x-1/2 bg-gradient-to-b from-[#0C0B0A]/38 via-[#161513]/14 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 2. 2×2 SQUARE GRID — Two-tone warm-stone & charcoal tabletop dye-sub printer lip
  if (layoutId === 'grid-2x2') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="overflow-hidden rounded-t-[9px] rounded-b-[5px] border border-[#181715] bg-[#161513] shadow-[0_8px_16px_-4px_rgba(22,21,19,0.28)]">
          {/* Clean brushed warm-stone top bezel cap */}
          <div className="flex h-2.5 items-center justify-center gap-6 border-b border-[#181715] bg-[#EAE5DA]">
            <span className="h-[2px] w-5 rounded-full bg-[#181715]/25" />
            <span className="h-[2px] w-5 rounded-full bg-[#181715]/25" />
          </div>

          {/* Charcoal recessed dye-sub exit mouth flush to bottom */}
          <div className="flex flex-col items-center px-3 pt-1.5 pb-1">
            <div
              className={`h-2.5 rounded-t-[3px] rounded-b-[2px] border-x border-t bg-[#050504] shadow-[inset_0_3px_5px_rgba(0,0,0,0.96)] transition-colors duration-300 ${
                isDispensing ? 'border-[#E5C478]/45' : 'border-[#F4F1EA]/14'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-3.5 -translate-x-1/2 bg-gradient-to-b from-[#0C0B0A]/34 via-[#161513]/12 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 3. 6-CUT (2×3) — Wide pro-lab dark olive-slate sheet feeder with calibration ticks & triple rollers
  if (layoutId === 'grid-2x3') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-t-[6px] rounded-b-[4px] border border-[#181715] bg-[#191D1A] px-3 pt-2 pb-1 shadow-[0_8px_16px_-4px_rgba(22,21,19,0.32)]">
          <div
            className="mx-auto flex items-end justify-between px-1"
            style={{ width: `${slotWidthPx}px` }}
          >
            {Array.from({ length: 13 }).map((_, i) => (
              <span
                key={i}
                className={`w-[1px] bg-[#E5DEC7]/35 ${
                  i % 4 === 0 ? 'h-2' : 'h-1'
                }`}
              />
            ))}
          </div>

          <div
            className={`mx-auto mt-1.5 flex h-2.5 items-center justify-between rounded-t-[2px] rounded-b-[2px] border-x border-t bg-[#060806] px-3 shadow-[inset_0_3px_5px_rgba(0,0,0,0.96)] transition-colors duration-300 ${
              isDispensing ? 'border-[#E5C478]/45' : 'border-[#E5DEC7]/16'
            }`}
            style={{ width: `${slotWidthPx}px` }}
          >
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/18" />
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/18" />
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/18" />
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-3.5 -translate-x-1/2 bg-gradient-to-b from-[#0A0D0B]/36 via-[#191D1A]/14 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 4. 3-CUT TALL — Compact vintage arcade chute with machined vertical louver grooves
  if (layoutId === 'strip-3') {
    return (
      <div
        aria-hidden="true"
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-t-[7px] rounded-b-[4px] border border-[#181715] bg-[#1E1A17] px-2.5 pt-2 pb-1 shadow-[0_8px_16px_-4px_rgba(22,21,19,0.32)]">
          <div className="flex items-end justify-between gap-2">
            <div className="mb-0.5 flex gap-[3px]">
              <span className="h-3 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-3 w-[2px] rounded-full bg-[#F4F1EA]/20" />
            </div>
            <div
              className={`h-2.5 flex-1 rounded-t-[3px] rounded-b-[2px] border-x border-t bg-[#060504] shadow-[inset_0_3px_5px_rgba(0,0,0,0.96)] transition-colors duration-300 ${
                isDispensing ? 'border-[#E5C478]/55' : 'border-[#E5C478]/20'
              }`}
              style={{ maxWidth: `${slotWidthPx}px` }}
            />
            <div className="mb-0.5 flex gap-[3px]">
              <span className="h-3 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-3 w-[2px] rounded-full bg-[#F4F1EA]/20" />
            </div>
          </div>
        </div>
        <div
          className="pointer-events-none absolute top-full left-1/2 h-3.5 -translate-x-1/2 bg-gradient-to-b from-[#0E0C0A]/36 via-[#1E1A17]/14 to-transparent"
          style={{ width: `${slotWidthPx}px` }}
        />
      </div>
    );
  }

  // 5. 4-CUT CLASSIC — Narrow thermal kiosk chute with center brass index bar & metallic guide rails
  return (
    <div
      aria-hidden="true"
      className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
      style={{ width: `${widthPx}px` }}
    >
      <div className="rounded-t-[7px] rounded-b-[4px] border border-[#181715] bg-[#161513] px-3 pt-2 pb-1 shadow-[0_8px_16px_-4px_rgba(22,21,19,0.32)]">
        <div className="flex flex-col items-center">
          <span
            className={`mb-1.5 h-[2px] w-5 rounded-full transition-colors duration-300 ${
              isDispensing ? 'bg-[#E5C478]' : 'bg-[#E5C478]/55'
            }`}
          />
          <div className="flex w-full items-center justify-center gap-1.5">
            <span className="h-2 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
            <div
              className={`h-2.5 rounded-t-[3px] rounded-b-[2px] border-x border-t bg-[#050504] shadow-[inset_0_3px_5px_rgba(0,0,0,0.96)] transition-colors duration-300 ${
                isDispensing ? 'border-[#E5C478]/45' : 'border-[#F4F1EA]/14'
              }`}
              style={{ width: `${slotWidthPx}px` }}
            />
            <span className="h-2 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
          </div>
        </div>
      </div>
      <div
        className="pointer-events-none absolute top-full left-1/2 h-3.5 -translate-x-1/2 bg-gradient-to-b from-[#0C0B0A]/36 via-[#161513]/14 to-transparent"
        style={{ width: `${slotWidthPx}px` }}
      />
    </div>
  );
}
