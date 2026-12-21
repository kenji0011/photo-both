import { describe, expect, it } from 'vitest';
import {
  computeSmoothScrollDuration,
  easeInOutQuart,
} from '../smoothScroll';

describe('smoothScroll helpers', () => {
  it('returns 0 duration for negligible scroll distances', () => {
    expect(computeSmoothScrollDuration(0)).toBe(0);
    expect(computeSmoothScrollDuration(3)).toBe(0);
  });

  it('scales duration smoothly and caps long jumps at 820ms', () => {
    const shortHop = computeSmoothScrollDuration(200);
    const midHop = computeSmoothScrollDuration(1400);
    const longJump = computeSmoothScrollDuration(5000);

    expect(shortHop).toBeGreaterThanOrEqual(420);
    expect(midHop).toBeGreaterThan(shortHop);
    expect(longJump).toBe(820);
  });

  it('evaluates easeInOutQuart symmetrically from 0 to 1', () => {
    expect(easeInOutQuart(-0.5)).toBe(0);
    expect(easeInOutQuart(0)).toBe(0);
    expect(easeInOutQuart(0.5)).toBeCloseTo(0.5, 5);
    expect(easeInOutQuart(1)).toBe(1);
    expect(easeInOutQuart(1.5)).toBe(1);
    expect(easeInOutQuart(0.25) + easeInOutQuart(0.75)).toBeCloseTo(1, 5);
  });
});
