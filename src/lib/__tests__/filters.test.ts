import { describe, expect, it } from 'vitest';
import {
  FILM_FILTERS,
  FILTER_ORDER,
  applyFilmFilterToRegion,
} from '../filters';
import { FINISH_ORDER, PAPER_FINISHES } from '../finishes';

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

describe('FILM_FILTERS and PAPER_FINISHES', () => {
  it('registers all 5 film stocks and 6 studio paper finishes', () => {
    expect(FILTER_ORDER).toHaveLength(5);
    expect(Object.keys(FILM_FILTERS)).toHaveLength(5);
    expect(FINISH_ORDER).toHaveLength(6);
    expect(Object.keys(PAPER_FINISHES)).toHaveLength(6);
    expect(PAPER_FINISHES['olive-contact'].hasSprockets).toBe(true);
  });

  it('converts color pixels cleanly to monochrome for ILFORD B&W', () => {
    // Pure red pixel [220, 40, 20, 255]
    const mock = createMockContext([220, 40, 20, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'ilford-bw', false, 1);
    expect(mock.wasPutCalled()).toBe(true);
    // R, G, and B channels must be equal (grayscale + identical monochrome grain)
    expect(mock.data[0]).toBe(mock.data[1]);
    expect(mock.data[1]).toBe(mock.data[2]);
    expect(mock.data[3]).toBe(255);
  });

  it('warms neutral mid-gray pixels for KODAK GOLD', () => {
    const mock = createMockContext([128, 128, 128, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'kodak-gold', false, 1);
    expect(mock.wasPutCalled()).toBe(true);
    // Red channel should be warmer (higher) than blue channel
    expect(mock.data[0]).toBeGreaterThan(mock.data[2]);
  });

  it('skips pixel work when RAW filter has no extra grain', () => {
    const mock = createMockContext([120, 140, 160, 255]);
    applyFilmFilterToRegion(mock.ctx, 0, 0, 1, 1, 'raw', false, 1);
    expect(mock.wasPutCalled()).toBe(false);
    expect(Array.from(mock.data)).toEqual([120, 140, 160, 255]);
  });
});
