import type {
  CapturedShot,
  CustomizationOptions,
  LayoutId,
} from '../types/booth';
import {
  BURST_INTERVAL_MS,
  canvasToBlob,
  loadImageFromBlob,
  type DecodedImage,
} from './burstBuffer';
import { LAYOUTS, getEffectiveLayout } from './layouts';
import { preloadStickers } from './stickers';
import { renderStripToCanvas, type StripFrameInput } from './stripRenderer';

export interface ExportProgress {
  phase: string;
  percent: number;
}

export interface VideoExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
}

export interface DecodedPreviewStore {
  stills: (DecodedImage | null)[];
  bursts: DecodedImage[][];
  maxSteps: number;
}

const FINAL_HOLD_MS = 600;

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Non-fatal fallback to system serif/monospace
    }
  }
}

export function hasLiveBurstFrames(shots: (CapturedShot | null)[]): boolean {
  return shots.some((s) => s !== null && s.burstBlobs.length > 1);
}

/**
 * Exports a crisp print-resolution PNG (>= 1200px height) with exact cover-cropping,
 * cross-browser film filter grading, grain, dust, metadata, and vector stamps.
 * Reuses pre-decoded ImageBitmaps when supplied to avoid double-decoding RAM spikes.
 */
export async function exportHighResPng(
  shots: (CapturedShot | null)[],
  layoutId: LayoutId,
  options: CustomizationOptions,
  preDecoded?: DecodedPreviewStore | null,
): Promise<Blob> {
  await ensureFontsReady();
  await preloadStickers(options.stickers.map((s) => s.stickerId));
  const layout = LAYOUTS[layoutId];
  const canReuse =
    Boolean(preDecoded) &&
    (preDecoded?.stills.length ?? 0) >= layout.slotCount;
  const decoded: (DecodedImage | null)[] = [];
  const canvas = document.createElement('canvas');

  try {
    if (canReuse && preDecoded) {
      for (let i = 0; i < layout.slotCount; i++) {
        decoded.push(preDecoded.stills[i] ?? null);
      }
    } else {
      for (let i = 0; i < layout.slotCount; i++) {
        const shot = shots[i] ?? null;
        if (shot) {
          decoded.push(await loadImageFromBlob(shot.stillBlob));
        } else {
          decoded.push(null);
        }
      }
    }

    const frames: (StripFrameInput | null)[] = decoded.map((img, i) =>
      img
        ? {
            source: img.source,
            width: img.width,
            height: img.height,
            capturedAt: shots[i]?.capturedAt,
            filterId: shots[i]?.filterId,
          }
        : null,
    );

    renderStripToCanvas(canvas, layoutId, frames, options, 1, 0, true, false);
    // Lossless PNG encoding of full print-res strips with detailed phone photos can take 2–5s on mobile
    return await canvasToBlob(canvas, 'image/png', 1, 20_000);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    if (!canReuse) {
      decoded.forEach((d) => d?.cleanup());
    }
  }
}

interface DecodedBurstTimeline {
  totalSteps: number;
  getStepFrames: (stepIndex: number) => (StripFrameInput | null)[];
  cleanup: () => void;
}

/**
 * Decodes (or borrows from PrintDispenser) all burst frames + final high-res still
 * for each slot in the strip so Live Photo playback & GIF/video rendering share a timeline.
 */
async function resolveBurstTimeline(
  shots: (CapturedShot | null)[],
  layoutId: LayoutId,
  preDecoded?: DecodedPreviewStore | null,
): Promise<DecodedBurstTimeline> {
  const layout = LAYOUTS[layoutId];
  const canReuse =
    Boolean(preDecoded) &&
    (preDecoded?.stills.length ?? 0) >= layout.slotCount &&
    (preDecoded?.bursts.length ?? 0) >= layout.slotCount;

  const slotDecodedBursts: DecodedImage[][] = [];
  const slotStills: (DecodedImage | null)[] = [];
  let maxBurstLen = 0;

  if (canReuse && preDecoded) {
    for (let i = 0; i < layout.slotCount; i++) {
      slotStills.push(preDecoded.stills[i] ?? null);
      const b = preDecoded.bursts[i] ?? [];
      slotDecodedBursts.push(b);
      if (b.length > maxBurstLen) maxBurstLen = b.length;
    }
  } else {
    try {
      for (let i = 0; i < layout.slotCount; i++) {
        const shot = shots[i] ?? null;
        if (!shot) {
          slotDecodedBursts.push([]);
          slotStills.push(null);
          continue;
        }

        const still = await loadImageFromBlob(shot.stillBlob);
        slotStills.push(still);

        const burstDecoded: DecodedImage[] = [];
        for (const blob of shot.burstBlobs) {
          burstDecoded.push(await loadImageFromBlob(blob));
        }
        slotDecodedBursts.push(burstDecoded);
        if (burstDecoded.length > maxBurstLen) {
          maxBurstLen = burstDecoded.length;
        }
      }
    } catch (err) {
      slotStills.forEach((s) => s?.cleanup());
      slotDecodedBursts.forEach((arr) => arr.forEach((d) => d.cleanup()));
      throw err;
    }
  }

  // Final step is always the crisp full-resolution still pose
  const totalSteps = Math.max(1, maxBurstLen + 1);

  return {
    totalSteps,
    getStepFrames(stepIndex: number): (StripFrameInput | null)[] {
      const isFinalPose = stepIndex >= totalSteps - 1;
      const frames: (StripFrameInput | null)[] = [];

      for (let i = 0; i < layout.slotCount; i++) {
        const shot = shots[i] ?? null;
        const still = slotStills[i];
        if (!shot || !still) {
          frames.push(null);
          continue;
        }

        const burst = slotDecodedBursts[i];
        if (isFinalPose || burst.length === 0) {
          frames.push({
            source: still.source,
            width: still.width,
            height: still.height,
            capturedAt: shot.capturedAt,
            filterId: shot.filterId,
          });
        } else {
          // Map timeline step proportionally across this slot's captured burst length
          const mappedIdx = Math.min(
            burst.length - 1,
            Math.floor((stepIndex / Math.max(1, totalSteps - 1)) * burst.length),
          );
          const item = burst[mappedIdx];
          frames.push({
            source: item.source,
            width: item.width,
            height: item.height,
            capturedAt: shot.capturedAt,
            filterId: shot.filterId,
          });
        }
      }

      return frames;
    },
    cleanup() {
      if (!canReuse) {
        slotStills.forEach((s) => s?.cleanup());
        slotDecodedBursts.forEach((arr) => arr.forEach((d) => d.cleanup()));
      }
    },
  };
}

/**
 * Exports a universal 100% client-side Animated GIF of the Live Burst photo strip
 * using lazily imported `gifenc`. Works across desktop Chrome/Firefox/Safari, iOS, and Android.
 */
export async function exportAnimatedGif(
  shots: (CapturedShot | null)[],
  layoutId: LayoutId,
  options: CustomizationOptions,
  onProgress?: (progress: ExportProgress) => void,
  preDecoded?: DecodedPreviewStore | null,
): Promise<Blob> {
  await ensureFontsReady();
  await preloadStickers(options.stickers.map((s) => s.stickerId));
  const { GIFEncoder, applyPalette, quantize } = await import('gifenc');
  const geom = getEffectiveLayout(layoutId, options.finish);

  // Crisp GIF target width (~380px for vertical strips, ~480px for grids/polaroid)
  const targetWidth = geom.canvasWidth >= 900 ? 480 : 384;
  const scale = targetWidth / geom.canvasWidth;

  onProgress?.({ phase: 'DECODING LIVE FRAMES', percent: 8 });
  const timeline = await resolveBurstTimeline(shots, layoutId, preDecoded);
  const canvas = document.createElement('canvas');

  try {
    const gif = GIFEncoder();

    for (let step = 0; step < timeline.totalSteps; step++) {
      const isFinalPose = step === timeline.totalSteps - 1;
      const frames = timeline.getStepFrames(step);

      renderStripToCanvas(canvas, layoutId, frames, options, scale, step, true, true);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Unable to read canvas pixel data');

      const { data, width, height } = ctx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      );

      // Quantize each frame cleanly with 256-color palette for rich film tones
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);

      gif.writeFrame(index, width, height, {
        palette,
        delay: isFinalPose ? FINAL_HOLD_MS : BURST_INTERVAL_MS,
        repeat: 0, // loop forever
      });

      const pct = Math.round(12 + ((step + 1) / timeline.totalSteps) * 86);
      onProgress?.({
        phase: `DEVELOPING GIF ${String(step + 1).padStart(2, '0')}/${String(
          timeline.totalSteps,
        ).padStart(2, '0')}`,
        percent: pct,
      });

      await yieldToMain();
    }

    gif.finish();
    const bytes = gif.bytes();
    onProgress?.({ phase: 'COMPLETE', percent: 100 });
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    timeline.cleanup();
  }
}

export function getSupportedVideoMimeType(): {
  mimeType: string;
  extension: 'mp4' | 'webm';
} | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }

  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    } catch {
      // Ignore probe error
    }
  }
  return null;
}

/**
 * Exports a 9:16 (720×1280) vertical Instagram/TikTok Stories-ready motion video
 * featuring the animated photo strip centered on the warm `#F4F1EA` archival studio stage.
 * Uses a SINGLE reusable offscreen strip canvas to keep peak mobile RAM minimal.
 */
export async function exportStoryVideo(
  shots: (CapturedShot | null)[],
  layoutId: LayoutId,
  options: CustomizationOptions,
  onProgress?: (progress: ExportProgress) => void,
  preDecoded?: DecodedPreviewStore | null,
): Promise<VideoExportResult> {
  const codec = getSupportedVideoMimeType();
  if (!codec) {
    throw new Error(
      'This browser does not support video recording. Use the Animated GIF export instead.',
    );
  }

  await ensureFontsReady();
  await preloadStickers(options.stickers.map((s) => s.stickerId));
  const geom = getEffectiveLayout(layoutId, options.finish);

  const storyW = 720;
  const storyH = 1280;

  // Compute crisp centered strip geometry inside 9:16 Stories frame
  const maxStripW = storyW * 0.82;
  const maxStripH = storyH * 0.8;
  const stripScale = Math.min(
    maxStripW / geom.canvasWidth,
    maxStripH / geom.canvasHeight,
  );
  const stripDrawW = Math.round(geom.canvasWidth * stripScale);
  const stripDrawH = Math.round(geom.canvasHeight * stripScale);
  const stripDrawX = Math.round((storyW - stripDrawW) / 2);
  const stripDrawY = Math.round((storyH - stripDrawH) / 2 + 10);

  onProgress?.({ phase: 'PREPARING LIVE FRAMES', percent: 6 });
  const timeline = await resolveBurstTimeline(shots, layoutId, preDecoded);
  const stripCanvas = document.createElement('canvas');
  const stageCanvas = document.createElement('canvas');

  try {
    stageCanvas.width = storyW;
    stageCanvas.height = storyH;
    const stageCtx = stageCanvas.getContext('2d');
    if (!stageCtx) throw new Error('Unable to initialize Stories video canvas');

    const drawStageFrame = (stepIndex: number) => {
      const frames = timeline.getStepFrames(stepIndex);
      renderStripToCanvas(
        stripCanvas,
        layoutId,
        frames,
        options,
        stripScale,
        stepIndex,
        true,
        true,
      );

      // Warm archival studio paper backdrop
      stageCtx.fillStyle = '#F4F1EA';
      stageCtx.fillRect(0, 0, storyW, storyH);

      // Subtle architectural hairline studio frame
      stageCtx.strokeStyle = '#D6D0C4';
      stageCtx.lineWidth = 2;
      stageCtx.strokeRect(24, 24, storyW - 48, storyH - 48);

      // Top studio registration header
      stageCtx.fillStyle = '#6E6A63';
      stageCtx.font = '500 15px "IBM Plex Mono", monospace';
      stageCtx.textAlign = 'left';
      stageCtx.textBaseline = 'middle';
      stageCtx.fillText('KOMA BOOTH · 35MM LIVE', 48, 56);

      stageCtx.fillStyle = '#181715';
      stageCtx.textAlign = 'right';
      stageCtx.fillText('LIVE', storyW - 48, 56);

      // Soft editorial paper lift shadow behind strip
      stageCtx.save();
      stageCtx.shadowColor = 'rgba(24, 23, 21, 0.24)';
      stageCtx.shadowBlur = 32;
      stageCtx.shadowOffsetY = 14;
      stageCtx.drawImage(
        stripCanvas,
        stripDrawX,
        stripDrawY,
        stripDrawW,
        stripDrawH,
      );
      stageCtx.restore();

      // Subtle bottom studio footer stamp
      stageCtx.fillStyle = '#6E6A63';
      stageCtx.font = '500 13px "IBM Plex Mono", monospace';
      stageCtx.textAlign = 'center';
      stageCtx.textBaseline = 'middle';
      stageCtx.fillText(
        'PROCESSED LOCALLY · KOMA-BOOTH',
        storyW / 2,
        storyH - 48,
      );
    };

    // Draw initial frame before starting captureStream
    drawStageFrame(0);
    await yieldToMain();

    const stream = stageCanvas.captureStream(30);
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: codec.mimeType,
      videoBitsPerSecond: 4_500_000,
    });

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onerror = () => {
        reject(new Error('Video recording interrupted'));
      };
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: codec.mimeType }));
      };
    });

    recorder.start();

    const loops = 2;
    const totalFramesToPlay = loops * timeline.totalSteps;
    let played = 0;

    for (let loop = 0; loop < loops; loop++) {
      for (let step = 0; step < timeline.totalSteps; step++) {
        drawStageFrame(step);
        played++;
        const isFinalPose = step === timeline.totalSteps - 1;
        const pct = Math.round(18 + (played / totalFramesToPlay) * 79);
        onProgress?.({
          phase: `RECORDING STORY ${loop + 1}/${loops}`,
          percent: Math.min(98, pct),
        });
        await waitMs(isFinalPose ? FINAL_HOLD_MS : BURST_INTERVAL_MS);
      }
    }

    recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
    const blob = await stopped;
    onProgress?.({ phase: 'COMPLETE', percent: 100 });

    return {
      blob,
      extension: codec.extension,
      mimeType: codec.mimeType,
    };
  } finally {
    timeline.cleanup();
    stripCanvas.width = 0;
    stripCanvas.height = 0;
    stageCanvas.width = 0;
    stageCanvas.height = 0;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function canNativeShareFiles(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  );
}

export async function shareFileNative(
  blob: Blob,
  filename: string,
  title: string,
): Promise<boolean> {
  if (!canNativeShareFiles()) return false;
  const file = new File([blob], filename, { type: blob.type });
  if (!navigator.canShare({ files: [file] })) return false;
  await navigator.share({
    title,
    files: [file],
  });
  return true;
}
