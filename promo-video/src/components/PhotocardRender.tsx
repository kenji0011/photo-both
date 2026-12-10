import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { getEffectiveLayout } from '../../../src/lib/layouts';
import { renderStripToCanvas, type StripFrameInput } from '../../../src/lib/stripRenderer';
import type {
  CustomizationOptions,
  FilterId,
  LayoutId,
  PaperFinishId,
  PlacedSticker,
  StampId,
} from '../../../src/types/booth';
import { ensureStudioFontsReady } from '../fonts';
import { resolveSampleSrc } from '../sampleAssets';

export interface PhotocardRenderProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  /** Keys matching SAMPLE_ASSETS, e.g. 'sample/pose-1.jpg' */
  photoPaths: string[];
  /** Optional vertical focal position (0 = top, 0.5 = center, 1 = bottom) per portrait */
  photoFocusY?: number[];
  /** Optional per-frame film stock overrides (falls back to filterId) */
  frameFilters?: FilterId[];
  filterId?: FilterId;
  applyFilterToAll?: boolean;
  caption?: string;
  showDateStamp?: boolean;
  dateStyle?: 'quartz' | 'mono';
  showFrameNumbers?: boolean;
  filmGrain?: boolean;
  lightDust?: boolean;
  stamps?: StampId[];
  stickers?: PlacedSticker[];
  scale?: number;
  width: number;
  /** Optional max height clamp — automatically shrinks width proportionally for tall themes like Cinema Ticket */
  maxHeight?: number;
  style?: React.CSSProperties;
  alt?: string;
  /** Optional fixed capture timestamp so date stamps stay deterministic across renders */
  timestampMs?: number;
}

const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();
const renderedStripCache = new Map<string, string>();

// Fixed deterministic studio session date ('26 12 10)
const DEFAULT_SESSION_TS = new Date(2026, 11, 10, 15, 30, 0).getTime();

function loadImageCached(publicRelPath: string): Promise<HTMLImageElement> {
  const cached = imagePromiseCache.get(publicRelPath);
  if (cached) return cached;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imagePromiseCache.delete(publicRelPath);
      reject(err);
    };
    img.src = resolveSampleSrc(publicRelPath);
  });
  imagePromiseCache.set(publicRelPath, p);
  return p;
}

/**
 * Pre-crops a tall vertical portrait vertically around `focusY` (0 = top, 0.5 = center)
 * into a balanced portrait frame so `stripRenderer`'s centered cover crop keeps faces dead-center.
 */
function cropSourceWithFocusY(
  img: HTMLImageElement,
  targetAspect: number,
  focusY: number,
): HTMLCanvasElement {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const srcAspect = iw / ih;

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (srcAspect < targetAspect) {
    // Source is taller than slot — slide vertical crop window cleanly using focusY
    sh = iw / targetAspect;
    const maxSy = Math.max(0, ih - sh);
    sy = Math.max(0, Math.min(maxSy, maxSy * focusY));
  } else if (srcAspect > targetAspect) {
    sw = ih * targetAspect;
    sx = (iw - sw) / 2;
  }

  const out = document.createElement('canvas');
  out.width = Math.round(sw);
  out.height = Math.round(sh);
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, out.width, out.height);
  }
  return out;
}

/**
 * Renders an authentic KOMA Booth photocard directly via KOMA Booth's real
 * `renderStripToCanvas` engine (including all 19 studio/collector themes,
 * perforated Cinema Ticket edges, serrated Café Memo receipts, wax seals,
 * 35mm sprockets, film stocks, analog date stamps, grain, and stickers),
 * caching each unique configuration as a crisp retina PNG data URL.
 */
export const PhotocardRender: React.FC<PhotocardRenderProps> = ({
  layoutId,
  finishId,
  photoPaths,
  photoFocusY,
  frameFilters,
  filterId = 'raw',
  applyFilterToAll = false,
  caption = '',
  showDateStamp = true,
  dateStyle = 'quartz',
  showFrameNumbers = true,
  filmGrain = true,
  lightDust = false,
  stamps = [],
  stickers = [],
  scale = 1,
  width,
  maxHeight,
  style,
  alt = 'KOMA Booth photocard',
  timestampMs = DEFAULT_SESSION_TS,
}) => {
  const geom = getEffectiveLayout(layoutId, finishId);
  let displayWidth = width;
  let displayHeight = Math.round((displayWidth * geom.canvasHeight) / geom.canvasWidth);
  if (maxHeight && displayHeight > maxHeight) {
    displayHeight = maxHeight;
    displayWidth = Math.round((displayHeight * geom.canvasWidth) / geom.canvasHeight);
  }

  const cacheKey = useMemo(
    () =>
      JSON.stringify({
        layoutId,
        finishId,
        photoPaths,
        photoFocusY,
        frameFilters,
        filterId,
        applyFilterToAll,
        caption,
        showDateStamp,
        dateStyle,
        showFrameNumbers,
        filmGrain,
        lightDust,
        stamps,
        stickers,
        scale,
        timestampMs,
      }),
    [
      layoutId,
      finishId,
      photoPaths,
      photoFocusY,
      frameFilters,
      filterId,
      applyFilterToAll,
      caption,
      showDateStamp,
      dateStyle,
      showFrameNumbers,
      filmGrain,
      lightDust,
      stamps,
      stickers,
      scale,
      timestampMs,
    ],
  );

  const [dataUrl, setDataUrl] = useState<string | null>(
    () => renderedStripCache.get(cacheKey) ?? null,
  );

  useEffect(() => {
    const existing = renderedStripCache.get(cacheKey);
    if (existing) {
      setDataUrl(existing);
      return;
    }

    const handle = delayRender(`PhotocardRender:${finishId}:${layoutId}`);
    let cancelled = false;

    (async () => {
      try {
        await ensureStudioFontsReady();
        const imgs = await Promise.all(photoPaths.map(loadImageCached));
        if (cancelled) return;

        const slotAspect = geom.slots[0]
          ? geom.slots[0].width / geom.slots[0].height
          : 4 / 3;

        const frames: StripFrameInput[] = imgs.map((img, i) => {
          const fy = photoFocusY?.[i];
          if (typeof fy === 'number') {
            const cropped = cropSourceWithFocusY(img, slotAspect, fy);
            return {
              source: cropped,
              width: cropped.width,
              height: cropped.height,
              capturedAt: timestampMs,
              filterId: frameFilters?.[i] ?? filterId,
            };
          }
          return {
            source: img,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            capturedAt: timestampMs,
            filterId: frameFilters?.[i] ?? filterId,
          };
        });

        const options: CustomizationOptions = {
          finish: finishId,
          filter: filterId,
          applyFilterToAll,
          caption,
          showDateStamp,
          dateStyle,
          showFrameNumbers,
          filmGrain,
          lightDust,
          stamps,
          stickers,
        };

        const canvas = document.createElement('canvas');
        renderStripToCanvas(canvas, layoutId, frames, options, scale, 0, true);
        const url = canvas.toDataURL('image/png');
        renderedStripCache.set(cacheKey, url);
        if (!cancelled) {
          setDataUrl(url);
        }
      } catch (err) {
        console.error('[PhotocardRender] failed:', err);
      } finally {
        continueRender(handle);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    cacheKey,
    geom.slots,
    layoutId,
    finishId,
    photoPaths,
    photoFocusY,
    frameFilters,
    filterId,
    applyFilterToAll,
    caption,
    showDateStamp,
    dateStyle,
    showFrameNumbers,
    filmGrain,
    lightDust,
    stamps,
    stickers,
    scale,
    timestampMs,
  ]);

  return (
    <div
      style={{
        width: displayWidth,
        height: displayHeight,
        position: 'relative',
        borderRadius: 3,
        boxShadow:
          '0 1px 2px rgba(24, 23, 21, 0.08), 0 18px 36px -14px rgba(24, 23, 21, 0.28), 0 4px 12px -4px rgba(24, 23, 21, 0.14)',
        overflow: 'hidden',
        ...style,
      }}
    >
      {dataUrl && (
        <img
          src={dataUrl}
          alt={alt}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            objectFit: 'contain',
          }}
        />
      )}
    </div>
  );
};
