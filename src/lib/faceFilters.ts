import type { FaceFilterId } from '../types/booth';
import {
  extractTrackedFacePose,
  type NormalizedPoint,
  type TrackedFacePose,
} from './faceTracker';

export interface FaceFilterPreset {
  id: FaceFilterId;
  label: string;
  description: string;
  accentHex: string;
  /** True for our flagship Three.js 3D WebGL AR filters with head occlusion & expression triggers */
  is3D?: boolean;
  /** Compact inline SVG icon inside `-20 -20 40 40` for the viewfinder AR picker */
  iconSvg: string;
}

export const FACE_FILTERS: Record<FaceFilterId, FaceFilterPreset> = {
  none: {
    id: 'none',
    label: 'Off',
    description: 'No live face filter',
    accentHex: '#A6A096',
    iconSvg:
      '<circle cx="0" cy="0" r="12" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="-8.5" y1="-8.5" x2="8.5" y2="8.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  },
  puppy: {
    id: 'puppy',
    label: 'Puppy',
    description: 'Floppy ears, glossy nose & tongue when you open your mouth',
    accentHex: '#C8925C',
    iconSvg:
      '<ellipse cx="-11" cy="-2" rx="5" ry="10" fill="#A66D3F" transform="rotate(14 -11 -2)"/><ellipse cx="11" cy="-2" rx="5" ry="10" fill="#A66D3F" transform="rotate(-14 11 -2)"/><circle cx="0" cy="0" r="9.5" fill="#E8C69F"/><ellipse cx="0" cy="2" rx="3.4" ry="2.4" fill="#2A1C12"/><path d="M-2.2 6 Q0 12 2.2 6 Z" fill="#F08398"/>',
  },
  kitty: {
    id: 'kitty',
    label: 'Kitty',
    description: 'Pointed cat ears, pink button nose & delicate whiskers',
    accentHex: '#F2B1C0',
    iconSvg:
      '<path d="M-11 -2 L-13 -14 L-3 -9 Z" fill="#FAF8F2"/><path d="M11 -2 L13 -14 L3 -9 Z" fill="#FAF8F2"/><path d="M-10 -4 L-11 -11 L-5 -8 Z" fill="#F29EB2"/><path d="M10 -4 L11 -11 L5 -8 Z" fill="#F29EB2"/><circle cx="0" cy="2" r="9" fill="#FAF8F2"/><polygon points="0,4 -2.5,1 2.5,1" fill="#E67A92"/><path d="M-14 2 L-8 3 M-14 6 L-8 5 M14 2 L8 3 M14 6 L8 5" stroke="#181715" stroke-width="1.3" stroke-linecap="round"/>',
  },
  bunny: {
    id: 'bunny',
    label: 'Bunny',
    description: '3D plush velvet ears with bounce physics, cheek blush & wink heart bursts',
    accentHex: '#F4B8C7',
    is3D: true,
    iconSvg:
      '<ellipse cx="-5.5" cy="-6" rx="4" ry="11" fill="#FAF8F2" transform="rotate(-10 -5.5 -6)"/><ellipse cx="-5.5" cy="-5.5" rx="2" ry="7.5" fill="#F4A8BC" transform="rotate(-10 -5.5 -5.5)"/><ellipse cx="5.5" cy="-6" rx="4" ry="11" fill="#FAF8F2" transform="rotate(12 5.5 -6)"/><ellipse cx="5.5" cy="-5.5" rx="2" ry="7.5" fill="#F4A8BC" transform="rotate(12 5.5 -5.5)"/><circle cx="0" cy="7" r="7" fill="#FAF8F2"/><circle cx="0" cy="8" r="2.2" fill="#E67A92"/>',
  },
  'retro-shades': {
    id: 'retro-shades',
    label: 'Shades',
    description: '3D glossy studio sunglasses with reflections & eyebrow-raise peek dip',
    accentHex: '#181715',
    is3D: true,
    iconSvg:
      '<rect x="-16" y="-6" width="13.5" height="11" rx="3.8" fill="#181715" stroke="#F4F1EA" stroke-width="1.6"/><rect x="2.5" y="-6" width="13.5" height="11" rx="3.8" fill="#181715" stroke="#F4F1EA" stroke-width="1.6"/><path d="M-2.5 -2 Q0 -4.5 2.5 -2" fill="none" stroke="#F4F1EA" stroke-width="1.8"/><line x1="-13" y1="-2" x2="-9" y2="2" stroke="#F4F1EA" stroke-width="1.5" opacity="0.65"/><line x1="5.5" y1="-2" x2="9.5" y2="2" stroke="#F4F1EA" stroke-width="1.5" opacity="0.65"/>',
  },
  'heart-shades': {
    id: 'heart-shades',
    label: 'Hearts',
    description: 'Rose-tinted Y2K heart sunglasses',
    accentHex: '#D9455F',
    iconSvg:
      '<path d="M-9 7 C-17 1,-17 -7,-12 -8 C-9.5 -8.5,-9 -5,-9 -4 C-9 -5,-8.5 -8.5,-6 -8 C-1 -7,-1 1,-9 7 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="1.4"/><path d="M9 7 C1 1,1 -7,6 -8 C8.5 -8.5,9 -5,9 -4 C9 -5,9.5 -8.5,12 -8 C17 -7,17 1,9 7 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="1.4"/><path d="M-2.5 -3 Q0 -5 2.5 -3" fill="none" stroke="#E8C05A" stroke-width="1.6"/>',
  },
  'blush-sparkle': {
    id: 'blush-sparkle',
    label: 'Kawaii',
    description: 'Rosy anime cheek blush, sparkles & mini heart freckle',
    accentHex: '#F0889C',
    iconSvg:
      '<ellipse cx="-8" cy="4" rx="6.5" ry="4" fill="#F0889C" opacity="0.85"/><ellipse cx="8" cy="4" rx="6.5" ry="4" fill="#F0889C" opacity="0.85"/><path d="M0 -13 L2.5 -6.5 L9 -4 L2.5 -1.5 L0 5 L-2.5 -1.5 L-9 -4 L-2.5 -6.5 Z" fill="#F0C64E"/>',
  },
  'flower-crown': {
    id: 'flower-crown',
    label: 'Sakura',
    description: 'Arching spring blossom & daisy crown across your forehead',
    accentHex: '#F4B4C6',
    iconSvg:
      '<path d="M-13 6 C-10 -6,10 -6,13 6" fill="none" stroke="#639856" stroke-width="2.5" stroke-linecap="round"/><circle cx="-10" cy="1" r="4.5" fill="#F7C7D4"/><circle cx="0" cy="-4" r="5.5" fill="#FAF9F6"/><circle cx="10" cy="1" r="4.5" fill="#F7C7D4"/><circle cx="0" cy="-4" r="2" fill="#E8B842"/><circle cx="-10" cy="1" r="1.6" fill="#E8A84A"/><circle cx="10" cy="1" r="1.6" fill="#E8A84A"/>',
  },
  angel: {
    id: 'angel',
    label: 'Angel',
    description: '3D brushed-gold halo, orbiting stars & brow/mouth star burst',
    accentHex: '#E8B944',
    is3D: true,
    iconSvg:
      '<ellipse cx="0" cy="-3" rx="13" ry="5" fill="none" stroke="#FFF2B8" stroke-width="4.5" opacity="0.55"/><ellipse cx="0" cy="-3" rx="13" ry="5" fill="none" stroke="#E8B944" stroke-width="2.6"/><path d="M11 6 L12.5 9.5 L16 11 L12.5 12.5 L11 16 L9.5 12.5 L6 11 L9.5 9.5 Z" fill="#FAF4D6"/>',
  },
  devil: {
    id: 'devil',
    label: 'Devil',
    description: 'Sculpted crimson horns & mischievous blush',
    accentHex: '#C9221E',
    iconSvg:
      '<path d="M-4 8 C-13 6,-16 -3,-12 -13 C-8 -5,-4 -2,-1 4 Z" fill="#C9221E" stroke="#FAF9F6" stroke-width="1"/><path d="M4 8 C13 6,16 -3,12 -13 C8 -5,4 -2,1 4 Z" fill="#C9221E" stroke="#FAF9F6" stroke-width="1"/>',
  },
  'coquette-bow': {
    id: 'coquette-bow',
    label: 'Coquette',
    description: '3D satin pearl bows with sway physics, skin blush/freckles & smile stars',
    accentHex: '#DA6D85',
    is3D: true,
    iconSvg:
      '<path d="M0 0 C-7 -12,-18 -7,-14 2 C-11 7,-4 5,0 2 Z" fill="#DA6D85" stroke="#FAF9F6" stroke-width="1.1"/><path d="M0 0 C7 -12,18 -7,14 2 C11 7,4 5,0 2 Z" fill="#DA6D85" stroke="#FAF9F6" stroke-width="1.1"/><circle cx="0" cy="1" r="3.4" fill="#F09FB2"/>',
  },
};

export const FACE_FILTER_ORDER: FaceFilterId[] = [
  'none',
  // Flagship True 3D WebGL AR batch (head occlusion, PBR reflections, spring physics & expression triggers)
  'retro-shades',
  'bunny',
  'coquette-bow',
  'angel',
  // Classic 2D Canvas AR favorites
  'puppy',
  'kitty',
  'heart-shades',
  'blush-sparkle',
  'flower-crown',
  'devil',
];

/* ============================================================================
 * CANVAS2D AR RENDERING PRIMITIVES (Resolution-independent, smooth & sharp!)
 * ============================================================================ */

function traceRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(Math.max(0, radius), w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSoftBlush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  colorRgb: string,
  alpha = 0.42,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  grad.addColorStop(0, `rgba(${colorRgb}, ${alpha})`);
  grad.addColorStop(0.6, `rgba(${colorRgb}, ${alpha * 0.45})`);
  grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = size / 32;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-18, 2, -19, -12, -8, -14);
  ctx.bezierCurveTo(-2, -15, 0, -8, 0, -6);
  ctx.bezierCurveTo(0, -8, 2, -15, 8, -14);
  ctx.bezierCurveTo(19, -12, 18, 2, 0, 14);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawRibbonBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rotation: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.shadowColor = 'rgba(20, 14, 14, 0.25)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#E0758E';
  ctx.strokeStyle = '#7A2A3D';
  ctx.lineWidth = 2.6;

  // Tails
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 4, 4);
    ctx.quadraticCurveTo(dir * 18, 24, dir * 27, 40);
    ctx.lineTo(dir * 13, 36);
    ctx.quadraticCurveTo(dir * 8, 22, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Loops
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(dir * 18, -32, dir * 48, -20, dir * 40, 4);
    ctx.bezierCurveTo(dir * 34, 18, dir * 14, 12, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Center knot
  ctx.beginPath();
  ctx.arc(0, 2, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#F29EB2';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSakuraBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  fill = '#F7C7D4',
  stroke = '#C96E87',
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = radius / 38;
  ctx.scale(s, s);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-15, -10, -16, -32, -4, -38);
    ctx.lineTo(0, -30);
    ctx.lineTo(4, -38);
    ctx.bezierCurveTo(16, -32, 15, -10, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E8A84A';
  ctx.fill();
  ctx.restore();
}

function drawSingleFaceFilter(
  ctx: CanvasRenderingContext2D,
  face: TrackedFacePose,
  filterId: Exclude<FaceFilterId, 'none'>,
  timeMs: number,
): void {
  const {
    eyeMid,
    eyeDist,
    faceWidth,
    faceHeight,
    roll,
    forehead,
    noseTip,
    leftCheek,
    rightCheek,
    mouthCenter,
    mouthWidth,
    mouthOpenRatio,
  } = face;

  const upX = Math.sin(roll);
  const upY = -Math.cos(roll);
  const rightX = Math.cos(roll);
  const rightY = Math.sin(roll);
  const pulse = Math.sin(timeMs / 280);

  if (filterId === 'puppy') {
    // 1. Floppy spotted caramel puppy ears perched at upper forehead sides
    for (const side of [-1, 1]) {
      const earX =
        forehead.x + rightX * (side * faceWidth * 0.44) + upX * (faceHeight * 0.03);
      const earY =
        forehead.y + rightY * (side * faceWidth * 0.44) + upY * (faceHeight * 0.03);

      ctx.save();
      ctx.translate(earX, earY);
      ctx.rotate(roll + side * (0.28 + pulse * 0.03));
      ctx.shadowColor = 'rgba(22, 16, 10, 0.28)';
      ctx.shadowBlur = eyeDist * 0.14;
      ctx.shadowOffsetY = eyeDist * 0.06;

      const ew = eyeDist * 0.42;
      const eh = eyeDist * 0.88;
      ctx.beginPath();
      ctx.moveTo(0, -eh * 0.12);
      ctx.bezierCurveTo(
        side * ew * 0.95,
        -eh * 0.08,
        side * ew * 1.15,
        eh * 0.68,
        side * ew * 0.45,
        eh * 0.96,
      );
      ctx.bezierCurveTo(
        -side * ew * 0.2,
        eh * 1.05,
        -side * ew * 0.45,
        eh * 0.48,
        0,
        -eh * 0.12,
      );
      ctx.closePath();
      ctx.fillStyle = side === -1 ? '#B87B44' : '#9E6230';
      ctx.fill();
      ctx.strokeStyle = '#573316';
      ctx.lineWidth = Math.max(1.5, eyeDist * 0.03);
      ctx.stroke();

      // Cute cream patch on left ear
      if (side === -1) {
        ctx.beginPath();
        ctx.ellipse(
          side * ew * 0.35,
          eh * 0.52,
          ew * 0.28,
          eh * 0.22,
          0.2,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = '#E8CCA8';
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Soft warm cheek blush
    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.26, eyeDist * 0.17, '232, 136, 132', 0.3);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.26, eyeDist * 0.17, '232, 136, 132', 0.3);

    // 3. Glossy dark puppy snout button on nose tip
    ctx.save();
    ctx.translate(noseTip.x, noseTip.y);
    ctx.rotate(roll);
    const nw = eyeDist * 0.28;
    const nh = eyeDist * 0.21;
    ctx.shadowColor = 'rgba(18, 12, 8, 0.35)';
    ctx.shadowBlur = eyeDist * 0.08;
    ctx.beginPath();
    ctx.moveTo(0, nh * 0.85);
    ctx.bezierCurveTo(-nw * 1.1, nh * 0.45, -nw * 1.05, -nh * 0.85, 0, -nh * 0.72);
    ctx.bezierCurveTo(nw * 1.05, -nh * 0.85, nw * 1.1, nh * 0.45, 0, nh * 0.85);
    ctx.closePath();
    ctx.fillStyle = '#2B1B12';
    ctx.fill();

    // Specular wet-nose gleam
    ctx.beginPath();
    ctx.ellipse(-nw * 0.24, -nh * 0.24, nw * 0.24, nh * 0.16, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 250, 245, 0.55)';
    ctx.fill();
    ctx.restore();

    // 4. Interactive wagging puppy tongue whenever mouth opens!
    if (mouthOpenRatio > 0.045) {
      const wag = Math.sin(timeMs / 95) * 0.12;
      const openScale = Math.min(1.25, Math.max(0.65, (mouthOpenRatio - 0.03) * 10));
      ctx.save();
      ctx.translate(mouthCenter.x, mouthCenter.y);
      ctx.rotate(roll + wag);
      const tw = mouthWidth * 0.36 * openScale;
      const th = mouthWidth * 0.64 * openScale;

      ctx.shadowColor = 'rgba(40, 10, 18, 0.28)';
      ctx.shadowBlur = eyeDist * 0.08;
      ctx.beginPath();
      ctx.moveTo(-tw * 0.85, 0);
      ctx.bezierCurveTo(-tw, th * 0.85, -tw * 0.45, th * 1.12, 0, th * 1.12);
      ctx.bezierCurveTo(tw * 0.45, th * 1.12, tw, th * 0.85, tw * 0.85, 0);
      ctx.closePath();
      ctx.fillStyle = '#F2869E';
      ctx.fill();
      ctx.strokeStyle = '#B84A64';
      ctx.lineWidth = Math.max(1.2, eyeDist * 0.025);
      ctx.stroke();

      // Center tongue crease
      ctx.beginPath();
      ctx.moveTo(0, th * 0.08);
      ctx.lineTo(0, th * 0.72);
      ctx.strokeStyle = 'rgba(184, 74, 100, 0.55)';
      ctx.lineWidth = Math.max(1, eyeDist * 0.024);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  if (filterId === 'kitty') {
    // 1. Cream & blush pointed cat ears above forehead
    for (const side of [-1, 1]) {
      const earX =
        forehead.x + rightX * (side * faceWidth * 0.34) + upX * (faceHeight * 0.1);
      const earY =
        forehead.y + rightY * (side * faceWidth * 0.34) + upY * (faceHeight * 0.1);

      ctx.save();
      ctx.translate(earX, earY);
      ctx.rotate(roll + side * 0.24);
      ctx.shadowColor = 'rgba(20, 16, 14, 0.25)';
      ctx.shadowBlur = eyeDist * 0.1;
      const ew = eyeDist * 0.48;
      const eh = eyeDist * 0.58;

      ctx.beginPath();
      ctx.moveTo(-ew * 0.55, eh * 0.2);
      ctx.quadraticCurveTo(0, -eh * 0.92, 0, -eh * 0.88);
      ctx.quadraticCurveTo(ew * 0.25, -eh * 0.3, ew * 0.55, eh * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#FAF8F2';
      ctx.fill();
      ctx.strokeStyle = '#3B3530';
      ctx.lineWidth = Math.max(1.4, eyeDist * 0.032);
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner pink triangle
      ctx.beginPath();
      ctx.moveTo(-ew * 0.3, eh * 0.08);
      ctx.lineTo(0, -eh * 0.54);
      ctx.lineTo(ew * 0.3, eh * 0.08);
      ctx.closePath();
      ctx.fillStyle = '#F2AEBE';
      ctx.fill();
      ctx.restore();
    }

    // 2. Soft cheek blush + 3 dainty whiskers per side
    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.28, eyeDist * 0.18, '240, 140, 165', 0.38);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.28, eyeDist * 0.18, '240, 140, 165', 0.38);

    ctx.save();
    ctx.translate(noseTip.x, noseTip.y);
    ctx.rotate(roll);
    ctx.strokeStyle = 'rgba(34, 29, 26, 0.78)';
    ctx.lineWidth = Math.max(1.3, eyeDist * 0.026);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const baseX = side * eyeDist * 0.32;
      const len = eyeDist * 0.42;
      for (const offset of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(baseX, offset * eyeDist * 0.1);
        ctx.quadraticCurveTo(
          baseX + side * len * 0.55,
          offset * eyeDist * 0.12 - eyeDist * 0.03,
          baseX + side * len,
          offset * eyeDist * 0.18,
        );
        ctx.stroke();
      }
    }

    // Cute heart-triangle pink nose
    const nr = eyeDist * 0.15;
    ctx.beginPath();
    ctx.moveTo(0, nr * 0.8);
    ctx.quadraticCurveTo(-nr * 1.1, -nr * 0.45, 0, -nr * 0.55);
    ctx.quadraticCurveTo(nr * 1.1, -nr * 0.45, 0, nr * 0.8);
    ctx.closePath();
    ctx.fillStyle = '#EA7C96';
    ctx.fill();
    ctx.strokeStyle = '#9C3F56';
    ctx.lineWidth = Math.max(1, eyeDist * 0.02);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (filterId === 'bunny') {
    // Tall velvety bunny ears (right ear playfully bent slightly)
    for (const side of [-1, 1]) {
      const earX =
        forehead.x + rightX * (side * faceWidth * 0.24) + upX * (faceHeight * 0.12);
      const earY =
        forehead.y + rightY * (side * faceWidth * 0.24) + upY * (faceHeight * 0.12);

      ctx.save();
      ctx.translate(earX, earY);
      const tilt = side === -1 ? -0.18 + pulse * 0.025 : 0.28 - pulse * 0.03;
      ctx.rotate(roll + tilt);
      ctx.shadowColor = 'rgba(20, 16, 14, 0.24)';
      ctx.shadowBlur = eyeDist * 0.12;
      const ew = eyeDist * 0.26;
      const eh = eyeDist * 1.05;

      ctx.beginPath();
      ctx.ellipse(0, -eh * 0.48, ew, eh * 0.54, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF8F2';
      ctx.fill();
      ctx.strokeStyle = '#575049';
      ctx.lineWidth = Math.max(1.5, eyeDist * 0.03);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -eh * 0.44, ew * 0.54, eh * 0.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F4B8C7';
      ctx.fill();
      ctx.restore();
    }

    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.3, eyeDist * 0.19, '244, 152, 174', 0.42);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.3, eyeDist * 0.19, '244, 152, 174', 0.42);

    // Cute tiny button bunny nose
    ctx.save();
    ctx.translate(noseTip.x, noseTip.y);
    ctx.rotate(roll);
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeDist * 0.16, eyeDist * 0.11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#EE88A0';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-eyeDist * 0.04, -eyeDist * 0.03, eyeDist * 0.04, eyeDist * 0.025, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (filterId === 'retro-shades') {
    ctx.save();
    ctx.translate(eyeMid.x, eyeMid.y + eyeDist * 0.02);
    ctx.rotate(roll);

    const lensW = eyeDist * 0.72;
    const lensH = eyeDist * 0.54;
    const bridgeHalf = eyeDist * 0.14;
    const frameRadius = lensH * 0.28;

    ctx.shadowColor = 'rgba(12, 10, 8, 0.42)';
    ctx.shadowBlur = eyeDist * 0.14;
    ctx.shadowOffsetY = eyeDist * 0.06;

    // Metallic subtle temple bars
    ctx.strokeStyle = '#181715';
    ctx.lineWidth = Math.max(2, eyeDist * 0.055);
    ctx.beginPath();
    ctx.moveTo(-(bridgeHalf + lensW), -lensH * 0.25);
    ctx.lineTo(-(bridgeHalf + lensW + eyeDist * 0.14), -lensH * 0.18);
    ctx.moveTo(bridgeHalf + lensW, -lensH * 0.25);
    ctx.lineTo(bridgeHalf + lensW + eyeDist * 0.14, -lensH * 0.18);
    ctx.stroke();

    // Nose bridge
    ctx.beginPath();
    ctx.moveTo(-bridgeHalf, -lensH * 0.18);
    ctx.quadraticCurveTo(0, -lensH * 0.34, bridgeHalf, -lensH * 0.18);
    ctx.lineWidth = Math.max(2.2, eyeDist * 0.065);
    ctx.strokeStyle = '#181715';
    ctx.stroke();

    const drawLens = (lx: number) => {
      const ly = -lensH / 2;
      traceRoundedRectPath(ctx, lx, ly, lensW, lensH, frameRadius);
      const grad = ctx.createLinearGradient(lx, ly, lx + lensW, ly + lensH);
      grad.addColorStop(0, 'rgba(34, 31, 28, 0.94)');
      grad.addColorStop(0.55, 'rgba(20, 19, 17, 0.92)');
      grad.addColorStop(1, 'rgba(10, 10, 9, 0.96)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = '#2B2825';
      ctx.lineWidth = Math.max(2, eyeDist * 0.06);
      ctx.stroke();

      // Subtle diagonal editorial reflection stripe
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(244, 241, 234, 0.2)';
      ctx.beginPath();
      ctx.moveTo(lx + lensW * 0.18, ly - 4);
      ctx.lineTo(lx + lensW * 0.38, ly - 4);
      ctx.lineTo(lx + lensW * 0.12, ly + lensH + 4);
      ctx.lineTo(lx - lensW * 0.08, ly + lensH + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Small gold hinge stud
      const studX = lx < 0 ? lx + lensW * 0.12 : lx + lensW * 0.88;
      ctx.fillStyle = '#E5C478';
      ctx.beginPath();
      ctx.arc(studX, ly + lensH * 0.24, Math.max(1.4, eyeDist * 0.025), 0, Math.PI * 2);
      ctx.fill();
    };

    drawLens(-(bridgeHalf + lensW));
    drawLens(bridgeHalf);
    ctx.restore();
    return;
  }

  if (filterId === 'heart-shades') {
    ctx.save();
    ctx.translate(eyeMid.x, eyeMid.y + eyeDist * 0.04);
    ctx.rotate(roll);

    const halfSep = eyeDist * 0.5;
    const heartScale = eyeDist * 0.024;

    ctx.shadowColor = 'rgba(40, 10, 18, 0.36)';
    ctx.shadowBlur = eyeDist * 0.12;
    ctx.shadowOffsetY = eyeDist * 0.05;

    // Gold wire bridge
    ctx.beginPath();
    ctx.moveTo(-eyeDist * 0.15, -eyeDist * 0.1);
    ctx.quadraticCurveTo(0, -eyeDist * 0.22, eyeDist * 0.15, -eyeDist * 0.1);
    ctx.strokeStyle = '#E8BE4A';
    ctx.lineWidth = Math.max(2, eyeDist * 0.055);
    ctx.lineCap = 'round';
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * halfSep, 0);
      ctx.scale(heartScale, heartScale);
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-22, 4, -23, -15, -10, -17);
      ctx.bezierCurveTo(-3, -18, 0, -9, 0, -7);
      ctx.bezierCurveTo(0, -9, 3, -18, 10, -17);
      ctx.bezierCurveTo(23, -15, 22, 4, 0, 18);
      ctx.closePath();
      ctx.fillStyle = 'rgba(218, 56, 86, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#FAF9F6';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Glossy lens crescent
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(-5, -2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (filterId === 'blush-sparkle') {
    // 1. Soft rosy kawaii cheek blush
    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.34, eyeDist * 0.21, '242, 126, 152', 0.48);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.34, eyeDist * 0.21, '242, 126, 152', 0.48);

    // 2. Cute diagonal anime blush strokes on each cheek
    for (const cheek of [leftCheek, rightCheek]) {
      ctx.save();
      ctx.translate(cheek.x, cheek.y);
      ctx.rotate(roll);
      ctx.strokeStyle = 'rgba(214, 72, 102, 0.52)';
      ctx.lineWidth = Math.max(1.2, eyeDist * 0.025);
      ctx.lineCap = 'round';
      for (const offset of [-1, 0, 1]) {
        const ox = offset * eyeDist * 0.09;
        ctx.beginPath();
        ctx.moveTo(ox - eyeDist * 0.03, eyeDist * 0.055);
        ctx.lineTo(ox + eyeDist * 0.03, -eyeDist * 0.055);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Nose shimmer dot + twinkling 4-point cheek sparkles + mini heart freckle
    drawSoftBlush(ctx, noseTip.x, noseTip.y, eyeDist * 0.14, eyeDist * 0.1, '255, 224, 228', 0.34);

    const sparkleScale = 1 + pulse * 0.16;
    drawFourPointStar(
      ctx,
      leftCheek.x - rightX * eyeDist * 0.16 + upX * eyeDist * 0.08,
      leftCheek.y - rightY * eyeDist * 0.16 + upY * eyeDist * 0.08,
      eyeDist * 0.16 * sparkleScale,
      eyeDist * 0.045 * sparkleScale,
      '#FAF6E8',
      roll,
    );
    drawFourPointStar(
      ctx,
      rightCheek.x + rightX * eyeDist * 0.18 + upX * eyeDist * 0.14,
      rightCheek.y + rightY * eyeDist * 0.18 + upY * eyeDist * 0.14,
      eyeDist * 0.14 * (2 - sparkleScale),
      eyeDist * 0.04 * (2 - sparkleScale),
      '#F2CA58',
      roll + 0.3,
    );
    drawMiniHeart(
      ctx,
      rightCheek.x - rightX * eyeDist * 0.02,
      rightCheek.y - upY * eyeDist * 0.04,
      eyeDist * 0.16,
      '#E65A76',
      roll + 0.18,
    );
    return;
  }

  if (filterId === 'flower-crown') {
    const crownX = forehead.x + upX * (faceHeight * 0.08);
    const crownY = forehead.y + upY * (faceHeight * 0.08);
    const span = faceWidth * 0.56;

    ctx.save();
    ctx.translate(crownX, crownY);
    ctx.rotate(roll);
    ctx.shadowColor = 'rgba(26, 20, 18, 0.24)';
    ctx.shadowBlur = eyeDist * 0.1;

    // Arching sage vine
    ctx.beginPath();
    ctx.moveTo(-span, eyeDist * 0.16);
    ctx.quadraticCurveTo(0, -eyeDist * 0.24, span, eyeDist * 0.16);
    ctx.strokeStyle = '#53824C';
    ctx.lineWidth = Math.max(2, eyeDist * 0.055);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Small sage leaves along the vine
    const leafSpots = [-0.82, -0.45, -0.15, 0.15, 0.45, 0.82];
    for (const t of leafSpots) {
      const lx = t * span;
      const ly = (t * t) * eyeDist * 0.22 - eyeDist * 0.06;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 0.7);
      ctx.fillStyle = '#6C9E64';
      ctx.beginPath();
      ctx.ellipse(0, -eyeDist * 0.08, eyeDist * 0.11, eyeDist * 0.055, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5 layered blossoms curving across forehead
    const blooms = [
      { t: -0.78, r: 0.22, fill: '#F7C7D4', stroke: '#C96E87', rot: -0.3 },
      { t: -0.4, r: 0.26, fill: '#FAF9F6', stroke: '#C8BFB2', rot: 0.2 },
      { t: 0, r: 0.3, fill: '#F7C7D4', stroke: '#C96E87', rot: 0 },
      { t: 0.4, r: 0.26, fill: '#FAF9F6', stroke: '#C8BFB2', rot: -0.2 },
      { t: 0.78, r: 0.22, fill: '#F7C7D4', stroke: '#C96E87', rot: 0.3 },
    ];
    for (const b of blooms) {
      const bx = b.t * span;
      const by = b.t * b.t * eyeDist * 0.22 - eyeDist * 0.06;
      drawSakuraBlossom(ctx, bx, by, eyeDist * b.r, b.rot, b.fill, b.stroke);
    }
    ctx.restore();
    return;
  }

  if (filterId === 'angel') {
    const floatOffset = Math.sin(timeMs / 420) * (eyeDist * 0.04);
    const haloX = forehead.x + upX * (faceHeight * 0.28 + floatOffset);
    const haloY = forehead.y + upY * (faceHeight * 0.28 + floatOffset);

    ctx.save();
    ctx.translate(haloX, haloY);
    ctx.rotate(roll);

    const rx = faceWidth * 0.42;
    const ry = eyeDist * 0.2;

    // Soft golden outer bloom
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(252, 232, 152, 0.42)';
    ctx.lineWidth = Math.max(6, eyeDist * 0.22);
    ctx.stroke();

    // Main gold ring
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#EBBF46';
    ctx.lineWidth = Math.max(3, eyeDist * 0.11);
    ctx.stroke();

    // Inner bright rim
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.08, rx * 0.94, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFF9DF';
    ctx.lineWidth = Math.max(1.2, eyeDist * 0.032);
    ctx.stroke();

    // Orbiting mini stars beside halo
    drawFourPointStar(
      ctx,
      -rx * 1.12,
      -ry * 0.2,
      eyeDist * 0.14 * (1 + pulse * 0.15),
      eyeDist * 0.04,
      '#FFF6CC',
      0,
    );
    drawFourPointStar(
      ctx,
      rx * 1.08,
      ry * 0.55,
      eyeDist * 0.11 * (1 - pulse * 0.15),
      eyeDist * 0.035,
      '#F2C852',
      0.4,
    );
    ctx.restore();

    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.28, eyeDist * 0.17, '246, 178, 168', 0.32);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.28, eyeDist * 0.17, '246, 178, 168', 0.32);
    return;
  }

  if (filterId === 'devil') {
    for (const side of [-1, 1]) {
      const hornX =
        forehead.x + rightX * (side * faceWidth * 0.28) + upX * (faceHeight * 0.07);
      const hornY =
        forehead.y + rightY * (side * faceWidth * 0.28) + upY * (faceHeight * 0.07);

      ctx.save();
      ctx.translate(hornX, hornY);
      ctx.rotate(roll);
      ctx.shadowColor = 'rgba(30, 6, 6, 0.36)';
      ctx.shadowBlur = eyeDist * 0.1;

      const hw = eyeDist * 0.32;
      const hh = eyeDist * 0.62;
      ctx.beginPath();
      ctx.moveTo(-side * hw * 0.35, hh * 0.18);
      ctx.bezierCurveTo(
        side * hw * 0.65,
        hh * 0.15,
        side * hw * 1.05,
        -hh * 0.35,
        side * hw * 0.72,
        -hh * 0.92,
      );
      ctx.bezierCurveTo(
        side * hw * 0.38,
        -hh * 0.45,
        -side * hw * 0.05,
        -hh * 0.28,
        -side * hw * 0.35,
        hh * 0.18,
      );
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -hh * 0.9, 0, hh * 0.2);
      grad.addColorStop(0, '#E83A32');
      grad.addColorStop(0.55, '#B81C18');
      grad.addColorStop(1, '#6E0E0C');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#4A0806';
      ctx.lineWidth = Math.max(1.2, eyeDist * 0.026);
      ctx.stroke();

      // Glossy rim specular line
      ctx.beginPath();
      ctx.moveTo(side * hw * 0.62, -hh * 0.68);
      ctx.quadraticCurveTo(side * hw * 0.62, -hh * 0.2, side * hw * 0.22, -hh * 0.02);
      ctx.strokeStyle = 'rgba(255, 186, 178, 0.55)';
      ctx.lineWidth = Math.max(1.2, eyeDist * 0.026);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.26, eyeDist * 0.16, '214, 62, 68', 0.3);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.26, eyeDist * 0.16, '214, 62, 68', 0.3);
    drawMiniHeart(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.14, '#A81C24', roll - 0.18);
    return;
  }

  if (filterId === 'coquette-bow') {
    for (const side of [-1, 1]) {
      const bowX =
        forehead.x + rightX * (side * faceWidth * 0.44) + upX * (faceHeight * 0.08);
      const bowY =
        forehead.y + rightY * (side * faceWidth * 0.44) + upY * (faceHeight * 0.08);
      drawRibbonBow(ctx, bowX, bowY, eyeDist * 0.72, roll + side * 0.34);
    }

    drawSoftBlush(ctx, leftCheek.x, leftCheek.y, eyeDist * 0.3, eyeDist * 0.18, '236, 134, 160', 0.38);
    drawSoftBlush(ctx, rightCheek.x, rightCheek.y, eyeDist * 0.3, eyeDist * 0.18, '236, 134, 160', 0.38);
    drawSoftBlush(ctx, noseTip.x, noseTip.y, eyeDist * 0.15, eyeDist * 0.11, '246, 178, 194', 0.3);
  }
}

/**
 * Renders the active Messenger-style AR face filter onto every detected face in a
 * cover-cropped canvas (used identically for the 60fps viewfinder, high-res stills,
 * and every frame of the 1.5s Live Motion Burst).
 *
 * When `landmarkSets.length === 0` (no face detected), nothing is drawn.
 */
export function drawFaceFiltersOnCanvas(
  ctx: CanvasRenderingContext2D,
  landmarkSets: NormalizedPoint[][],
  filterId: FaceFilterId,
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
  timeMs = Date.now(),
): void {
  if (filterId === 'none' || landmarkSets.length === 0) return;
  if (srcWidth <= 0 || srcHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
    return;
  }

  ctx.save();
  for (const landmarks of landmarkSets) {
    const pose = extractTrackedFacePose(
      landmarks,
      srcWidth,
      srcHeight,
      targetWidth,
      targetHeight,
      mirror,
    );
    if (!pose) continue;
    drawSingleFaceFilter(ctx, pose, filterId, timeMs);
  }
  ctx.restore();
}
