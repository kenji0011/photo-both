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
  'kodak-portra': {
    id: 'kodak-portra',
    label: 'PORTRA 400',
    code: '400',
    description: 'Creamy editorial portrait skin tones with warm lifted shadows',
    cssFilter: 'contrast(0.96) saturate(1.06) brightness(1.04) sepia(0.1)',
    previewTint: 'rgba(242, 206, 174, 0.09)',
    inherentGrain: 6,
  },
  'tokyo-mint': {
    id: 'tokyo-mint',
    label: 'TOKYO MINT',
    code: '200',
    description: 'Clean cool porcelain highlights with airy Japanese magazine mint',
    cssFilter: 'brightness(1.07) contrast(0.94) saturate(0.96) hue-rotate(8deg)',
    previewTint: 'rgba(164, 224, 218, 0.11)',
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
  'velvia-vivid': {
    id: 'velvia-vivid',
    label: 'VELVIA 50',
    code: '50',
    description: 'Lush positive slide-film color saturation with punchy crisp depth',
    cssFilter: 'contrast(1.18) saturate(1.34) brightness(1.01)',
    previewTint: 'rgba(255, 198, 224, 0.05)',
    inherentGrain: 4,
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
  'amber-sunset': {
    id: 'amber-sunset',
    label: 'GOLDEN HOUR',
    code: '160',
    description: 'Sun-drenched honey-amber warmth with soft romantic sunset glow',
    cssFilter: 'contrast(1.04) saturate(1.22) sepia(0.28) brightness(1.05)',
    previewTint: 'rgba(255, 166, 94, 0.13)',
    inherentGrain: 7,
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
  'tri-x-noir': {
    id: 'tri-x-noir',
    label: 'TRI-X NOIR',
    code: '1600',
    description: 'Dramatic high-ISO silver-screen monochrome with deep ink shadows',
    cssFilter: 'grayscale(1) contrast(1.42) brightness(0.95)',
    inherentGrain: 17,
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
  'kodak-portra',
  'tokyo-mint',
  'cam-1998',
  'fuji-pro',
  'cinestill-800t',
  'velvia-vivid',
  'peach-milk',
  'amber-sunset',
  'sepia-noir',
  'tri-x-noir',
  'y2k-digicam',
];

// Precomputed 256-entry luminance lookup tables for monochrome/sepia filters
const ILFORD_BW_LUT = new Uint8Array(256);
const TRIX_BW_LUT = new Uint8Array(256);
const SEPIA_R_LUT = new Uint8Array(256);
const SEPIA_G_LUT = new Uint8Array(256);
const SEPIA_B_LUT = new Uint8Array(256);

for (let i = 0; i < 256; i++) {
  let bw = (i - 128) * 1.24 + 131;
  if (bw < 32) bw *= 0.92;
  ILFORD_BW_LUT[i] = bw < 0 ? 0 : bw > 255 ? 255 : Math.round(bw);

  let trix = (i - 128) * 1.44 + 121;
  if (trix < 48) trix *= 0.84;
  if (trix > 215) trix = 215 + (trix - 215) * 1.12;
  TRIX_BW_LUT[i] = trix < 0 ? 0 : trix > 255 ? 255 : Math.round(trix);

  const sLum = ((i - 128) * 1.16 + 127) * 0.94 + 10;
  const sr = sLum * 1.08 + 7;
  const sg = sLum * 0.98 + 2;
  const sb = sLum * 0.82 - 4;
  SEPIA_R_LUT[i] = sr < 0 ? 0 : sr > 255 ? 255 : Math.round(sr);
  SEPIA_G_LUT[i] = sg < 0 ? 0 : sg > 255 ? 255 : Math.round(sg);
  SEPIA_B_LUT[i] = sb < 0 ? 0 : sb > 255 ? 255 : Math.round(sb);
}

/**
 * Pixel-accurate cross-browser film filter processor operating directly on Canvas ImageData.
 * Dispatches filter loops outside the per-pixel pass, uses precomputed LUTs for monochrome
 * stocks, and inlines an allocation-free integer PRNG for organic analog film grain.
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
  const len = data.length;
  const hasGrain = grainStrength > 0;
  const halfGrain = grainStrength * 0.5;
  // Fast integer xorshift32 seed (must be non-zero)
  let s = ((grainSeed | 0) ^ 0x9e3779b9) >>> 0;
  if (s === 0) s = 0x6d2b79f5;
  // Multiply top 32-bit unsigned int by INV_U32 * grainStrength directly
  const grainScale = grainStrength * (1 / 4294967296);

  switch (filterId) {
    case 'raw': {
      for (let i = 0; i < len; i += 4) {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        const n = (s >>> 0) * grainScale - halfGrain;
        data[i] += n;
        data[i + 1] += n;
        data[i + 2] += n;
      }
      break;
    }

    case 'ilford-bw': {
      if (hasGrain) {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = Math.round((s >>> 0) * grainScale - halfGrain);
          const v = ILFORD_BW_LUT[lumIdx] + n;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      } else {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          const v = ILFORD_BW_LUT[lumIdx];
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      }
      break;
    }

    case 'sepia-noir': {
      if (hasGrain) {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          data[i] = SEPIA_R_LUT[lumIdx] + n;
          data[i + 1] = SEPIA_G_LUT[lumIdx] + n;
          data[i + 2] = SEPIA_B_LUT[lumIdx] + n;
        }
      } else {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          data[i] = SEPIA_R_LUT[lumIdx];
          data[i + 1] = SEPIA_G_LUT[lumIdx];
          data[i + 2] = SEPIA_B_LUT[lumIdx];
        }
      }
      break;
    }

    case 'kodak-gold': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.13 - 128) * 1.06 + 141;
        let g = (lum + (g0 - lum) * 1.1 - 128) * 1.05 + 133;
        let b = (lum + (b0 - lum) * 1.05 - 128) * 1.02 + 115;
        if (lum < 80) {
          const lift = (80 - lum) * 0.1;
          r += lift * 1.1;
          g += lift * 0.7;
          b += lift * 0.2;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'seoul-soft': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 0.92 - 128) * 0.91 + 145;
        let g = (lum + (g0 - lum) * 0.92 - 128) * 0.91 + 140;
        let b = (lum + (b0 - lum) * 0.91 - 128) * 0.9 + 138;
        if (lum < 110) {
          const boost = (110 - lum) * 0.12;
          r += boost;
          g += boost * 0.95;
          b += boost * 0.95;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'cam-1998': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 0.87 - 128) * 1.12 + 127;
        let g = (lum + (g0 - lum) * 0.9 - 128) * 1.12 + 129;
        let b = (lum + (b0 - lum) * 0.92 - 128) * 1.1 + 131;
        if (lum < 145) {
          const shadowFactor = 1 - lum / 145;
          r += shadowFactor * 7;
          g += shadowFactor * 16;
          b += shadowFactor * 20;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'fuji-pro': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.07 - 128) * 1.05 + 130;
        let g = (lum + (g0 - lum) * 1.1 - 128) * 1.06 + 133;
        let b = (lum + (b0 - lum) * 1.06 - 128) * 1.04 + 131;
        if (lum < 130) {
          const shadow = 1 - lum / 130;
          g += shadow * 11;
          b += shadow * 8;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'cinestill-800t': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.12 - 128) * 1.16 + 124;
        let g = (lum + (g0 - lum) * 1.08 - 128) * 1.15 + 126;
        let b = (lum + (b0 - lum) * 1.14 - 128) * 1.14 + 130;
        if (lum < 140) {
          const shadow = 1 - lum / 140;
          r -= shadow * 8;
          g += shadow * 10;
          b += shadow * 18;
        }
        if (lum > 165) {
          const hi = (lum - 165) / 90;
          r += hi * 16;
          g += hi * 4;
          b -= hi * 6;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'peach-milk': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 0.96 - 128) * 0.89 + 155;
        let g = (lum + (g0 - lum) * 0.93 - 128) * 0.89 + 140;
        let b = (lum + (b0 - lum) * 0.9 - 128) * 0.88 + 132;
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'y2k-digicam': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.16 - 128) * 1.2 + 132;
        let g = (lum + (g0 - lum) * 1.15 - 128) * 1.2 + 133;
        let b = (lum + (b0 - lum) * 1.18 - 128) * 1.21 + 136;
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'kodak-portra': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.05 - 128) * 0.96 + 140;
        let g = (lum + (g0 - lum) * 1.03 - 128) * 0.96 + 135;
        let b = (lum + (b0 - lum) * 0.98 - 128) * 0.94 + 126;
        if (lum < 95) {
          const lift = (95 - lum) * 0.12;
          r += lift * 1.05;
          g += lift * 0.92;
          b += lift * 0.78;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'tokyo-mint': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 0.93 - 128) * 0.93 + 135;
        let g = (lum + (g0 - lum) * 0.97 - 128) * 0.95 + 143;
        let b = (lum + (b0 - lum) * 0.99 - 128) * 0.95 + 145;
        if (lum < 115) {
          const lift = (115 - lum) * 0.11;
          r += lift * 0.7;
          g += lift * 1.1;
          b += lift * 1.15;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'velvia-vivid': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.32 - 128) * 1.16 + 131;
        let g = (lum + (g0 - lum) * 1.3 - 128) * 1.15 + 129;
        let b = (lum + (b0 - lum) * 1.34 - 128) * 1.16 + 131;
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'amber-sunset': {
      for (let i = 0; i < len; i += 4) {
        const r0 = data[i];
        const g0 = data[i + 1];
        const b0 = data[i + 2];
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        let r = (lum + (r0 - lum) * 1.2 - 128) * 1.04 + 150;
        let g = (lum + (g0 - lum) * 1.12 - 128) * 1.03 + 136;
        let b = (lum + (b0 - lum) * 0.96 - 128) * 0.99 + 109;
        if (lum > 140) {
          const glow = (lum - 140) / 115;
          r += glow * 14;
          g += glow * 7;
          b -= glow * 6;
        }
        if (hasGrain) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = (s >>> 0) * grainScale - halfGrain;
          r += n;
          g += n;
          b += n;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      break;
    }

    case 'tri-x-noir': {
      if (hasGrain) {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          const n = Math.round((s >>> 0) * grainScale - halfGrain);
          const v = TRIX_BW_LUT[lumIdx] + n;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      } else {
        for (let i = 0; i < len; i += 4) {
          const lumIdx = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
          const v = TRIX_BW_LUT[lumIdx];
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      }
      break;
    }
  }

  ctx.putImageData(imageData, rx, ry);
}
