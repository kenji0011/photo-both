import type { DuoPlacementId, LayoutId } from '../types/booth';
import { LAYOUTS } from './layouts';

export type { DuoPlacementId };

/** Who appears in a given photocard slot during a Duo Booth session. */
export type DuoSlotOwner = 'host' | 'guest' | 'both';

export interface DuoPlacementOption {
  id: DuoPlacementId;
  label: string;
  description: string;
}

const OPTION_LIBRARY: Record<DuoPlacementId, DuoPlacementOption> = {
  alternate: {
    id: 'alternate',
    label: 'Alternate',
    description: 'Take turns frame by frame (1 · 2 · 1 · 2)',
  },
  halves: {
    id: 'halves',
    label: 'Halves',
    description: 'First half is one person, second half the other (1 · 1 · 2 · 2)',
  },
  columns: {
    id: 'columns',
    label: 'Columns',
    description: 'Left column is one person, right column the other',
  },
  rows: {
    id: 'rows',
    label: 'Rows',
    description: 'Alternate row by row',
  },
  checker: {
    id: 'checker',
    label: 'Checker',
    description: 'Diagonal checkerboard pattern',
  },
  single: {
    id: 'single',
    label: 'One Person',
    description: 'A single portrait of one person (use Swap to choose who)',
  },
  together: {
    id: 'together',
    label: 'Together',
    description: 'Both cameras share the frame side-by-side',
  },
};

const LAYOUT_PLACEMENTS: Record<LayoutId, DuoPlacementId[]> = {
  'strip-4': ['alternate', 'halves'],
  'strip-3': ['alternate'],
  'grid-2x2': ['columns', 'rows', 'checker'],
  'grid-2x3': ['columns', 'rows', 'checker'],
  polaroid: ['together', 'single'],
};

export function getDuoPlacementOptions(layoutId: LayoutId): DuoPlacementOption[] {
  return LAYOUT_PLACEMENTS[layoutId].map((id) => OPTION_LIBRARY[id]);
}

export function getDefaultDuoPlacement(layoutId: LayoutId): DuoPlacementId {
  return LAYOUT_PLACEMENTS[layoutId][0];
}

/** Returns the requested placement if valid for the layout, otherwise the layout default. */
export function normalizeDuoPlacement(
  layoutId: LayoutId,
  placement: DuoPlacementId,
): DuoPlacementId {
  return LAYOUT_PLACEMENTS[layoutId].includes(placement)
    ? placement
    : getDefaultDuoPlacement(layoutId);
}

/**
 * Resolves who owns a slot for a given layout & placement. `swap` flips host/guest
 * so the guest can go first (or take the single portrait).
 */
export function resolveDuoSlotOwner(
  layoutId: LayoutId,
  placement: DuoPlacementId,
  slotIndex: number,
  swap = false,
): DuoSlotOwner {
  const effective = normalizeDuoPlacement(layoutId, placement);
  if (effective === 'together') return 'both';

  const slotCount = LAYOUTS[layoutId].slotCount;
  const i = Math.max(0, Math.min(slotCount - 1, slotIndex));
  const row = Math.floor(i / 2);
  const col = i % 2;

  let firstPerson: boolean;
  switch (effective) {
    case 'alternate':
    case 'columns':
      firstPerson = i % 2 === 0;
      break;
    case 'halves':
      firstPerson = i < Math.ceil(slotCount / 2);
      break;
    case 'rows':
      firstPerson = row % 2 === 0;
      break;
    case 'checker':
      firstPerson = (row + col) % 2 === 0;
      break;
    case 'single':
    default:
      firstPerson = true;
      break;
  }

  return firstPerson !== swap ? 'host' : 'guest';
}

export function getDuoSlotOwners(
  layoutId: LayoutId,
  placement: DuoPlacementId,
  swap = false,
): DuoSlotOwner[] {
  const count = LAYOUTS[layoutId].slotCount;
  return Array.from({ length: count }, (_, i) =>
    resolveDuoSlotOwner(layoutId, placement, i, swap),
  );
}
