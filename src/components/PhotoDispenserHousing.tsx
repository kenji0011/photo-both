import type { LayoutId } from '../types/booth';

export interface DispenserSpec {
  animClass: string;
  durationMs: number;
  title: string;
  printingLabel: string;
  readyLabel: string;
  minWidthPx: number;
  extraPaddingPx: number;
}

export const DISPENSER_SPECS: Record<LayoutId, DispenserSpec> = {
  'strip-4': {
    animClass: 'animate-dispense-strip-4',
    durationMs: 2240,
    title: '4-Cut Thermal Chute',
    printingLabel: 'Feeding 4-cut…',
    readyLabel: 'Cut Ready',
    minWidthPx: 214,
    extraPaddingPx: 52,
  },
  'strip-3': {
    animClass: 'animate-dispense-strip-3',
    durationMs: 1720,
    title: '3-Cut Arcade Slot',
    printingLabel: 'Feeding 3-cut…',
    readyLabel: 'Ready',
    minWidthPx: 214,
    extraPaddingPx: 52,
  },
  'grid-2x3': {
    animClass: 'animate-dispense-sheet-6',
    durationMs: 1980,
    title: 'Lab Sheet Feeder · 2×3',
    printingLabel: 'Rolling sheet…',
    readyLabel: 'Sheet Ready',
    minWidthPx: 256,
    extraPaddingPx: 48,
  },
  'grid-2x2': {
    animClass: 'animate-dispense-grid-2x2',
    durationMs: 1760,
    title: 'Square Dye-Sub · 2×2',
    printingLabel: 'Transferring…',
    readyLabel: 'Print Ready',
    minWidthPx: 264,
    extraPaddingPx: 44,
  },
  polaroid: {
    animClass: 'animate-dispense-polaroid',
    durationMs: 1240,
    title: 'Instant 600 Ejector',
    printingLabel: 'Ejecting film…',
    readyLabel: 'Instant Ready',
    minWidthPx: 256,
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
 * Layout-specific analog kiosk & instant-camera hardware dispenser housing.
 * Dynamically proportions its width to frame each print format cleanly while giving
 * every layout its own physical slot geometry and editorial industrial detailing.
 */
export function PhotoDispenserHousing({
  layoutId,
  isDispensing,
  cardWidthPx,
  maxWidthPx,
}: PhotoDispenserHousingProps) {
  const spec = DISPENSER_SPECS[layoutId];
  const safeMax = Math.max(220, Math.floor(maxWidthPx));
  const widthPx = Math.min(
    safeMax,
    Math.max(spec.minWidthPx, Math.round(cardWidthPx + spec.extraPaddingPx)),
  );
  const slotWidthPx = Math.min(
    widthPx - 28,
    Math.max(120, Math.round(cardWidthPx + 14)),
  );

  // 1. POLAROID — Iconic matte instant-camera front film door with frog-tongue ridges & subtle calibration stripe
  if (layoutId === 'polaroid') {
    return (
      <div
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-[8px] border border-[#181715] bg-[#161513] px-3.5 pt-2 pb-2.5 shadow-[0_6px_14px_rgba(22,21,19,0.28)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {/* Restrained classic instant-camera analog calibration stripes */}
              <span aria-hidden="true" className="inline-flex h-3 items-stretch gap-[2px]">
                <span className="w-[2.5px] rounded-[1px] bg-[#C93A22]" />
                <span className="w-[2.5px] rounded-[1px] bg-[#D9A441]" />
                <span className="w-[2.5px] rounded-[1px] bg-[#2F5E44]" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E6E0D4]">
                {spec.title}
              </span>
            </div>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#9A948A]">
              {isDispensing ? spec.printingLabel : spec.readyLabel}
            </span>
          </div>

          {/* Horizontal frog-tongue rubber grip ridge above razor-thin integral film slit */}
          <div className="mt-2 flex flex-col items-center">
            <div
              aria-hidden="true"
              className="mb-1 h-[2px] rounded-full bg-[#F4F1EA]/12"
              style={{ width: `${slotWidthPx}px` }}
            />
            <div
              className="h-2 rounded-[2px] border border-[#F4F1EA]/14 bg-[#050504] shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)]"
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none mx-4 h-3 bg-gradient-to-b from-[#161513]/28 to-transparent"
        />
      </div>
    );
  }

  // 2. 2×2 SQUARE GRID — Architectural two-tone tabletop dye-sub printer lip (warm stone top cap + charcoal slot)
  if (layoutId === 'grid-2x2') {
    return (
      <div
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="overflow-hidden rounded-[8px] border border-[#181715] bg-[#161513] shadow-[0_5px_12px_rgba(22,21,19,0.22)]">
          {/* Warm stone brushed tabletop printer top bezel */}
          <div className="flex items-center justify-between border-b border-[#181715] bg-[#EAE5DA] px-3.5 py-1.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#181715]">
              {spec.title}
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#57534C]">
              {isDispensing ? spec.printingLabel : spec.readyLabel}
            </span>
          </div>

          {/* Charcoal recessed dye-sub exit tray with twin column alignment ticks */}
          <div className="flex flex-col items-center px-3.5 py-2">
            <div
              aria-hidden="true"
              className="mb-1 flex items-center justify-around font-mono text-[8px] tracking-[0.18em] text-[#8E8980]"
              style={{ width: `${slotWidthPx}px` }}
            >
              <span>01</span>
              <span className="h-1.5 w-[1px] bg-[#F4F1EA]/20" />
              <span>02</span>
            </div>
            <div
              className="h-2.5 rounded-full border border-[#F4F1EA]/12 bg-[#070605] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]"
              style={{ width: `${slotWidthPx}px` }}
            />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none mx-4 h-3 bg-gradient-to-b from-[#161513]/24 to-transparent"
        />
      </div>
    );
  }

  // 3. 6-CUT (2×3) — Wide pro-lab darkroom sheet feeder (Noritsu / Frontier dark olive-slate chassis + roller ticks)
  if (layoutId === 'grid-2x3') {
    return (
      <div
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-[5px] border border-[#181715] bg-[#191D1A] px-3.5 pt-2 pb-2.5 shadow-[0_5px_12px_rgba(22,21,19,0.28)]">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#D8D3C6]">
            <span>{spec.title}</span>
            <span className="text-[#9AA195]">
              {isDispensing ? spec.printingLabel : spec.readyLabel}
            </span>
          </div>

          {/* Pro-lab ruler calibration notches */}
          <div
            aria-hidden="true"
            className="mx-auto mt-1.5 flex items-end justify-between px-1"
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

          {/* Wide dual-roller heavyweight sheet mouth */}
          <div
            className="mx-auto mt-1 flex h-2.5 items-center justify-between rounded-[2px] border border-[#E5DEC7]/15 bg-[#080A08] px-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.92)]"
            style={{ width: `${slotWidthPx}px` }}
          >
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
            <span className="h-1 w-6 rounded-full bg-[#E5DEC7]/14" />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none mx-3 h-3 bg-gradient-to-b from-[#191D1A]/28 to-transparent"
        />
      </div>
    );
  }

  // 4. 3-CUT TALL — Slim vintage arcade chute with machined vertical cooling louvers flanking the mouth
  if (layoutId === 'strip-3') {
    return (
      <div
        className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
        style={{ width: `${widthPx}px` }}
      >
        <div className="rounded-[6px] border border-[#181715] bg-[#1E1A17] px-3 pt-2 pb-2.5 shadow-[0_5px_12px_rgba(22,21,19,0.28)]">
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#DDD5C7]">
            <span>{spec.title}</span>
            <span className="text-[#E5C478]/85">
              {isDispensing ? spec.printingLabel : spec.readyLabel}
            </span>
          </div>

          {/* Flanking machined arcade louver grooves + centered strip chute */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div aria-hidden="true" className="flex gap-[3px]">
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
            </div>
            <div
              className="h-2.5 flex-1 rounded-full border border-[#E5C478]/20 bg-[#080706] shadow-[inset_0_2px_4px_rgba(0,0,0,0.92)]"
              style={{ maxWidth: `${slotWidthPx}px` }}
            />
            <div aria-hidden="true" className="flex gap-[3px]">
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#F4F1EA]/20" />
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none mx-3 h-3 bg-gradient-to-b from-[#1E1A17]/26 to-transparent"
        />
      </div>
    );
  }

  // 5. 4-CUT CLASSIC — Iconic narrow thermal kiosk dispenser with metallic guide rails & brass center index mark
  return (
    <div
      className="relative z-20 flex-shrink-0 transition-[width] duration-300 ease-out"
      style={{ width: `${widthPx}px` }}
    >
      <div className="rounded-[6px] border border-[#181715] bg-[#161513] px-3.5 pt-2 pb-2.5 shadow-[0_4px_12px_rgba(22,21,19,0.28)]">
        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#C4BEB4]">
          <span>{spec.title}</span>
          <span className="text-[#8E8980]">
            {isDispensing ? spec.printingLabel : spec.readyLabel}
          </span>
        </div>

        {/* Center brass registration tick + side guide rails flanking thermal strip mouth */}
        <div className="mt-1.5 flex flex-col items-center">
          <span
            aria-hidden="true"
            className="mb-1 h-[2px] w-4 rounded-full bg-[#E5C478]/65"
          />
          <div className="flex w-full items-center justify-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
            <div
              className="h-2.5 rounded-full border border-[#F4F1EA]/12 bg-[#070605] shadow-[inset_0_2px_4px_rgba(0,0,0,0.92)]"
              style={{ width: `${slotWidthPx}px` }}
            />
            <span aria-hidden="true" className="h-2 w-1 rounded-[1px] bg-[#C4BEB4]/30" />
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none mx-3 h-3 bg-gradient-to-b from-[#161513]/25 to-transparent"
      />
    </div>
  );
}
