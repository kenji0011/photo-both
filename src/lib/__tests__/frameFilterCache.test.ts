import { afterEach, describe, expect, it } from 'vitest';
import {
  buildFrameFilterCacheKey,
  clearFrameFilterCache,
  getCachedFilteredFrame,
  getFrameFilterCacheSize,
  setCachedFilteredFrame,
} from '../frameFilterCache';

function mockCanvas(): HTMLCanvasElement {
  return { width: 400, height: 300 } as unknown as HTMLCanvasElement;
}

describe('frameFilterCache', () => {
  afterEach(() => {
    clearFrameFilterCache();
  });

  it('reuses cached canvases for identical keys and isolates differing filter/grain/size keys', () => {
    const src = { id: 'a' } as unknown as CanvasImageSource;
    const key1 = buildFrameFilterCacheKey({
      source: src,
      targetWidth: 400,
      targetHeight: 300,
      filterId: 'kodak-gold',
      filmGrain: false,
      lightDust: false,
      seedKey: 101,
    });
    const keyGrain = buildFrameFilterCacheKey({
      source: src,
      targetWidth: 400,
      targetHeight: 300,
      filterId: 'kodak-gold',
      filmGrain: true,
      lightDust: false,
      seedKey: 101,
    });
    const keyOtherSrc = buildFrameFilterCacheKey({
      source: { id: 'b' } as unknown as CanvasImageSource,
      targetWidth: 400,
      targetHeight: 300,
      filterId: 'kodak-gold',
      filmGrain: false,
      lightDust: false,
      seedKey: 101,
    });

    expect(key1).not.toBe(keyGrain);
    expect(key1).not.toBe(keyOtherSrc);

    const canvas = mockCanvas();
    setCachedFilteredFrame(key1, canvas);
    expect(getCachedFilteredFrame(key1)).toBe(canvas);
    expect(getCachedFilteredFrame(keyGrain)).toBeNull();
    expect(getFrameFilterCacheSize()).toBe(1);
  });

  it('evicts oldest entries past capacity and zeroes their backing dimensions', () => {
    const canvases: HTMLCanvasElement[] = [];
    for (let i = 0; i < 26; i++) {
      const c = mockCanvas();
      canvases.push(c);
      setCachedFilteredFrame(`key-${i}`, c);
    }

    expect(getFrameFilterCacheSize()).toBe(24);
    expect(getCachedFilteredFrame('key-0')).toBeNull();
    expect(getCachedFilteredFrame('key-1')).toBeNull();
    expect(canvases[0].width).toBe(0);
    expect(canvases[0].height).toBe(0);
    expect(canvases[1].width).toBe(0);
    expect(canvases[1].height).toBe(0);
    expect(getCachedFilteredFrame('key-25')).toBe(canvases[25]);

    clearFrameFilterCache();
    expect(getFrameFilterCacheSize()).toBe(0);
    expect(canvases[25].width).toBe(0);
    expect(canvases[25].height).toBe(0);
  });
});
