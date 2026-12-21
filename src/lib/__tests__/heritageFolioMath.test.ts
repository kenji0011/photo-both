import { describe, expect, it } from 'vitest';
import {
  computeDescriptionFocus,
  computeFolioPose,
} from '../heritageFolioMath';

describe('heritageFolioMath', () => {
  it('angles the centered folio heroically at +18deg with zero blur and full opacity', () => {
    const center = computeFolioPose(0, 620, 0);
    expect(center.xPx).toBe(0);
    expect(center.zPx).toBe(0);
    expect(center.rotateYDeg).toBeCloseTo(18, 4);
    expect(center.opacity).toBe(1);
    expect(center.blurPx).toBe(0);
    expect(center.zIndex).toBe(100);
  });

  it('rotates the right flanking folio to +165deg back cover and swings across +90deg spine mid-flip', () => {
    const mid = computeFolioPose(0.5, 620, 0);
    const right = computeFolioPose(1, 620, 0);

    expect(mid.rotateYDeg).toBeCloseTo(91.5, 1);
    expect(mid.zPx).toBeLessThan(-120);
    expect(right.rotateYDeg).toBeCloseTo(165, 4);
    expect(right.xPx).toBe(620);
    expect(right.opacity).toBe(1);
    expect(right.blurPx).toBeGreaterThan(0.5);
  });

  it('keeps the left flanking folio front-facing and fades out distant slots cleanly', () => {
    const left = computeFolioPose(-1, 620, 0);
    const far = computeFolioPose(1.9, 620, 0);

    expect(left.rotateYDeg).toBeCloseTo(10, 4);
    expect(left.xPx).toBe(-620);
    expect(left.opacity).toBe(1);
    expect(far.opacity).toBe(0);
  });

  it('fades descriptions out mid-transition and back to 1 when settled on a slot', () => {
    expect(computeDescriptionFocus(3)).toBe(1);
    expect(computeDescriptionFocus(3.04)).toBe(1);
    expect(computeDescriptionFocus(3.2)).toBeGreaterThan(0);
    expect(computeDescriptionFocus(3.2)).toBeLessThan(1);
    expect(computeDescriptionFocus(3.45)).toBe(0);
  });
});
