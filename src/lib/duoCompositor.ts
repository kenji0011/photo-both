import type { DuoSplitMode } from '../types/booth';
import { canvasToBlob, type FrameOverlayDrawer } from './burstBuffer';
import { drawImageCover } from './cropMath';

export interface SplitPanelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SplitDividerLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SplitFrameLayout {
  first: SplitPanelRect;
  second: SplitPanelRect;
  divider: SplitDividerLine;
}

/**
 * Computes exact 50/50 split panel rectangles and divider seam coordinates
 * for either side-by-side or top-bottom Duo Booth framing.
 */
export function computeSplitRects(
  targetWidth: number,
  targetHeight: number,
  splitMode: DuoSplitMode,
): SplitFrameLayout {
  const safeW = Math.max(2, Math.round(targetWidth));
  const safeH = Math.max(2, Math.round(targetHeight));

  if (splitMode === 'top-bottom') {
    const firstH = Math.floor(safeH / 2);
    const secondH = safeH - firstH;
    return {
      first: { x: 0, y: 0, width: safeW, height: firstH },
      second: { x: 0, y: firstH, width: safeW, height: secondH },
      divider: { x1: 0, y1: firstH, x2: safeW, y2: firstH },
    };
  }

  const firstW = Math.floor(safeW / 2);
  const secondW = safeW - firstW;
  return {
    first: { x: 0, y: 0, width: firstW, height: safeH },
    second: { x: firstW, y: 0, width: secondW, height: safeH },
    divider: { x1: firstW, y1: 0, x2: firstW, y2: safeH },
  };
}

export interface SplitSourceFrame {
  source: CanvasImageSource;
  width: number;
  height: number;
  mirror: boolean;
  overlayDraw?: FrameOverlayDrawer;
}

export interface DrawSplitFrameOptions {
  splitMode: DuoSplitMode;
  swapSides: boolean;
  dividerColor?: string;
}

function drawPanelSource(
  ctx: CanvasRenderingContext2D,
  frame: SplitSourceFrame,
  rect: SplitPanelRect,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.clip();

  if (frame.width > 0 && frame.height > 0) {
    drawImageCover(
      ctx,
      frame.source,
      frame.width,
      frame.height,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      frame.mirror,
    );
    if (frame.overlayDraw) {
      try {
        ctx.save();
        ctx.translate(rect.x, rect.y);
        frame.overlayDraw(ctx, rect.width, rect.height);
        ctx.restore();
      } catch {
        // Never allow an AR overlay hiccup to drop a Duo frame
      }
    }
  } else {
    ctx.fillStyle = '#161513';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  }

  ctx.restore();
}

/**
 * Composites two live camera sources into a single crisp split-frame canvas
 * (either 50/50 Side-by-Side or 50/50 Top/Bottom), independently cover-cropping
 * each feed and clipping any Face AR overlay cleanly to its own half.
 */
export function drawSplitFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  primary: SplitSourceFrame,
  secondary: SplitSourceFrame,
  targetWidth: number,
  targetHeight: number,
  options: DrawSplitFrameOptions,
): void {
  const layout = computeSplitRects(targetWidth, targetHeight, options.splitMode);
  const firstFrame = options.swapSides ? secondary : primary;
  const secondFrame = options.swapSides ? primary : secondary;

  drawPanelSource(ctx, firstFrame, layout.first);
  drawPanelSource(ctx, secondFrame, layout.second);

  // Subtle archival hairline seam separating the two halves
  ctx.save();
  ctx.strokeStyle = options.dividerColor ?? 'rgba(250, 249, 246, 0.72)';
  ctx.lineWidth = Math.max(1, Math.round(Math.min(targetWidth, targetHeight) * 0.0035));
  ctx.beginPath();
  ctx.moveTo(layout.divider.x1, layout.divider.y1);
  ctx.lineTo(layout.divider.x2, layout.divider.y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Captures a single rolling Live Burst JPEG Blob combining both Host and Guest feeds.
 */
export async function sampleDuoBurstFrameBlob(
  primaryVideo: HTMLVideoElement,
  secondaryVideo: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  primaryMirror: boolean,
  secondaryMirror: boolean,
  splitMode: DuoSplitMode,
  swapSides: boolean,
  quality = 0.78,
  primaryOverlayDraw?: FrameOverlayDrawer,
): Promise<Blob | null> {
  if (
    primaryVideo.readyState < 2 ||
    primaryVideo.videoWidth === 0 ||
    secondaryVideo.readyState < 2 ||
    secondaryVideo.videoWidth === 0
  ) {
    return null;
  }

  if (
    scratchCanvas.width !== targetWidth ||
    scratchCanvas.height !== targetHeight
  ) {
    scratchCanvas.width = targetWidth;
    scratchCanvas.height = targetHeight;
  }
  const ctx = scratchCanvas.getContext('2d');
  if (!ctx) return null;

  drawSplitFrameToCanvas(
    ctx,
    {
      source: primaryVideo,
      width: primaryVideo.videoWidth,
      height: primaryVideo.videoHeight,
      mirror: primaryMirror,
      overlayDraw: primaryOverlayDraw,
    },
    {
      source: secondaryVideo,
      width: secondaryVideo.videoWidth,
      height: secondaryVideo.videoHeight,
      mirror: secondaryMirror,
    },
    targetWidth,
    targetHeight,
    { splitMode, swapSides },
  );

  return canvasToBlob(scratchCanvas, 'image/jpeg', quality, 1800);
}

/**
 * Captures a high-resolution split-frame print still combining both Host and Guest feeds.
 */
export async function captureDuoHighResStill(
  primaryVideo: HTMLVideoElement,
  secondaryVideo: HTMLVideoElement,
  slotWidth: number,
  slotHeight: number,
  primaryMirror: boolean,
  secondaryMirror: boolean,
  splitMode: DuoSplitMode,
  swapSides: boolean,
  primaryOverlayDraw?: FrameOverlayDrawer,
): Promise<Blob> {
  const captureWidth = Math.min(1200, Math.round(slotWidth * 1.4));
  const captureHeight = Math.round(captureWidth * (slotHeight / slotWidth));

  const canvas = document.createElement('canvas');
  canvas.width = captureWidth;
  canvas.height = captureHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  drawSplitFrameToCanvas(
    ctx,
    {
      source: primaryVideo,
      width: primaryVideo.videoWidth,
      height: primaryVideo.videoHeight,
      mirror: primaryMirror,
      overlayDraw: primaryOverlayDraw,
    },
    {
      source: secondaryVideo,
      width: secondaryVideo.videoWidth,
      height: secondaryVideo.videoHeight,
      mirror: secondaryMirror,
    },
    captureWidth,
    captureHeight,
    { splitMode, swapSides },
  );

  return canvasToBlob(canvas, 'image/jpeg', 0.94);
}
