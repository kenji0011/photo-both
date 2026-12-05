import { describe, expect, it, vi } from 'vitest';
import {
  BURST_FRAME_COUNT,
  RingBuffer,
  canvasToBlob,
  isAndroidImageCaptureSupported,
  sampleVideoFrameBlob,
} from '../burstBuffer';

describe('RingBuffer', () => {
  it('retains only the latest N items in chronological FIFO order', () => {
    const buf = new RingBuffer<number>(BURST_FRAME_COUNT);
    for (let i = 1; i <= 25; i++) {
      buf.push(i);
    }

    expect(buf.size).toBe(BURST_FRAME_COUNT);
    expect(buf.snapshot()).toEqual([
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    ]);
  });

  it('returns an isolated snapshot copy that does not mutate on later pushes or clear', () => {
    const buf = new RingBuffer<string>(4);
    buf.push('a');
    buf.push('b');
    const snap = buf.snapshot();

    buf.push('c');
    buf.clear();

    expect(snap).toEqual(['a', 'b']);
    expect(buf.size).toBe(0);
    expect(buf.snapshot()).toEqual([]);
  });

  it('throws if initialized with capacity < 1', () => {
    expect(() => new RingBuffer(0)).toThrow();
  });
});

describe('live burst capture resilience', () => {
  it('still encodes a burst frame if the AR overlay drawer throws', async () => {
    const fakeBlob = new Blob(['jpeg-bytes'], { type: 'image/jpeg' });
    const fakeCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => fakeCtx),
      toBlob: vi.fn((cb: BlobCallback) => cb(fakeBlob)),
    } as unknown as HTMLCanvasElement;

    const fakeVideo = {
      readyState: 4,
      videoWidth: 640,
      videoHeight: 480,
    } as unknown as HTMLVideoElement;

    const result = await sampleVideoFrameBlob(
      fakeVideo,
      fakeCanvas,
      240,
      180,
      true,
      0.78,
      () => {
        throw new Error('simulated AR overlay error');
      },
    );

    expect(result).toBe(fakeBlob);
    expect(fakeCtx.drawImage).toHaveBeenCalledTimes(1);
  });

  it('rejects cleanly when canvas.toBlob hangs beyond timeoutMs', async () => {
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: {
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      },
      configurable: true,
      writable: true,
    });

    try {
      const stalledCanvas = {
        toBlob: vi.fn(),
      } as unknown as HTMLCanvasElement;

      await expect(
        canvasToBlob(stalledCanvas, 'image/jpeg', 0.8, 25),
      ).rejects.toThrow(/Timed out/i);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  });

  it('enables ImageCapture hardware still capture only on supported Android browsers', () => {
    const originalWindow = globalThis.window;
    const originalNavigator = globalThis.navigator;
    try {
      Object.defineProperty(globalThis, 'navigator', {
        value: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/125.0' },
        configurable: true,
      });
      Object.defineProperty(globalThis, 'window', {
        value: { ImageCapture: class MockImageCapture {} },
        configurable: true,
      });
      expect(isAndroidImageCaptureSupported()).toBe(true);

      Object.defineProperty(globalThis, 'navigator', {
        value: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)' },
        configurable: true,
      });
      expect(isAndroidImageCaptureSupported()).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
      });
      Object.defineProperty(globalThis, 'navigator', {
        value: originalNavigator,
        configurable: true,
      });
    }
  });
});
