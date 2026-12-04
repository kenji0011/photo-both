import type { FilterId } from '../types/booth';

export interface FilmFilterPreset {
  id: FilterId;
  label: string;
  code: string;
  description: string;
  /** CSS filter applied to live viewfinder `<video>` preview */
  cssFilter: string;
  /** Optional subtle color wash blended over the live preview to match Canvas pixel grading */
  previewTint?: string;
  /** Intrinsic analog grain intensity when filter is selected */
  inherentGrain: number;
}

export const FILM_FILTERS: Record<FilterId, FilmFilterPreset> = {
  raw: {
    id: 'raw',
    label: 'RAW',
    code: '00',
    description: 'Clean natural digital sensor',
    cssFilter: 'none',
    inherentGrain: 0,
  },
  'ilford-bw': {
    id: 'ilford-bw',
    label: 'ILFORD B&W',
    code: '400',
    description: 'High-contrast monochrome + silver grain',
    cssFilter: 'grayscale(1) contrast(1.24) brightness(1.02)',
    inherentGrain: 13,
  },
  'kodak-gold': {
    id: 'kodak-gold',
    label: 'KODAK GOLD',
    code: '200',
    description: 'Warm golden highlights, soft shadows',
    cssFilter: 'contrast(1.06) saturate(1.14) sepia(0.18) brightness(1.03)',
    previewTint: 'rgba(244, 188, 92, 0.07)',
    inherentGrain: 8,
  },
  'seoul-soft': {
    id: 'seoul-soft',
    label: 'SEOUL SOFT',
    code: '160',
    description: 'Brightened airy pastel skin tones',
    cssFilter: 'brightness(1.09) contrast(0.92) saturate(0.93) sepia(0.06)',
    previewTint: 'rgba(255, 232, 224, 0.08)',
    inherentGrain: 5,
  },
  'cam-1998': {
    id: 'cam-1998',
    label: '1998 CAM',
    code: '800',
    description: 'Cool cyan shadow fade, vintage contrast',
    cssFilter: 'contrast(1.13) saturate(0.88) brightness(0.99) hue-rotate(-5deg)',
    previewTint: 'rgba(42, 134, 146, 0.08)',
    inherentGrain: 12,
  },
};

export const FILTER_ORDER: FilterId[] = [
  'raw',
  'ilford-bw',
  'kodak-gold',
  'seoul-soft',
  'cam-1998',
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/** Fast deterministic pseudo-random generator for stable grain per frame */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pixel-accurate cross-browser film filter processor operating directly on Canvas ImageData.
 * Guarantees identical output on iOS Safari, Android Chrome, Firefox, and Desktop without
 * relying on browser-inconsistent `ctx.filter` behavior.
 */
export function applyFilmFilterToRegion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  filterId: FilterId,
  extraGrain = false,
  grainSeed = 42,
): void {
  const rx = Math.max(0, Math.round(x));
  const ry = Math.max(0, Math.round(y));
  const rw = Math.round(width);
  const rh = Math.round(height);
  if (rw <= 0 || rh <= 0) return;

  const preset = FILM_FILTERS[filterId];
  const grainStrength = preset.inherentGrain + (extraGrain ? 11 : 0);

  if (filterId === 'raw' && grainStrength === 0) {
    return;
  }

  const imageData = ctx.getImageData(rx, ry, rw, rh);
  const data = imageData.data;
  const rand = grainStrength > 0 ? mulberry32(grainSeed) : null;
  const halfGrain = grainStrength * 0.5;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (filterId === 'ilford-bw') {
      // Perceptual silver-halide monochrome + punchy S-curve contrast
      let lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lum = (lum - 128) * 1.24 + 131;
      // Subtle highlight roll-off and rich shadow depth
      if (lum < 32) lum *= 0.92;
      r = lum;
      g = lum;
      b = lum;
    } else if (filterId === 'kodak-gold') {
      // Warm golden film stock with lifted warm blacks and amber highlights
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Slight saturation boost
      r = lum + (r - lum) * 1.13;
      g = lum + (g - lum) * 1.1;
      b = lum + (b - lum) * 1.05;
      // Gentle S-contrast + warm Kodak matrix
      r = (r - 128) * 1.06 + 132 + 9;
      g = (g - 128) * 1.05 + 130 + 3;
      b = (b - 128) * 1.02 + 126 - 11;
      // Warm shadow lift
      if (lum < 80) {
        const lift = (80 - lum) * 0.1;
        r += lift * 1.1;
        g += lift * 0.7;
        b += lift * 0.2;
      }
    } else if (filterId === 'seoul-soft') {
      // Brightened airy Seoul studio skin tones, soft pastel contrast
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.92;
      g = lum + (g - lum) * 0.92;
      b = lum + (b - lum) * 0.91;
      // Soft midtone lift + airy highlight glow
      r = (r - 128) * 0.91 + 141 + 4;
      g = (g - 128) * 0.91 + 139 + 1;
      b = (b - 128) * 0.9 + 138;
      // Lift shadows softly so faces stay luminous
      if (lum < 110) {
        const boost = (110 - lum) * 0.12;
        r += boost;
        g += boost * 0.95;
        b += boost * 0.95;
      }
    } else if (filterId === 'cam-1998') {
      // Cool cyan shadow fade + 1998 disposable cam contrast
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.87;
      g = lum + (g - lum) * 0.9;
      b = lum + (b - lum) * 0.92;
      r = (r - 128) * 1.12 + 127;
      g = (g - 128) * 1.12 + 129;
      b = (b - 128) * 1.1 + 131;
      // Classic faded matte cyan shadow floor
      const shadowFactor = Math.max(0, 1 - lum / 145);
      r += shadowFactor * 7;
      g += shadowFactor * 16;
      b += shadowFactor * 20;
    }

    if (rand) {
      const noise = rand() * grainStrength - halfGrain;
      r += noise;
      g += noise;
      b += noise;
    }

    data[i] = clamp255(r);
    data[i + 1] = clamp255(g);
    data[i + 2] = clamp255(b);
  }

  ctx.putImageData(imageData, rx, ry);
}
