import { describe, expect, it, vi } from 'vitest';
import { computeSplitRects, drawSplitFrameToCanvas } from '../duoCompositor';

describe('duoCompositor', () => {
  it('computes exact 50/50 side-by-side and top-bottom split rectangles', () => {
    const side = computeSplitRects(800, 600, 'side-by-side');
    expect(side.first).toEqual({ x: 0, y: 0, width: 400, height: 600 });
    expect(side.second).toEqual({ x: 400, y: 0, width: 400, height: 600 });
    expect(side.divider).toEqual({ x1: 400, y1: 0, x2: 400, y2: 600 });

    const stacked = computeSplitRects(801, 601, 'top-bottom');
    expect(stacked.first).toEqual({ x: 0, y: 0, width: 801, height: 300 });
    expect(stacked.second).toEqual({ x: 0, y: 300, width: 801, height: 301 });
    expect(stacked.divider).toEqual({ x1: 0, y1: 300, x2: 801, y2: 300 });
  });

  it('draws both feeds clipped to their halves, respects swapSides, and isolates overlay errors', () => {
    const drawnSources: unknown[] = [];
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      drawImage: vi.fn((source: unknown) => {
        drawnSources.push(source);
      }),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D;

    const hostVideo = { id: 'host' } as unknown as CanvasImageSource;
    const guestVideo = { id: 'guest' } as unknown as CanvasImageSource;

    drawSplitFrameToCanvas(
      ctx,
      {
        source: hostVideo,
        width: 640,
        height: 480,
        mirror: true,
        overlayDraw: () => {
          throw new Error('simulated AR glitch');
        },
      },
      {
        source: guestVideo,
        width: 640,
        height: 480,
        mirror: false,
      },
      800,
      600,
      { splitMode: 'side-by-side', swapSides: true },
    );

    // With swapSides: true, guest draws into first half, host draws into second half
    expect(drawnSources).toEqual([guestVideo, hostVideo]);
    expect(ctx.clip).toHaveBeenCalledTimes(2);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
  });
});
