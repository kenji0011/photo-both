import { describe, expect, it } from 'vitest';
import { computeCoverCrop } from '../cropMath';

describe('computeCoverCrop', () => {
  it('center-crops a 16:9 landscape desktop webcam cleanly into a 4:3 strip slot', () => {
    const crop = computeCoverCrop(1920, 1080, 512, 384);
    expect(crop.sy).toBe(0);
    expect(crop.sh).toBe(1080);
    expect(crop.sw).toBeCloseTo(1440, 4);
    expect(crop.sx).toBeCloseTo(240, 4);
    expect(crop.sw / crop.sh).toBeCloseTo(4 / 3, 5);
  });

  it('center-crops a 9:16 portrait mobile selfie camera cleanly into a 4:3 strip slot', () => {
    const crop = computeCoverCrop(1080, 1920, 512, 384);
    expect(crop.sx).toBe(0);
    expect(crop.sw).toBe(1080);
    expect(crop.sh).toBeCloseTo(810, 4);
    expect(crop.sy).toBeCloseTo(555, 4);
    expect(crop.sw / crop.sh).toBeCloseTo(4 / 3, 5);
  });

  it('center-crops a 16:9 feed into a 1:1 square Polaroid slot with zero distortion', () => {
    const crop = computeCoverCrop(1280, 720, 952, 952);
    expect(crop.sy).toBe(0);
    expect(crop.sh).toBe(720);
    expect(crop.sw).toBeCloseTo(720, 4);
    expect(crop.sx).toBeCloseTo(280, 4);
  });

  it('center-crops a 9:16 mobile portrait feed into a 1:1 square grid slot', () => {
    const crop = computeCoverCrop(720, 1280, 490, 490);
    expect(crop.sx).toBe(0);
    expect(crop.sw).toBe(720);
    expect(crop.sh).toBeCloseTo(720, 4);
    expect(crop.sy).toBeCloseTo(280, 4);
  });

  it('preserves full bounds when source and target aspect ratios match', () => {
    const crop = computeCoverCrop(1200, 900, 512, 384);
    expect(crop).toEqual({ sx: 0, sy: 0, sw: 1200, sh: 900 });
  });
});
