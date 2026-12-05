import { drawImageCover } from './cropMath';

/**
 * Pure generic FIFO ring buffer used to hold the rolling 1.5-second
 * live motion burst frames leading up to every shutter snap.
 */
export class RingBuffer<T> {
  private readonly capacity: number;
  private items: T[] = [];

  constructor(capacity: number) {
    if (capacity < 1) {
      throw new Error('RingBuffer capacity must be >= 1');
    }
    this.capacity = capacity;
  }

  push(item: T): void {
    if (this.items.length >= this.capacity) {
      this.items.shift();
    }
    this.items.push(item);
  }

  /** Returns an immutable shallow copy in chronological order (oldest -> newest) */
  snapshot(): T[] {
    return [...this.items];
  }

  clear(): void {
    this.items = [];
  }

  get size(): number {
    return this.items.length;
  }

  get maxCapacity(): number {
    return this.capacity;
  }
}

export const BURST_FPS = 10;
export const BURST_DURATION_MS = 1500;
export const BURST_FRAME_COUNT = Math.round((BURST_DURATION_MS / 1000) * BURST_FPS); // 15 frames
export const BURST_INTERVAL_MS = Math.round(1000 / BURST_FPS); // 100ms

function dataUrlToBlob(dataUrl: string, fallbackType: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : fallbackType;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Helper to turn a Canvas into a Blob reliably across Safari & Chromium,
 * with a configurable safety timeout (short for rolling burst frames, generous
 * for full print-res lossless PNG exports on mobile CPUs).
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = 'image/jpeg',
  quality = 0.88,
  timeoutMs = 12_000,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer =
      typeof window !== 'undefined' && timeoutMs > 0
        ? window.setTimeout(() => {
            if (settled) return;
            settled = true;
            reject(new Error('Timed out encoding canvas to Blob'));
          }, timeoutMs)
        : null;

    canvas.toBlob(
      (blob) => {
        if (settled) return;
        settled = true;
        if (timer !== null) window.clearTimeout(timer);
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          resolve(dataUrlToBlob(canvas.toDataURL(type, quality), type));
        } catch {
          reject(new Error('Failed to encode canvas to Blob'));
        }
      },
      type,
      quality,
    );
  });
}

export type FrameOverlayDrawer = (
  ctx: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number,
) => void;

/**
 * Captures a single center-cropped, optionally mirrored frame from a live `<video>`
 * into the provided scratch canvas and encodes it as a compact JPEG Blob.
 */
export async function sampleVideoFrameBlob(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
  quality = 0.8,
  overlayDraw?: FrameOverlayDrawer,
): Promise<Blob | null> {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  if (scratchCanvas.width !== targetWidth || scratchCanvas.height !== targetHeight) {
    scratchCanvas.width = targetWidth;
    scratchCanvas.height = targetHeight;
  }
  const ctx = scratchCanvas.getContext('2d');
  if (!ctx) return null;

  drawImageCover(
    ctx,
    video,
    video.videoWidth,
    video.videoHeight,
    0,
    0,
    targetWidth,
    targetHeight,
    mirror,
  );
  if (overlayDraw) {
    try {
      overlayDraw(ctx, targetWidth, targetHeight);
    } catch {
      // Never let an overlay hiccup drop a live burst frame
    }
  }
  // Short 1.8s timeout only for rolling live burst sampling so a stalled frame never locks the loop
  return canvasToBlob(scratchCanvas, 'image/jpeg', quality, 1800);
}

interface ImageCaptureLike {
  takePhoto: () => Promise<Blob>;
}

type ImageCaptureCtor = new (track: MediaStreamTrack) => ImageCaptureLike;

export function isAndroidImageCaptureSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const isAndroid = /Android/i.test(navigator.userAgent);
  const ctor = (window as unknown as { ImageCapture?: ImageCaptureCtor }).ImageCapture;
  return isAndroid && typeof ctor === 'function';
}

async function tryCaptureAndroidHardwareStill(
  video: HTMLVideoElement,
  timeoutMs = 1200,
): Promise<Blob | null> {
  if (!isAndroidImageCaptureSupported()) return null;
  const src = video.srcObject;
  if (!src || typeof (src as MediaStream).getVideoTracks !== 'function') {
    return null;
  }
  const track = (src as MediaStream)
    .getVideoTracks()
    .find((t) => t.readyState === 'live');
  if (!track) return null;

  const ImageCaptureClass = (
    window as unknown as { ImageCapture: ImageCaptureCtor }
  ).ImageCapture;

  try {
    const capture = new ImageCaptureClass(track);
    const blob = await new Promise<Blob | null>((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(null);
      }, timeoutMs);

      capture
        .takePhoto()
        .then((photo) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(photo);
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(null);
        });
    });
    return blob;
  } catch {
    return null;
  }
}

/**
 * Captures a high-resolution center-cropped still from `<video>` (up to 1200px wide)
 * matching the layout slot aspect ratio cleanly without distortion.
 * On supported Android devices (when no Face AR overlay is active), uses the native
 * `ImageCapture.takePhoto()` still pipeline for sharper hardware-processed stills,
 * falling back seamlessly to `<video>` frame capture everywhere else.
 */
export async function captureHighResStill(
  video: HTMLVideoElement,
  slotWidth: number,
  slotHeight: number,
  mirror: boolean,
  overlayDraw?: FrameOverlayDrawer,
): Promise<Blob> {
  // Render at 1.4x slot dimensions for ultra-crisp print downsampling, capped sensibly for mobile RAM
  const captureWidth = Math.min(1200, Math.round(slotWidth * 1.4));
  const captureHeight = Math.round(captureWidth * (slotHeight / slotWidth));

  const canvas = document.createElement('canvas');
  canvas.width = captureWidth;
  canvas.height = captureHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  let drewHardwareStill = false;
  if (!overlayDraw) {
    const hwBlob = await tryCaptureAndroidHardwareStill(video);
    if (hwBlob) {
      try {
        const decoded = await loadImageFromBlob(hwBlob);
        try {
          drawImageCover(
            ctx,
            decoded.source,
            decoded.width,
            decoded.height,
            0,
            0,
            captureWidth,
            captureHeight,
            mirror,
          );
          drewHardwareStill = true;
        } finally {
          decoded.cleanup();
        }
      } catch {
        // Fall through cleanly to <video> capture
      }
    }
  }

  if (!drewHardwareStill) {
    drawImageCover(
      ctx,
      video,
      video.videoWidth,
      video.videoHeight,
      0,
      0,
      captureWidth,
      captureHeight,
      mirror,
    );
    if (overlayDraw) {
      try {
        overlayDraw(ctx, captureWidth, captureHeight);
      } catch {
        // Never let an overlay hiccup abort a shutter capture
      }
    }
  }

  return canvasToBlob(canvas, 'image/jpeg', 0.94);
}

/**
 * Normalizes an uploaded image File into a crisp center-cropped JPEG Blob matching slot aspect ratio.
 */
export async function normalizeUploadedImage(
  file: File,
  slotWidth: number,
  slotHeight: number,
): Promise<Blob> {
  const bitmap = await loadImageFromBlob(file);
  try {
    const captureWidth = Math.min(1200, Math.round(slotWidth * 1.4));
    const captureHeight = Math.round(captureWidth * (slotHeight / slotWidth));
    const canvas = document.createElement('canvas');
    canvas.width = captureWidth;
    canvas.height = captureHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    drawImageCover(
      ctx,
      bitmap.source,
      bitmap.width,
      bitmap.height,
      0,
      0,
      captureWidth,
      captureHeight,
      false,
    );
    return await canvasToBlob(canvas, 'image/jpeg', 0.94);
  } finally {
    bitmap.cleanup();
  }
}

export interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

/**
 * Decodes any image Blob cleanly using createImageBitmap (with HTMLImageElement fallback
 * for older browsers or exotic formats).
 */
export async function loadImageFromBlob(blob: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      return {
        source: bmp,
        width: bmp.width,
        height: bmp.height,
        cleanup: () => bmp.close(),
      };
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode image'));
    };
    img.src = url;
  });
}
