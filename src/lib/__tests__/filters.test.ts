import { describe, expect, it } from 'vitest';
import { computeFittedSize } from '../../hooks/useMeasuredSize';
import {
  FILM_FILTERS,
  FILTER_ORDER,
  applyFilmFilterToRegion,
} from '../filters';
import {
  FINISH_ORDER,
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../finishes';
import { STICKERS, STICKER_ORDER } from '../stickers';

function createMockContext(pixels: number[]) {
  const data = new Uint8ClampedArray(pixels);
  const imageData = { data, width: 1, height: pixels.length / 4 } as ImageData;
  let putCalled = false;

  const ctx = {
    getImageData: () => imageData,
    putImageData: () => {
      putCalled = true;
    },
  } as unknown as CanvasRenderingContext2D;

  return { ctx, data, wasPutCalled: () => putCalled };
}

describe('FILM_FILTERS, PAPER_FINISHES, and container fitting', () => {
  it('registers all 15 film stocks, 9 studio classics, 10 theme/seasonal editions, and 70 stickers', () => {
    expect(FILTER_ORDER).toHaveLength(15);
    expect(Object.keys(FILM_FILTERS)).toHaveLength(15);
    expect(STUDIO_FINISH_ORDER).toHaveLength(9);
    expect(SEASONAL_FINISH_ORDER).toHaveLength(10);
    expect(FINISH_ORDER).toHaveLength(19);
    expect(Object.keys(PAPER_FINISHES)).toHaveLength(19);
    expect(STICKER_ORDER).toHaveLength(70);
    expect(Object.keys(STICKERS)).toHaveLength(70);
    expect(PAPER_FINISHES['olive-contact'].hasSprockets).toBe(true);
    expect(PAPER_FINISHES['edition-cinema'].seasonalMotif).toBe('cinema');
    expect(PAPER_FINISHES['edition-midnight'].seasonalMotif).toBe('midnight');
    expect(PAPER_FINISHES['edition-cafe'].seasonalMotif).toBe('cafe');
    expect(PAPER_FINISHES['edition-valentine'].seasonalMotif).toBe('valentine');
    expect(PAPER_FINISHES['edition-y2k'].seasonalMotif).toBe('y2k');
    expect(PAPER_FINISHES['edition-press'].seasonalMotif).toBe('press');
    expect(PAPER_FINISHES['season-christmas'].seasonalMotif).toBe('christmas');
    expect(PAPER_FINISHES['season-autumn'].seasonalMotif).toBe('autumn');
    expect(PAPER_FINISHES['season-spring'].seasonalMotif).toBe('spring');
    expect(PAPER_FINISHES['season-summer'].seasonalMotif).toBe('summer');
  });

  it('converts color pixels cleanly to monochrome for ILFORD B&W', () => {
    const mock = createMockContext([220, 40, 20, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'ilford-bw', false, 1);
    expect(mock.wasPutCalled()).toBe(true);
    expect(mock.data[0]).toBe(mock.data[1]);
    expect(mock.data[1]).toBe(mock.data[2]);
    expect(mock.data[3]).toBe(255);
  });

  it('warms neutral mid-gray pixels for KODAK GOLD', () => {
    const mock = createMockContext([128, 128, 128, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'kodak-gold', false, 1);
    expect(mock.wasPutCalled()).toBe(true);
    expect(mock.data[0]).toBeGreaterThan(mock.data[2]);
  });

  it('skips pixel work when RAW filter has no extra grain', () => {
    const mock = createMockContext([120, 140, 160, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'raw', false, 1);
    expect(mock.wasPutCalled()).toBe(false);
    expect(Array.from(mock.data)).toEqual([120, 140, 160, 255]);
  });

  it('runs every registered film filter cleanly with and without extra grain', () => {
    for (const id of FILTER_ORDER) {
      const mockPlain = createMockContext([120, 140, 160, 255]);
      applyFilmFilterToRegion(mockPlain.ctx, 0, 0, 1, 1, id, false, 7);
      expect(mockPlain.data[3]).toBe(255);
      if (id === 'ilford-bw' || id === 'tri-x-noir') {
        expect(mockPlain.data[0]).toBe(mockPlain.data[1]);
        expect(mockPlain.data[1]).toBe(mockPlain.data[2]);
      }

      const mockGrain = createMockContext([120, 140, 160, 255]);
      applyFilmFilterToRegion(mockGrain.ctx, 0, 0, 1, 1, id, true, 7);
      expect(mockGrain.wasPutCalled()).toBe(true);
      expect(mockGrain.data[3]).toBe(255);
      if (id === 'ilford-bw' || id === 'tri-x-noir') {
        expect(mockGrain.data[0]).toBe(mockGrain.data[1]);
        expect(mockGrain.data[1]).toBe(mockGrain.data[2]);
      }
    }
  });

  it('fits a tall 4-cut strip cleanly inside a mobile viewport without zero-collapse', () => {
    const fitted = computeFittedSize(360, 320, 600, 1860, 12);
    expect(fitted.height).toBe(296);
    expect(fitted.width).toBe(95);
    expect(fitted.width).toBeGreaterThan(0);
    expect(fitted.height).toBeGreaterThan(0);
  });
});
