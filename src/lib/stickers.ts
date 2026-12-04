import type { StickerId } from '../types/booth';

export interface StickerPreset {
  id: StickerId;
  label: string;
  description: string;
  /** Default render diameter in full-resolution print canvas px (at scale = 1) */
  baseSize: number;
}

export const STICKERS: Record<StickerId, StickerPreset> = {
  'sparkle-star': {
    id: 'sparkle-star',
    label: 'Sparkle',
    description: 'Four-point vermilion & gold editorial sparkle',
    baseSize: 92,
  },
  'heart-sketch': {
    id: 'heart-sketch',
    label: 'Heart',
    description: 'Hand-drawn crimson editorial heart sticker',
    baseSize: 88,
  },
  'ribbon-bow': {
    id: 'ribbon-bow',
    label: 'Bow',
    description: 'Minimalist coquette satin ribbon bow',
    baseSize: 108,
  },
  'daisy-bloom': {
    id: 'daisy-bloom',
    label: 'Daisy',
    description: 'Warm archival cream daisy blossom',
    baseSize: 94,
  },
  butterfly: {
    id: 'butterfly',
    label: 'Butterfly',
    description: 'Delicate ink-blue editorial butterfly',
    baseSize: 96,
  },
  'film-tag': {
    id: 'film-tag',
    label: '35mm Tag',
    description: 'Retro 35mm darkroom canister stamp',
    baseSize: 112,
  },
  'kiss-mark': {
    id: 'kiss-mark',
    label: 'Kiss',
    description: 'Vintage cherry-red lipstick mark',
    baseSize: 96,
  },
  'matte-tape': {
    id: 'matte-tape',
    label: 'Tape',
    description: 'Translucent matte archival masking tape strip',
    baseSize: 150,
  },
  'approved-ink': {
    id: 'approved-ink',
    label: 'Approved',
    description: 'Tilted red rubber-ink studio approval stamp',
    baseSize: 138,
  },
  'santa-hat': {
    id: 'santa-hat',
    label: 'Santa Hat',
    description: 'Festive Santa cap—drag right onto heads!',
    baseSize: 122,
  },
  'snowflake-gem': {
    id: 'snowflake-gem',
    label: 'Snowflake',
    description: 'Crisp champagne-gold winter snowflake',
    baseSize: 92,
  },
  'maple-leaf': {
    id: 'maple-leaf',
    label: 'Maple',
    description: 'Pressed autumn rust-terracotta maple leaf',
    baseSize: 100,
  },
  'sakura-bloom': {
    id: 'sakura-bloom',
    label: 'Sakura',
    description: 'Soft five-petal spring cherry blossom',
    baseSize: 94,
  },
  'retro-shades': {
    id: 'retro-shades',
    label: 'Shades',
    description: 'Retro dark sunglasses—drag onto faces!',
    baseSize: 132,
  },
};

export const STICKER_ORDER: StickerId[] = [
  'sparkle-star',
  'heart-sketch',
  'ribbon-bow',
  'santa-hat',
  'snowflake-gem',
  'maple-leaf',
  'sakura-bloom',
  'retro-shades',
  'daisy-bloom',
  'butterfly',
  'kiss-mark',
  'film-tag',
  'matte-tape',
  'approved-ink',
];

/**
 * Draws any sticker crisply via vector Canvas paths centered at (cx, cy) at exact print resolution.
 */
export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  stickerId: StickerId,
  cx: number,
  cy: number,
  size: number,
  rotationDeg = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  // Subtle physical sticker lift shadow
  ctx.shadowColor = 'rgba(20, 17, 14, 0.22)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.03;

  const s = size / 100; // normalized to 100x100 coordinate box centered at (0,0)
  ctx.scale(s, s);

  if (stickerId === 'sparkle-star') {
    const draw4 = (ox: number, oy: number, r: number, ir: number, fill: string) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : ir;
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const px = ox + Math.cos(a) * rad;
        const py = oy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    draw4(-6, -2, 34, 10, '#E8C05A');
    draw4(24, -22, 16, 5, '#D9381E');
    draw4(22, 24, 11, 3.5, '#FAF9F6');
  } else if (stickerId === 'heart-sketch') {
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.bezierCurveTo(-44, 8, -46, -28, -20, -32);
    ctx.bezierCurveTo(-6, -34, 0, -18, 0, -14);
    ctx.bezierCurveTo(0, -18, 6, -34, 20, -32);
    ctx.bezierCurveTo(46, -28, 44, 8, 0, 34);
    ctx.closePath();
    ctx.fillStyle = '#D9381E';
    ctx.fill();
    ctx.strokeStyle = '#FAF9F6';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (stickerId === 'ribbon-bow') {
    ctx.fillStyle = '#DA6D85';
    ctx.strokeStyle = '#7A2A3D';
    ctx.lineWidth = 2.4;
    // Ribbon tails
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.quadraticCurveTo(-18, 22, -26, 36);
    ctx.lineTo(-14, 34);
    ctx.quadraticCurveTo(-8, 20, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.quadraticCurveTo(18, 22, 26, 36);
    ctx.lineTo(14, 34);
    ctx.quadraticCurveTo(8, 20, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left & right loops
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -32, -48, -20, -40, 4);
    ctx.bezierCurveTo(-34, 18, -14, 12, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -32, 48, -20, 40, 4);
    ctx.bezierCurveTo(34, 18, 14, 12, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center knot
    ctx.beginPath();
    ctx.arc(0, 2, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#E88DA1';
    ctx.fill();
    ctx.stroke();
  } else if (stickerId === 'daisy-bloom') {
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.ellipse(0, -24, 10, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF9F6';
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,23,21,0.16)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#EAB73D';
    ctx.fill();
  } else if (stickerId === 'butterfly') {
    ctx.fillStyle = '#6A8EB8';
    ctx.strokeStyle = '#1E3148';
    ctx.lineWidth = 2.2;
    // Upper wings
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-18, -42, -52, -26, -34, 4);
    ctx.bezierCurveTo(-24, 12, -8, 6, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(18, -42, 52, -26, 34, 4);
    ctx.bezierCurveTo(24, 12, 8, 6, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower wings
    ctx.fillStyle = '#9BB8D9';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-28, 6, -34, 34, -12, 32);
    ctx.bezierCurveTo(-4, 30, -2, 16, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(28, 6, 34, 34, 12, 32);
    ctx.bezierCurveTo(4, 30, 2, 16, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.fillStyle = '#1E3148';
    ctx.beginPath();
    ctx.ellipse(0, 4, 3.2, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (stickerId === 'film-tag') {
    ctx.fillStyle = '#181715';
    ctx.strokeStyle = '#F4F1EA';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-44, -22, 88, 44, 6);
    ctx.fill();
    ctx.stroke();
    // Tiny sprockets top & bottom
    ctx.fillStyle = '#F4F1EA';
    for (let x = -32; x <= 32; x += 16) {
      ctx.fillRect(x - 3, -17, 6, 4);
      ctx.fillRect(x - 3, 13, 6, 4);
    }
    ctx.fillStyle = '#F4F1EA';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('35MM', 0, 1);
  } else if (stickerId === 'kiss-mark') {
    ctx.fillStyle = '#C42E3B';
    // Upper lip
    ctx.beginPath();
    ctx.moveTo(-36, 2);
    ctx.quadraticCurveTo(-18, -22, 0, -9);
    ctx.quadraticCurveTo(18, -22, 36, 2);
    ctx.quadraticCurveTo(14, -4, 0, 1);
    ctx.quadraticCurveTo(-14, -4, -36, 2);
    ctx.closePath();
    ctx.fill();
    // Lower lip
    ctx.beginPath();
    ctx.moveTo(-32, 6);
    ctx.quadraticCurveTo(0, 2, 32, 6);
    ctx.quadraticCurveTo(16, 28, 0, 26);
    ctx.quadraticCurveTo(-16, 28, -32, 6);
    ctx.closePath();
    ctx.fill();
  } else if (stickerId === 'matte-tape') {
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(235, 227, 206, 0.72)';
    ctx.strokeStyle = 'rgba(24, 23, 21, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-46, -15);
    ctx.lineTo(44, -17);
    ctx.lineTo(47, 15);
    ctx.lineTo(-44, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (stickerId === 'approved-ink') {
    ctx.strokeStyle = 'rgba(217, 56, 30, 0.88)';
    ctx.fillStyle = 'rgba(217, 56, 30, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-45, -20, 90, 40, 4);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-41, -16, 82, 32, 2);
    ctx.stroke();
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('APPROVED', 0, -3);
    ctx.font = '500 8px "IBM Plex Mono", monospace';
    ctx.fillText('KOMA STUDIO', 0, 9);
  } else if (stickerId === 'santa-hat') {
    // Festive red cap
    ctx.fillStyle = '#C92C23';
    ctx.strokeStyle = '#6E1410';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, 18);
    ctx.bezierCurveTo(-24, -26, 10, -40, 36, -10);
    ctx.quadraticCurveTo(16, -8, 12, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White fluffy brim
    ctx.fillStyle = '#FAF8F2';
    ctx.strokeStyle = 'rgba(24,23,21,0.18)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-42, 12, 64, 18, 9);
    ctx.fill();
    ctx.stroke();
    // Pom-pom
    ctx.beginPath();
    ctx.arc(38, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (stickerId === 'snowflake-gem') {
    ctx.strokeStyle = '#E8C56E';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -38);
      ctx.moveTo(0, -20);
      ctx.lineTo(-10, -29);
      ctx.moveTo(0, -20);
      ctx.lineTo(10, -29);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#FAF8F2';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stickerId === 'maple-leaf') {
    ctx.fillStyle = '#C64C23';
    ctx.strokeStyle = '#6E230E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(8, -18);
    ctx.lineTo(28, -26);
    ctx.lineTo(18, -6);
    ctx.lineTo(38, 4);
    ctx.lineTo(14, 14);
    ctx.lineTo(18, 28);
    ctx.lineTo(0, 20);
    ctx.lineTo(-18, 28);
    ctx.lineTo(-14, 14);
    ctx.lineTo(-38, 4);
    ctx.lineTo(-18, -6);
    ctx.lineTo(-28, -26);
    ctx.lineTo(-8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stem
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 40);
    ctx.stroke();
  } else if (stickerId === 'sakura-bloom') {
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
      ctx.fillStyle = '#F7C7D4';
      ctx.fill();
      ctx.strokeStyle = '#C96E87';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#E8A84A';
    ctx.fill();
  } else if (stickerId === 'retro-shades') {
    ctx.fillStyle = '#181715';
    ctx.strokeStyle = '#F4F1EA';
    ctx.lineWidth = 2.2;
    // Left lens
    ctx.beginPath();
    ctx.roundRect(-46, -16, 40, 30, [6, 6, 14, 14]);
    ctx.fill();
    ctx.stroke();
    // Right lens
    ctx.beginPath();
    ctx.roundRect(6, -16, 40, 30, [6, 6, 14, 14]);
    ctx.fill();
    ctx.stroke();
    // Bridge
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#181715';
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.quadraticCurveTo(0, -11, 6, -6);
    ctx.stroke();
    // Subtle lens glint
    ctx.strokeStyle = 'rgba(244,241,234,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.lineTo(-26, 4);
    ctx.moveTo(16, -6);
    ctx.lineTo(26, 4);
    ctx.stroke();
  }

  ctx.restore();
}
