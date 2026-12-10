import { describe, expect, it } from 'vitest';
import { LAYOUTS, LAYOUT_ORDER, getEffectiveLayout } from '../layouts';

describe('LAYOUTS geometry', () => {
  it('defines print-resolution canvases (>= 1200px height) for every layout', () => {
    expect(LAYOUT_ORDER).toHaveLength(5);
    for (const id of LAYOUT_ORDER) {
      const def = LAYOUTS[id];
      expect(def.canvasHeight).toBeGreaterThanOrEqual(1200);
      expect(def.canvasWidth).toBeGreaterThanOrEqual(600);
      expect(def.slots).toHaveLength(def.slotCount);
    }
  });

  it('adds dedicated vintage header offset cleanly for Cinema Ticket finish', () => {
    const base = LAYOUTS['strip-4'];
    const cinema = getEffectiveLayout('strip-4', 'edition-cinema');
    expect(cinema.headerOffset).toBeGreaterThan(150);
    expect(cinema.canvasHeight).toBeGreaterThan(base.canvasHeight);
    expect(cinema.slots[0].y).toBe(base.slots[0].y + cinema.headerOffset);
    expect(cinema.slots[3].y + cinema.slots[3].height).toBeLessThanOrEqual(
      cinema.footerY,
    );
  });

  it('keeps every photo slot strictly inside canvas bounds above the footer with zero overlap', () => {
    for (const id of LAYOUT_ORDER) {
      const def = LAYOUTS[id];
      for (let i = 0; i < def.slots.length; i++) {
        const a = def.slots[i];
        expect(a.x).toBeGreaterThan(0);
        expect(a.y).toBeGreaterThan(0);
        expect(a.x + a.width).toBeLessThan(def.canvasWidth);
        expect(a.y + a.height).toBeLessThanOrEqual(def.footerY);
        expect(a.width / a.height).toBeCloseTo(def.slotAspect, 4);

        for (let j = i + 1; j < def.slots.length; j++) {
          const b = def.slots[j];
          const overlaps =
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
          expect(overlaps).toBe(false);
        }
      }
    }
  });

  it('uses compact, symmetric inter-frame spacing on 4-Cut, 3-Cut, and 6-Cut layouts', () => {
    for (const id of ['strip-4', 'strip-3'] as const) {
      const { slots } = LAYOUTS[id];
      for (let i = 1; i < slots.length; i++) {
        expect(slots[i].y - (slots[i - 1].y + slots[i - 1].height)).toBe(14);
      }
    }

    const grid6 = LAYOUTS['grid-2x3'];
    // Symmetric left/right outer margins and uniform 16px column/row gutters
    expect(grid6.slots[0].x).toBe(
      grid6.canvasWidth - (grid6.slots[1].x + grid6.slots[1].width),
    );
    expect(grid6.slots[1].x - (grid6.slots[0].x + grid6.slots[0].width)).toBe(16);
    expect(grid6.slots[2].y - (grid6.slots[0].y + grid6.slots[0].height)).toBe(16);
    expect(grid6.slots[4].y - (grid6.slots[2].y + grid6.slots[2].height)).toBe(16);
  });
});
