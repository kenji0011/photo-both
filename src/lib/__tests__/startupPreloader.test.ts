import { describe, expect, it } from 'vitest';
import {
  HERO_PRELOAD_IMAGES,
  computeTargetStartupProgress,
  getStartupStageLabel,
} from '../startupPreloader';

describe('startupPreloader', () => {
  it('computes monotonically increasing startup progress across boot milestones', () => {
    const initial = computeTargetStartupProgress({
      domReady: false,
      fontsReady: false,
      imagesLoaded: 0,
      totalImages: 4,
      allReady: false,
    });
    const domDone = computeTargetStartupProgress({
      domReady: true,
      fontsReady: false,
      imagesLoaded: 0,
      totalImages: 4,
      allReady: false,
    });
    const fontsDone = computeTargetStartupProgress({
      domReady: true,
      fontsReady: true,
      imagesLoaded: 0,
      totalImages: 4,
      allReady: false,
    });
    const halfImages = computeTargetStartupProgress({
      domReady: true,
      fontsReady: true,
      imagesLoaded: 2,
      totalImages: 4,
      allReady: false,
    });
    const allImages = computeTargetStartupProgress({
      domReady: true,
      fontsReady: true,
      imagesLoaded: 4,
      totalImages: 4,
      allReady: false,
    });
    const ready = computeTargetStartupProgress({
      domReady: true,
      fontsReady: true,
      imagesLoaded: 4,
      totalImages: 4,
      allReady: true,
    });

    expect(initial).toBeCloseTo(0.08, 4);
    expect(domDone).toBeCloseTo(0.18, 4);
    expect(fontsDone).toBeCloseTo(0.5, 4);
    expect(halfImages).toBeCloseTo(0.71, 4);
    expect(allImages).toBeCloseTo(0.92, 4);
    expect(ready).toBe(1);
    expect(HERO_PRELOAD_IMAGES.length).toBe(4);
  });

  it('safely clamps out-of-range image counts and zero totals', () => {
    expect(
      computeTargetStartupProgress({
        domReady: true,
        fontsReady: true,
        imagesLoaded: 99,
        totalImages: 4,
        allReady: false,
      }),
    ).toBeCloseTo(0.92, 4);

    expect(
      computeTargetStartupProgress({
        domReady: true,
        fontsReady: true,
        imagesLoaded: -5,
        totalImages: 4,
        allReady: false,
      }),
    ).toBeCloseTo(0.5, 4);

    expect(
      computeTargetStartupProgress({
        domReady: true,
        fontsReady: true,
        imagesLoaded: 0,
        totalImages: 0,
        allReady: false,
      }),
    ).toBeCloseTo(0.92, 4);
  });

  it('maps progress values to concise darkroom stage labels', () => {
    expect(getStartupStageLabel(0)).toBe('WARMING PRINTER');
    expect(getStartupStageLabel(0.35)).toBe('LOADING TYPEFACE');
    expect(getStartupStageLabel(0.65)).toBe('FEEDING 35MM STOCK');
    expect(getStartupStageLabel(0.9)).toBe('DEVELOPING PRINT');
    expect(getStartupStageLabel(1)).toBe('PRINT READY');
  });
});
