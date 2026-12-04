import type {
  LayoutDefinition,
  LayoutId,
  LayoutSlotRect,
  PaperFinishId,
} from '../types/booth';

export const LAYOUTS: Record<LayoutId, LayoutDefinition> = {
  'strip-4': {
    id: 'strip-4',
    label: '4-Cut Strip (1×4)',
    shortLabel: '4-CUT',
    description: 'Classic 1×4 vertical photo strip with four 4:3 poses',
    slotCount: 4,
    slotAspect: 4 / 3,
    aspectLabel: '4:3',
    canvasWidth: 600,
    canvasHeight: 1860,
    slots: [
      { index: 0, label: '01A', x: 44, y: 40, width: 512, height: 384 },
      { index: 1, label: '02A', x: 44, y: 448, width: 512, height: 384 },
      { index: 2, label: '03A', x: 44, y: 856, width: 512, height: 384 },
      { index: 3, label: '04A', x: 44, y: 1264, width: 512, height: 384 },
    ],
    footerY: 1648,
    footerHeight: 212,
    burstWidth: 320,
    burstHeight: 240,
  },
  'strip-3': {
    id: 'strip-3',
    label: '3-Cut Strip (1×3)',
    shortLabel: '3-CUT',
    description: 'Tall 1×3 vertical strip with three spacious 4:3 frames',
    slotCount: 3,
    slotAspect: 4 / 3,
    aspectLabel: '4:3',
    canvasWidth: 600,
    canvasHeight: 1452,
    slots: [
      { index: 0, label: '01A', x: 44, y: 40, width: 512, height: 384 },
      { index: 1, label: '02A', x: 44, y: 448, width: 512, height: 384 },
      { index: 2, label: '03A', x: 44, y: 856, width: 512, height: 384 },
    ],
    footerY: 1240,
    footerHeight: 212,
    burstWidth: 320,
    burstHeight: 240,
  },
  'grid-2x3': {
    id: 'grid-2x3',
    label: '6-Cut Film Grid (2×3)',
    shortLabel: '6-CUT',
    description: 'Iconic 2×3 portrait collage with six 4:5 photobooth frames',
    slotCount: 6,
    slotAspect: 448 / 540,
    aspectLabel: '4:5',
    canvasWidth: 1080,
    canvasHeight: 1864,
    slots: [
      { index: 0, label: '01A', x: 76, y: 72, width: 448, height: 540 },
      { index: 1, label: '02A', x: 556, y: 72, width: 448, height: 540 },
      { index: 2, label: '03A', x: 76, y: 634, width: 448, height: 540 },
      { index: 3, label: '04A', x: 556, y: 634, width: 448, height: 540 },
      { index: 4, label: '05A', x: 76, y: 1196, width: 448, height: 540 },
      { index: 5, label: '06A', x: 556, y: 1196, width: 448, height: 540 },
    ],
    footerY: 1736,
    footerHeight: 128,
    burstWidth: 260,
    burstHeight: 314,
  },
  'grid-2x2': {
    id: 'grid-2x2',
    label: '2×2 Studio Grid',
    shortLabel: '2×2 GRID',
    description: 'Balanced 2×2 square collage with four 1:1 portraits',
    slotCount: 4,
    slotAspect: 1,
    aspectLabel: '1:1',
    canvasWidth: 1120,
    canvasHeight: 1280,
    slots: [
      { index: 0, label: '01A', x: 56, y: 52, width: 490, height: 490 },
      { index: 1, label: '02A', x: 574, y: 52, width: 490, height: 490 },
      { index: 2, label: '03A', x: 56, y: 570, width: 490, height: 490 },
      { index: 3, label: '04A', x: 574, y: 570, width: 490, height: 490 },
    ],
    footerY: 1060,
    footerHeight: 220,
    burstWidth: 288,
    burstHeight: 288,
  },
  polaroid: {
    id: 'polaroid',
    label: 'Single Polaroid',
    shortLabel: 'POLAROID',
    description: 'Iconic single 1:1 instant frame with a wide caption border',
    slotCount: 1,
    slotAspect: 1,
    aspectLabel: '1:1',
    canvasWidth: 1080,
    canvasHeight: 1320,
    slots: [{ index: 0, label: '01A', x: 64, y: 64, width: 952, height: 952 }],
    footerY: 1016,
    footerHeight: 304,
    burstWidth: 360,
    burstHeight: 360,
  },
};

export const LAYOUT_ORDER: LayoutId[] = [
  'strip-4',
  'strip-3',
  'grid-2x3',
  'grid-2x2',
  'polaroid',
];

export interface EffectiveLayoutGeometry {
  canvasWidth: number;
  canvasHeight: number;
  headerOffset: number;
  slots: LayoutSlotRect[];
  footerY: number;
  footerHeight: number;
}

/**
 * Computes effective card dimensions & slot positions accounting for finishes that
 * carry a dedicated vintage header stub (such as Cinema Ticket).
 */
export function getEffectiveLayout(
  layoutId: LayoutId,
  finishId: PaperFinishId,
): EffectiveLayoutGeometry {
  const base = LAYOUTS[layoutId];
  if (finishId !== 'edition-cinema') {
    return {
      canvasWidth: base.canvasWidth,
      canvasHeight: base.canvasHeight,
      headerOffset: 0,
      slots: base.slots,
      footerY: base.footerY,
      footerHeight: base.footerHeight,
    };
  }

  // Dedicated vintage "Theater Show · ROW B2 · SHOW 04" ticket header space above Frame 01
  const headerOffset = base.canvasWidth >= 900 ? 186 : 196;
  const extraFooter = base.footerHeight < 170 ? 74 : 24;
  return {
    canvasWidth: base.canvasWidth,
    canvasHeight: base.canvasHeight + headerOffset + extraFooter,
    headerOffset,
    slots: base.slots.map((s) => ({
      ...s,
      y: s.y + headerOffset,
    })),
    footerY: base.footerY + headerOffset,
    footerHeight: base.footerHeight + extraFooter,
  };
}
