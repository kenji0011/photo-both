import type {
  CustomizationOptions,
  LayoutId,
  LayoutSlotRect,
  StampId,
} from '../types/booth';
import { drawImageCover } from './cropMath';
import { applyFilmFilterToRegion } from './filters';
import { PAPER_FINISHES, type SeasonalMotif } from './finishes';
import { LAYOUTS } from './layouts';
import { STICKERS, drawStickerOnCanvas } from './stickers';

export interface StripFrameInput {
  source: CanvasImageSource;
  width: number;
  height: number;
  capturedAt?: number;
}

function formatAnalogDate(timestamp: number, style: 'quartz' | 'mono'): string {
  const date = new Date(timestamp);
  const yy = String(date.getFullYear()).slice(-2);
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return style === 'quartz' ? `'${yy} ${mm} ${dd}` : `${yyyy}.${mm}.${dd}`;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawContactSheetSprockets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  inkHex: string,
  mutedInkHex: string,
): void {
  const holeW = 14;
  const holeH = 22;
  const pitch = 54;
  const leftX = 13;
  const rightX = width - 13 - holeW;

  ctx.save();
  for (let y = 24; y < height - 30; y += pitch) {
    drawRoundedRectPath(ctx, leftX, y, holeW, holeH, 3);
    ctx.fillStyle = '#121410';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 222, 199, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawRoundedRectPath(ctx, rightX, y, holeW, holeH, 3);
    ctx.fillStyle = '#121410';
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = mutedInkHex;
  ctx.font = '500 9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const marks = ['KOMA 400', 'DX · 35MM', 'SAFETY FILM', 'KOMA 400'];
  marks.forEach((mark, i) => {
    const my = 150 + i * Math.max(280, Math.floor((height - 260) / marks.length));
    if (my > height - 100) return;
    ctx.save();
    ctx.translate(34, my);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(mark, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(width - 34, my);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = inkHex;
    ctx.fillText(`▲ ${i + 1}A`, 0, 0);
    ctx.restore();
  });

  ctx.restore();
}

/* ============================================================================
 * SEASONAL ARTWORK: Layer A (Paper Backdrop) + Layer B (Foreground Depth Overlap!)
 * ============================================================================ */

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lineW = 1.6,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(-r * 0.26, -r * 0.8);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.26, -r * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPineBough(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#2F573F';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -6, len, 4);
  ctx.stroke();

  // Layered evergreen needles
  for (let t = 0.08; t <= 0.96; t += 0.075) {
    const px = len * t;
    const py = -6 * (2 * t * (1 - t)) + 4 * t * t;
    const nLen = 14 + Math.sin(t * Math.PI) * 11;
    ctx.strokeStyle = t % 0.15 < 0.075 ? '#356649' : '#254C36';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + nLen * 0.55, py - nLen * 0.85);
    ctx.moveTo(px, py);
    ctx.lineTo(px + nLen * 0.5, py + nLen * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChristmasOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stringLen: number,
  r: number,
  color: string,
  highlight: string,
): void {
  ctx.save();
  // String
  ctx.strokeStyle = '#E5C478';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + stringLen);
  ctx.stroke();

  const cy = y + stringLen + r;
  // Cap
  ctx.fillStyle = '#E5C478';
  ctx.fillRect(x - r * 0.28, cy - r - 4, r * 0.56, 6);

  // Bauble sphere
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 196, 120, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Specular glint
  ctx.beginPath();
  ctx.arc(x - r * 0.32, cy - r * 0.3, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = highlight;
  ctx.fill();
  ctx.restore();
}

function drawHollyCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Two scalloped holly leaves
  const drawLeaf = (angle: number) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -14, 24, -10);
    ctx.quadraticCurveTo(22, -2, 34, 0);
    ctx.quadraticCurveTo(22, 2, 24, 10);
    ctx.quadraticCurveTo(10, 14, 0, 0);
    ctx.closePath();
    ctx.fillStyle = '#2B5E40';
    ctx.fill();
    ctx.strokeStyle = '#173624';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  };
  drawLeaf(-0.55);
  drawLeaf(2.65);

  // Crimson berry trio
  const berries = [
    [-4, 3],
    [4, 3],
    [0, -3],
  ];
  for (const [bx, by] of berries) {
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#C92D24';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 1.5, by - 1.5, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,245,235,0.65)';
    ctx.fill();
  }
  ctx.restore();
}

function drawMapleLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number,
  fill: string,
  stroke: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const s = size / 36;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(7, -16);
  ctx.lineTo(25, -24);
  ctx.lineTo(16, -5);
  ctx.lineTo(34, 4);
  ctx.lineTo(13, 13);
  ctx.lineTo(16, 26);
  ctx.lineTo(0, 18);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-13, 13);
  ctx.lineTo(-34, 4);
  ctx.lineTo(-16, -5);
  ctx.lineTo(-25, -24);
  ctx.lineTo(-7, -16);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 34);
  ctx.stroke();
  ctx.restore();
}

function drawSakuraFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = size / 36;
  ctx.scale(s, s);

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-13, -8, -14, -28, -3.5, -34);
    ctx.lineTo(0, -27);
    ctx.lineTo(3.5, -34);
    ctx.bezierCurveTo(14, -28, 13, -8, 0, 0);
    ctx.closePath();
    ctx.fillStyle = '#FCE1E9';
    ctx.fill();
    ctx.strokeStyle = '#D47690';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E8A84A';
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.85);
  ctx.bezierCurveTo(size * 0.72, size * 0.22, size * 0.65, -size * 0.68, size * 0.16, -size * 0.85);
  ctx.lineTo(0, -size * 0.56);
  ctx.lineTo(-size * 0.16, -size * 0.85);
  ctx.bezierCurveTo(-size * 0.65, -size * 0.68, -size * 0.72, size * 0.22, 0, size * 0.85);
  ctx.closePath();
  ctx.fillStyle = 'rgba(248, 206, 219, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#C96E87';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

function drawPalmFrond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  flip = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, flip);

  ctx.strokeStyle = '#2B6E5C';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.55, -18, len, 12);
  ctx.stroke();

  for (let t = 0.14; t <= 0.94; t += 0.09) {
    const px = len * t;
    const py = -18 * (2 * t * (1 - t)) + 12 * t * t;
    const blade = 20 + Math.sin(t * Math.PI) * 26;
    ctx.strokeStyle = t > 0.55 ? '#39846F' : '#256151';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + blade * 0.4, py - blade * 0.55, px + blade * 0.75, py - blade * 0.2);
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + blade * 0.35, py + blade * 0.55, px + blade * 0.7, py + blade * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoastalSun(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaveLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const segments = 18;
  const step = width / segments;
  ctx.moveTo(x, y);
  for (let i = 0; i < segments; i++) {
    const x1 = x + i * step + step * 0.5;
    const x2 = x + (i + 1) * step;
    const amp = i % 2 === 0 ? -4.5 : 4.5;
    ctx.quadraticCurveTo(x1, y + amp, x2, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Layer A: Subtle paper backdrop borders & ambient textures drawn behind photos */
function drawSeasonalBackdrop(
  ctx: CanvasRenderingContext2D,
  motif: SeasonalMotif,
  width: number,
  height: number,
  accentHex: string,
): void {
  ctx.save();
  const rand = seededRandom(motif.charCodeAt(0) * 131 + width);

  if (motif === 'christmas') {
    // Subtle snowfall bokeh specks on deep pine paper
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = `rgba(244, 237, 224, ${(0.08 + rand() * 0.16).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rand() * width, rand() * height, 1.2 + rand() * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(229, 196, 120, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.strokeStyle = 'rgba(229, 196, 120, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, width - 40, height - 40);
  } else if (motif === 'autumn') {
    ctx.strokeStyle = 'rgba(178, 67, 34, 0.3)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.strokeStyle = 'rgba(209, 132, 46, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, width - 40, height - 40);
  } else if (motif === 'spring') {
    ctx.strokeStyle = 'rgba(209, 108, 132, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(14, 14, width - 28, height - 28);
  } else if (motif === 'summer') {
    ctx.strokeStyle = 'rgba(23, 52, 71, 0.2)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    drawWaveLine(ctx, 36, 24, width - 72, 'rgba(23, 52, 71, 0.25)');
    drawWaveLine(ctx, 36, height - 18, width - 72, accentHex);
  }

  ctx.restore();
}

/**
 * Layer B: FOREGROUND DEPTH OVERLAY drawn AFTER photos with soft cast shadows so
 * seasonal ornaments, pine boughs, maple leaves, sakura branches, and palm fronds
 * physically overlap the photo edges & corners for a genuine layered photobooth feel!
 */
function drawSeasonalForegroundDepth(
  ctx: CanvasRenderingContext2D,
  motif: SeasonalMotif,
  width: number,
  footerY: number,
  slots: LayoutSlotRect[],
  accentHex: string,
): void {
  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const midSlot = slots[Math.min(1, slots.length - 1)];

  ctx.save();
  // Soft physical depth shadow cast directly onto the photos beneath!
  ctx.shadowColor = 'rgba(16, 12, 8, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  if (motif === 'christmas') {
    // Evergreen pine garlands draped over the top-left & top-right corners of Frame 01!
    drawPineBough(ctx, firstSlot.x - 28, firstSlot.y - 12, 165, 0.16);
    drawPineBough(ctx, firstSlot.x + firstSlot.width + 28, firstSlot.y - 12, 165, Math.PI - 0.16);

    // Subtle curved festive gold string dipping slightly across top of Frame 01
    ctx.save();
    ctx.strokeStyle = 'rgba(229, 196, 120, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(firstSlot.x - 10, firstSlot.y + 8);
    ctx.quadraticCurveTo(width / 2, firstSlot.y + 32, firstSlot.x + firstSlot.width + 10, firstSlot.y + 8);
    ctx.stroke();
    ctx.restore();

    // Hanging red & champagne-gold ornaments overlapping the top corners of Frame 01
    drawChristmasOrnament(ctx, firstSlot.x + 36, firstSlot.y - 4, 24, 15, '#C92D24', 'rgba(255,235,220,0.65)');
    drawChristmasOrnament(ctx, firstSlot.x + firstSlot.width - 36, firstSlot.y - 4, 34, 14, '#D9AD4E', 'rgba(255,250,230,0.72)');

    // Holly berry clusters overlapping frame corners in mid & bottom frames
    drawHollyCluster(ctx, firstSlot.x + 8, firstSlot.y + 6, 1.15);
    drawHollyCluster(ctx, firstSlot.x + firstSlot.width - 8, firstSlot.y + 6, 1.15);
    if (slots.length > 1) {
      drawHollyCluster(ctx, midSlot.x + midSlot.width - 4, midSlot.y + midSlot.height - 2, 1.05);
    }

    // Layered champagne snowflakes overlapping outer corners & footer
    drawSnowflake(ctx, lastSlot.x + 20, lastSlot.y + lastSlot.height - 16, 18, 'rgba(244, 237, 224, 0.88)', 2);
    drawSnowflake(ctx, 64, footerY + 72, 15, accentHex, 1.8);
    drawSnowflake(ctx, width - 64, footerY + 72, 15, accentHex, 1.8);
  } else if (motif === 'autumn') {
    // Layered pressed maple leaves physically overlapping photo corners!
    drawMapleLeaf(ctx, firstSlot.x + 12, firstSlot.y + 10, 40, -0.45, '#C44A21', '#6E230E');
    drawMapleLeaf(ctx, firstSlot.x + 42, firstSlot.y - 6, 26, 0.35, '#DE9C38', '#7D4C12');
    drawMapleLeaf(ctx, firstSlot.x + firstSlot.width - 10, firstSlot.y + 14, 34, 0.55, '#D46A2E', '#6E230E');

    if (slots.length > 1) {
      drawMapleLeaf(ctx, midSlot.x + midSlot.width - 8, midSlot.y + midSlot.height - 4, 36, 0.72, '#B54220', '#5E1E0B');
      drawMapleLeaf(ctx, midSlot.x + 6, midSlot.y + midSlot.height + 6, 28, -0.8, '#D99B36', '#7A4B12');
    }

    drawMapleLeaf(ctx, lastSlot.x + 14, lastSlot.y + lastSlot.height - 6, 38, -0.35, '#C44A21', '#6E230E');
    drawMapleLeaf(ctx, width - 64, footerY + 74, 22, 0.45, '#D46A2E', '#6E230E');
    drawMapleLeaf(ctx, 64, footerY + 74, 22, -0.45, '#DE9C38', '#7D4C12');
  } else if (motif === 'spring') {
    // Graceful sakura branch arching across top-left of Frame 01!
    ctx.save();
    ctx.strokeStyle = '#6E4A50';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(firstSlot.x - 32, firstSlot.y + 22);
    ctx.quadraticCurveTo(firstSlot.x + 42, firstSlot.y + 6, firstSlot.x + 116, firstSlot.y + 28);
    ctx.stroke();
    ctx.restore();

    drawSakuraFlower(ctx, firstSlot.x + 18, firstSlot.y + 14, 30, 0.2);
    drawSakuraFlower(ctx, firstSlot.x + 68, firstSlot.y + 18, 22, -0.35);
    drawSakuraFlower(ctx, firstSlot.x + 106, firstSlot.y + 28, 17, 0.6);

    // Drifting sakura petals overlapping photo corners
    drawSakuraPetal(ctx, firstSlot.x + firstSlot.width - 16, firstSlot.y + 22, 13, 0.65);
    if (slots.length > 1) {
      drawSakuraFlower(ctx, midSlot.x + midSlot.width - 8, midSlot.y + midSlot.height - 6, 26, -0.2);
      drawSakuraPetal(ctx, midSlot.x + 18, midSlot.y + 22, 12, -0.5);
    }
    drawSakuraFlower(ctx, lastSlot.x + 16, lastSlot.y + lastSlot.height - 10, 26, 0.4);
    drawSakuraPetal(ctx, lastSlot.x + 56, lastSlot.y + lastSlot.height - 26, 10, 1.1);
    drawSakuraFlower(ctx, 64, footerY + 74, 18, 0.15);
    drawSakuraFlower(ctx, width - 64, footerY + 74, 18, -0.25);
  } else if (motif === 'summer') {
    // Palm fronds arching across the top-right of Frame 01 and lower-left of last frame!
    drawPalmFrond(ctx, firstSlot.x + firstSlot.width + 26, firstSlot.y - 10, 148, Math.PI - 0.32, 1);
    drawPalmFrond(ctx, firstSlot.x - 24, firstSlot.y + 24, 108, 0.28, -1);

    if (slots.length > 1) {
      drawPalmFrond(ctx, lastSlot.x - 22, lastSlot.y + lastSlot.height - 10, 126, -0.38, 1);
    }

    // Coastal sun emblem overlapping top-left corner & footer
    drawCoastalSun(ctx, firstSlot.x + 22, firstSlot.y + 20, 20, accentHex);
    drawCoastalSun(ctx, 64, footerY + 74, 16, accentHex);
    drawCoastalSun(ctx, width - 64, footerY + 74, 16, accentHex);
  }

  ctx.restore();
}

function drawLightDustInRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
): void {
  const rand = seededRandom(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const speckCount = 16;
  for (let i = 0; i < speckCount; i++) {
    const px = x + rand() * w;
    const py = y + rand() * h;
    const r = 0.6 + rand() * 1.4;
    const alpha = 0.18 + rand() * 0.28;
    ctx.fillStyle = `rgba(248, 244, 234, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(248, 244, 234, 0.22)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 2; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * h;
    const len = 10 + rand() * 18;
    const ang = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + Math.cos(ang + 0.4) * (len * 0.5),
      sy + Math.sin(ang + 0.4) * (len * 0.5),
      sx + Math.cos(ang) * len,
      sy + Math.sin(ang) * len,
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawHeartOutline(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  const s = size;
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.1, -s * 0.15, -s * 0.78, -s * 0.1, -s * 0.78, s * 0.32);
  ctx.bezierCurveTo(-s * 0.78, s * 0.72, -s * 0.22, s * 0.96, 0, s * 1.15);
  ctx.bezierCurveTo(s * 0.22, s * 0.96, s * 0.78, s * 0.72, s * 0.78, s * 0.32);
  ctx.bezierCurveTo(s * 0.78, -s * 0.1, s * 0.1, -s * 0.15, 0, s * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawStamps(
  ctx: CanvasRenderingContext2D,
  stamps: StampId[],
  width: number,
  height: number,
  footerY: number,
  inkHex: string,
  isDark: boolean,
): void {
  if (stamps.length === 0) return;

  for (const stamp of stamps) {
    if (stamp === 'tape') {
      ctx.save();
      const tapeW = Math.min(180, width * 0.32);
      const tapeH = 34;
      ctx.translate(width / 2, 16);
      ctx.rotate(-0.025);
      ctx.fillStyle = isDark
        ? 'rgba(235, 228, 211, 0.24)'
        : 'rgba(222, 213, 193, 0.62)';
      ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      ctx.strokeStyle = isDark
        ? 'rgba(244, 241, 234, 0.18)'
        : 'rgba(24, 23, 21, 0.09)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      ctx.restore();
    } else if (stamp === 'star') {
      drawFourPointStar(ctx, 64, footerY + 54, 15, 4.2, inkHex);
    } else if (stamp === 'sparkle') {
      drawFourPointStar(ctx, width - 58, 26, 11, 3, inkHex);
      drawFourPointStar(ctx, width - 80, 38, 6.5, 2, inkHex);
    } else if (stamp === 'heart') {
      drawHeartOutline(ctx, width - 68, footerY + 38, 17, inkHex);
    } else if (stamp === 'approved') {
      ctx.save();
      ctx.translate(width - 118, height - 60);
      ctx.rotate(-0.11);
      const stampColor = isDark
        ? 'rgba(242, 98, 46, 0.85)'
        : 'rgba(217, 56, 30, 0.82)';
      ctx.strokeStyle = stampColor;
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, -68, -20, 136, 40, 3);
      ctx.stroke();

      ctx.strokeStyle = stampColor;
      ctx.lineWidth = 0.8;
      drawRoundedRectPath(ctx, -64, -16, 128, 32, 2);
      ctx.stroke();

      ctx.fillStyle = stampColor;
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('APPROVED', 0, -3);
      ctx.font = '500 8.5px "IBM Plex Mono", monospace';
      ctx.fillText('KOMA ARCHIVE', 0, 9);
      ctx.restore();
    }
  }
}

/**
 * Renders a complete KOMA BOOTH photo strip onto the target canvas at full print resolution
 * (or scaled cleanly via `scale` for live preview & animated GIF/video export),
 * including layered 3D seasonal depth overlaps and user-placed drag-and-drop stickers.
 */
export function renderStripToCanvas(
  canvas: HTMLCanvasElement,
  layoutId: LayoutId,
  frames: (StripFrameInput | null)[],
  options: CustomizationOptions,
  scale = 1,
  animationTickSeed = 0,
  includePlacedStickers = true,
): void {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[options.finish];

  const outW = Math.round(layout.canvasWidth * scale);
  const outH = Math.round(layout.canvasHeight * scale);
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Paper surface fill
  ctx.fillStyle = finish.paperHex;
  ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

  ctx.strokeStyle = finish.isDark
    ? 'rgba(244, 241, 234, 0.08)'
    : 'rgba(24, 23, 21, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, layout.canvasWidth - 2, layout.canvasHeight - 2);

  // 2. Layer A: Contact Sheet sprockets or Seasonal paper backdrop (behind photos)
  if (finish.hasSprockets) {
    drawContactSheetSprockets(
      ctx,
      layout.canvasWidth,
      layout.canvasHeight,
      finish.inkHex,
      finish.mutedInkHex,
    );
  }
  if (finish.seasonalMotif) {
    drawSeasonalBackdrop(
      ctx,
      finish.seasonalMotif,
      layout.canvasWidth,
      layout.canvasHeight,
      finish.accentHex,
    );
  }

  // 3. Photo frames + exact cover-crop + pixel-level film grading
  let latestTimestamp = Date.now();
  layout.slots.forEach((slot, idx) => {
    const frame = frames[idx] ?? null;
    if (frame?.capturedAt) {
      latestTimestamp = frame.capturedAt;
    }

    if (frame) {
      drawImageCover(
        ctx,
        frame.source,
        frame.width,
        frame.height,
        slot.x,
        slot.y,
        slot.width,
        slot.height,
        false,
      );

      ctx.restore();
      applyFilmFilterToRegion(
        ctx,
        slot.x * scale,
        slot.y * scale,
        slot.width * scale,
        slot.height * scale,
        options.filter,
        options.filmGrain,
        101 + idx * 37 + animationTickSeed * 13,
      );
      ctx.save();
      ctx.scale(scale, scale);

      if (options.lightDust) {
        drawLightDustInRect(
          ctx,
          slot.x,
          slot.y,
          slot.width,
          slot.height,
          900 + idx * 71,
        );
      }
    } else {
      ctx.fillStyle = finish.isDark ? '#1E1D1B' : '#E6E0D3';
      ctx.fillRect(slot.x, slot.y, slot.width, slot.height);
    }

    ctx.strokeStyle = finish.photoBorderHex;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);

    if (options.showFrameNumbers) {
      ctx.fillStyle = finish.mutedInkHex;
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(slot.label, slot.x + slot.width, slot.y + slot.height + 6);
    }
  });

  // 4. Quartz analog date stamp on lower-right corner of final frame
  if (options.showDateStamp && options.dateStyle === 'quartz') {
    const lastSlot = layout.slots[layout.slots.length - 1];
    const dateText = formatAnalogDate(latestTimestamp, 'quartz');
    ctx.save();
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(20, 10, 4, 0.72)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = finish.quartzDateHex;
    ctx.fillText(
      dateText,
      lastSlot.x + lastSlot.width - 16,
      lastSlot.y + lastSlot.height - 14,
    );
    ctx.restore();
  }

  // 5. Layer B: FOREGROUND SEASONAL DEPTH OVERLAP (overlaps photo edges & corners!)
  if (finish.seasonalMotif) {
    drawSeasonalForegroundDepth(
      ctx,
      finish.seasonalMotif,
      layout.canvasWidth,
      layout.footerY,
      layout.slots,
      finish.accentHex,
    );
  }

  // 6. Editorial Footer: hairline rule, custom note, brand mark, edition/date metadata
  const marginX = layout.slots[0].x;
  const contentW = layout.canvasWidth - marginX * 2;
  const ruleY = layout.footerY + 26;

  ctx.strokeStyle = finish.isDark
    ? 'rgba(244, 241, 234, 0.18)'
    : 'rgba(24, 23, 21, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(marginX, ruleY);
  ctx.lineTo(marginX + contentW, ruleY);
  ctx.stroke();

  const cleanCaption = options.caption.trim();
  const isPolaroid = layoutId === 'polaroid';
  const centerX = layout.canvasWidth / 2;

  if (cleanCaption) {
    ctx.fillStyle = finish.inkHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = isPolaroid
      ? '400 44px "Instrument Serif", Georgia, serif'
      : '500 18px "IBM Plex Mono", monospace';
    const displayCaption = isPolaroid ? cleanCaption : cleanCaption.toUpperCase();
    ctx.fillText(displayCaption, centerX, ruleY + (isPolaroid ? 78 : 54), contentW - 24);
  }

  const brandY = layout.canvasHeight - (isPolaroid ? 86 : 64);
  ctx.fillStyle = finish.inkHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 400 30px "Instrument Serif", Georgia, serif';
  ctx.fillText('Koma Booth', centerX, cleanCaption ? brandY : ruleY + (isPolaroid ? 86 : 64));

  const metaY = layout.canvasHeight - 30;
  ctx.fillStyle = finish.mutedInkHex;
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const baseEdition = finish.editionStamp ?? `35MM ARCHIVE · ${layout.shortLabel}`;
  const monoDate =
    options.showDateStamp && options.dateStyle === 'mono'
      ? ` · ${formatAnalogDate(latestTimestamp, 'mono')}`
      : '';
  ctx.fillText(`${baseEdition}${monoDate}`, centerX, metaY);

  // 7. Minimalist preset stamps
  drawStamps(
    ctx,
    options.stamps,
    layout.canvasWidth,
    layout.canvasHeight,
    layout.footerY,
    finish.inkHex,
    finish.isDark,
  );

  // 8. User-placed Drag-and-Drop Stickers (rendered right on top of photos & card!)
  if (includePlacedStickers && options.stickers.length > 0) {
    for (const placed of options.stickers) {
      const def = STICKERS[placed.stickerId];
      if (!def) continue;
      const cx = placed.x * layout.canvasWidth;
      const cy = placed.y * layout.canvasHeight;
      drawStickerOnCanvas(
        ctx,
        placed.stickerId,
        cx,
        cy,
        def.baseSize * placed.scale,
        placed.rotation,
      );
    }
  }

  ctx.restore();
}
