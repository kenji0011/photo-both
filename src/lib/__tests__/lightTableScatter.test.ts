import { describe, expect, it } from 'vitest';
import {
  computeScatterSlots,
  createInitialScatterAssignment,
  swapExpandedCardAssignment,
} from '../lightTableScatter';

describe('lightTableScatter', () => {
  it('places all desktop scattered siblings cleanly outside the center hero safe zone', () => {
    const slots = computeScatterSlots(9, 1440, 900);
    expect(slots).toHaveLength(9);

    for (const slot of slots) {
      expect(Math.abs(slot.xPx)).toBeGreaterThanOrEqual(250);
      expect(slot.scale).toBeLessThan(1);
      expect(slot.scale).toBeGreaterThan(0.35);
      expect(slot.opacity).toBeGreaterThan(0.5);
    }

    // Balanced left and right wings
    const leftCount = slots.filter((s) => s.xPx < 0).length;
    const rightCount = slots.filter((s) => s.xPx > 0).length;
    expect(Math.abs(leftCount - rightCount)).toBeLessThanOrEqual(1);
  });

  it('scales down and softens scattered cards on compact mobile viewports', () => {
    const slots = computeScatterSlots(7, 390, 844);
    expect(slots).toHaveLength(7);
    for (const slot of slots) {
      expect(slot.scale).toBeLessThanOrEqual(0.35);
      expect(slot.opacity).toBeLessThan(0.5);
    }
  });

  it('swaps only the incoming and outgoing cards without shuffling any other scattered card', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    const initial = createInitialScatterAssignment(ids, 'a');
    expect(initial).toEqual({ b: 0, c: 1, d: 2, e: 3, f: 4 });

    const swapped = swapExpandedCardAssignment(initial, 'a', 'd');
    // 'a' takes 'd's vacated slot 2; every other card keeps its exact original slot
    expect(swapped).toEqual({ b: 0, c: 1, a: 2, e: 3, f: 4 });
    expect(swapped.d).toBeUndefined();
  });
});
