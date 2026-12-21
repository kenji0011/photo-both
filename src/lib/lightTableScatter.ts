export interface ScatterSlot {
  /** Horizontal offset in pixels from viewport center */
  xPx: number;
  /** Vertical offset in pixels from viewport center */
  yPx: number;
  /** Organic physical rotation in degrees */
  rotateDeg: number;
  /** Scale factor relative to the full-size native hero card (always <= 1 for sharp rendering) */
  scale: number;
  /** Subtle ambient resting opacity for peripheral cards */
  opacity: number;
}

/**
 * Curated perimeter anchor coordinates (normalized viewport fractions) framing the
 * centered expanded photocard on left and right wings without encroaching on the
 * center hero safe zone (`|x| >= 0.25 * vw`).
 */
const DESKTOP_SCATTER_ANCHORS: readonly {
  xFrac: number;
  yFrac: number;
  rotateDeg: number;
  scale: number;
}[] = [
  { xFrac: -0.37, yFrac: -0.21, rotateDeg: -10, scale: 0.48 },
  { xFrac: 0.37, yFrac: -0.2, rotateDeg: 9, scale: 0.48 },
  { xFrac: -0.41, yFrac: 0.17, rotateDeg: 7, scale: 0.46 },
  { xFrac: 0.41, yFrac: 0.18, rotateDeg: -8, scale: 0.46 },
  { xFrac: -0.24, yFrac: -0.25, rotateDeg: 5, scale: 0.42 },
  { xFrac: 0.24, yFrac: 0.24, rotateDeg: -6, scale: 0.42 },
  { xFrac: -0.25, yFrac: 0.25, rotateDeg: -9, scale: 0.42 },
  { xFrac: 0.25, yFrac: -0.24, rotateDeg: 8, scale: 0.42 },
  { xFrac: -0.44, yFrac: -0.02, rotateDeg: -4, scale: 0.44 },
  { xFrac: 0.44, yFrac: -0.01, rotateDeg: 5, scale: 0.44 },
];

const MOBILE_SCATTER_ANCHORS: readonly {
  xFrac: number;
  yFrac: number;
  rotateDeg: number;
  scale: number;
}[] = [
  { xFrac: -0.46, yFrac: -0.26, rotateDeg: -11, scale: 0.34 },
  { xFrac: 0.46, yFrac: -0.24, rotateDeg: 10, scale: 0.34 },
  { xFrac: -0.48, yFrac: 0.18, rotateDeg: 8, scale: 0.32 },
  { xFrac: 0.48, yFrac: 0.2, rotateDeg: -9, scale: 0.32 },
  { xFrac: -0.42, yFrac: -0.02, rotateDeg: -5, scale: 0.3 },
  { xFrac: 0.42, yFrac: 0.0, rotateDeg: 6, scale: 0.3 },
  { xFrac: -0.38, yFrac: 0.34, rotateDeg: -7, scale: 0.3 },
  { xFrac: 0.38, yFrac: -0.34, rotateDeg: 7, scale: 0.3 },
  { xFrac: -0.5, yFrac: 0.08, rotateDeg: 4, scale: 0.28 },
  { xFrac: 0.5, yFrac: -0.1, rotateDeg: -4, scale: 0.28 },
];

/**
 * Computes organic scattered perimeter coordinates for all sibling photocards
 * surrounding the centered expanded photocard, adapting cleanly to viewport size.
 */
export function computeScatterSlots(
  siblingCount: number,
  viewportWidth: number,
  viewportHeight: number,
): ScatterSlot[] {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(480, viewportHeight);
  const isCompact = safeW < 768;
  const anchors = isCompact ? MOBILE_SCATTER_ANCHORS : DESKTOP_SCATTER_ANCHORS;

  const slots: ScatterSlot[] = [];
  for (let i = 0; i < siblingCount; i++) {
    const base = anchors[i % anchors.length];
    // Ensure a strict minimum horizontal clearance from the center expanded card on desktop
    const rawX = base.xFrac * safeW;
    const minDesktopClearance = isCompact ? 0 : 250;
    const xPx =
      Math.abs(rawX) < minDesktopClearance
        ? Math.sign(rawX || 1) * minDesktopClearance
        : rawX;

    slots.push({
      xPx: Math.round(xPx),
      yPx: Math.round(base.yFrac * safeH),
      rotateDeg: base.rotateDeg,
      scale: base.scale,
      opacity: isCompact ? 0.38 : 0.68,
    });
  }

  return slots;
}

/**
 * Assigns every non-selected card a stable perimeter slot index (`0 .. N-2`)
 * when entering expanded mode so the darkroom layout stays symmetrical.
 */
export function createInitialScatterAssignment(
  allIds: readonly string[],
  selectedId: string,
): Record<string, number> {
  const assignment: Record<string, number> = {};
  let slotIdx = 0;
  for (const id of allIds) {
    if (id === selectedId) continue;
    assignment[id] = slotIdx++;
  }
  return assignment;
}

/**
 * Direct 2-card swap: moves the incoming card out of its perimeter slot into
 * center focus and places the retiring center card into that exact vacated slot,
 * leaving every other scattered card completely stationary (zero shuffling).
 */
export function swapExpandedCardAssignment(
  currentAssignment: Record<string, number>,
  previousSelectedId: string,
  nextSelectedId: string,
): Record<string, number> {
  if (previousSelectedId === nextSelectedId) return currentAssignment;
  const vacatedSlot = currentAssignment[nextSelectedId];
  if (vacatedSlot === undefined) return currentAssignment;
  const next = { ...currentAssignment };
  delete next[nextSelectedId];
  next[previousSelectedId] = vacatedSlot;
  return next;
}
