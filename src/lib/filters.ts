import type { FilterId } from '../types/booth';

export interface FilmFilterPreset {
  id: FilterId;
  label: string;
  code: string;
  description: string;
  /** CSS filter applied to live viewfinder `<video>` preview */
  cssFilter: string;
  /** Optional subtle color wash blended over live preview to match Canvas pixel grading */
  previewTint?: string;
  /** Intrinsic analog grain intensity when filter is selected */
  inherentGrain: number;
}

export const FILM_FILTERS: Record<FilterId, FilmFilterPreset> = {
  raw: {
    id: 'raw',
    label: 'RAW',
    code: '00',
    description: 'Clean natural digital sensor with zero color shift',
    cssFilter: 'none',
    inherentGrain: 0,
  },
  'ilford-bw': {
    id: 'ilford-bw',
    label: 'ILFORD B&W',
    code: '400',
    description: 'High-contrast monochrome with crisp silver-halide grain',
    cssFilter: 'grayscale(1) contrast(1.24) brightness(1.02)',
    inherentGrain: 13,
  },
  'kodak-gold': {
    id: 'kodak-gold',
    label: 'KODAK GOLD',
    code: '200',
    description: 'Warm golden highlights and soft amber shadows',
    cssFilter: 'contrast(1.06) saturate(1.14) sepia(0.18) brightness(1.03)',
    previewTint: 'rgba(244, 188, 92, 0.08)',
    inherentGrain: 8,
  },
  'seoul-soft': {
    id: 'seoul-soft',
    label: 'SEOUL SOFT',
    code: '160',
    description: 'Brightened airy pastel skin tones with lifted shadows',
    cssFilter: 'brightness(1.09) contrast(0.92) saturate(0.93) sepia(0.06)',
    previewTint: 'rgba(255, 232, 224, 0.08)',
    inherentGrain: 5,
  },
  'cam-1998': {
    id: 'cam-1998',
    label: '1998 CAM',
    code: '800',
    description: 'Cool cyan shadow fade and nostalgic disposable-cam contrast',
    cssFilter: 'contrast(1.13) saturate(0.88) brightness(0.99) hue-rotate(-5deg)',
    previewTint: 'rgba(42, 134, 146, 0.09)',
    inherentGrain: 12,
  },
  'fuji-pro': {
    id: 'fuji-pro',
    label: 'FUJI PRO',
    code: '400H',
    description: 'Crisp emerald shadows and clean Japanese daylight skin tones',
    cssFilter: 'contrast(1.05) saturate(1.08) brightness(1.03) hue-rotate(4deg)',
    previewTint: 'rgba(84, 168, 132, 0.07)',
    inherentGrain: 7,
  },
  'cinestill-800t': {
    id: 'cinestill-800t',
    label: 'CINESTILL',
    code: '800T',
    description: 'Moody tungsten night-cinema teal shadows & warm highlight glow',
    cssFilter: 'contrast(1.18) saturate(1.12) brightness(0.97) hue-rotate(-9deg)',
    previewTint: 'rgba(34, 110, 148, 0.11)',
    inherentGrain: 11,
  },
  'peach-milk': {
    id: 'peach-milk',
    label: 'PEACH MILK',
    code: '100',
    description: 'Dreamy rose-peach pastel wash with creamy soft glow',
    cssFilter: 'brightness(1.08) contrast(0.9) saturate(1.06) sepia(0.14)',
    previewTint: 'rgba(246, 178, 168, 0.11)',
    inherentGrain: 4,
  },
  'sepia-noir': {
    id: 'sepia-noir',
    label: 'SEPIA NOIR',
    code: '125',
    description: 'Warm espresso antique monochrome with velvety matte blacks',
    cssFilter: 'grayscale(1) sepia(0.42) contrast(1.16) brightness(0.98)',
    previewTint: 'rgba(130, 88, 52, 0.09)',
    inherentGrain: 11,
  },
  'y2k-digicam': {
    id: 'y2k-digicam',
    label: 'Y2K DIGI',
    code: '02',
    description: 'Punchy early-2000s flash digicam contrast and crisp cool highlights',
    cssFilter: 'contrast(1.22) saturate(1.16) brightness(1.05)',
    previewTint: 'rgba(195, 218, 245, 0.07)',
    inherentGrain: 6,
  },
};

export const FILTER_ORDER: FilterId[] = [
  'raw',
  'ilford-bw',
  'kodak-gold',
  'seoul-soft',
  'cam-1998',
  'fuji-pro',
  'cinestill-800t',
  'peach-milk',
  'sepia-noir',
  'y2k-digicam',
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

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
 * Guarantees identical color grading across iOS Safari, Android Chrome, Firefox, and Desktop.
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
      let lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lum = (lum - 128) * 1.24 + 131;
      if (lum < 32) lum *= 0.92;
      r = lum;
      g = lum;
      b = lum;
    } else if (filterId === 'kodak-gold') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 1.13;
      g = lum + (g - lum) * 1.1;
      b = lum + (b - lum) * 1.05;
      r = (r - 128) * 1.06 + 132 + 9;
      g = (g - 128) * 1.05 + 130 + 3;
      b = (b - 128) * 1.02 + 126 - 11;
      if (lum < 80) {
        const lift = (80 - lum) * 0.1;
        r += lift * 1.1;
        g += lift * 0.7;
        b += lift * 0.2;
      }
    } else if (filterId === 'seoul-soft') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.92;
      g = lum + (g - lum) * 0.92;
      b = lum + (b - lum) * 0.91;
      r = (r - 128) * 0.91 + 141 + 4;
      g = (g - 128) * 0.91 + 139 + 1;
      b = (b - 128) * 0.9 + 138;
      if (lum < 110) {
        const boost = (110 - lum) * 0.12;
        r += boost;
        g += boost * 0.95;
        b += boost * 0.95;
      }
    } else if (filterId === 'cam-1998') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.87;
      g = lum + (g - lum) * 0.9;
      b = lum + (b - lum) * 0.92;
      r = (r - 128) * 1.12 + 127;
      g = (g - 128) * 1.12 + 129;
      b = (b - 128) * 1.1 + 131;
      const shadowFactor = Math.max(0, 1 - lum / 145);
      r += shadowFactor * 7;
      g += shadowFactor * 16;
      b += shadowFactor * 20;
    } else if (filterId === 'fuji-pro') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 1.07;
      g = lum + (g - lum) * 1.1;
      b = lum + (b - lum) * 1.06;
      r = (r - 128) * 1.05 + 130;
      g = (g - 128) * 1.06 + 133;
      b = (b - 128) * 1.04 + 131;
      const shadow = Math.max(0, 1 - lum / 130);
      g += shadow * 11;
      b += shadow * 8;
    } else if (filterId === 'cinestill-800t') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 1.12;
      g = lum + (g - lum) * 1.08;
      b = lum + (b - lum) * 1.14;
      r = (r - 128) * 1.16 + 124;
      g = (g - 128) * 1.15 + 126;
      b = (b - 128) * 1.14 + 130;
      // Teal tungsten shadows + warm amber highlight halation hint
      const shadow = Math.max(0, 1 - lum / 140);
      const hi = Math.max(0, (lum - 165) / 90);
      r += hi * 16 - shadow * 8;
      g += shadow * 10 + hi * 4;
      b += shadow * 18 - hi * 6;
    } else if (filterId === 'peach-milk') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.96;
      g = lum + (g - lum) * 0.93;
      b = lum + (b - lum) * 0.9;
      r = (r - 128) * 0.89 + 145 + 10;
      g = (g - 128) * 0.89 + 138 + 2;
      b = (b - 128) * 0.88 + 136 - 4;
    } else if (filterId === 'sepia-noir') {
      let lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lum = (lum - 128) * 1.16 + 127;
      // Velvety matte shadow floor
      lum = lum * 0.94 + 10;
      r = lum * 1.08 + 7;
      g = lum * 0.98 + 2;
      b = lum * 0.82 - 4;
    } else if (filterId === 'y2k-digicam') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 1.16;
      g = lum + (g - lum) * 1.15;
      b = lum + (b - lum) * 1.18;
      r = (r - 128) * 1.2 + 132;
      g = (g - 128) * 1.2 + 133;
      b = (b - 128) * 1.21 + 136;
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
