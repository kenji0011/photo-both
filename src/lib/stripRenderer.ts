import type {
  CustomizationOptions,
  LayoutId,
  LayoutSlotRect,
  StampId,
} from '../types/booth';
import { drawImageCover } from './cropMath';
import { applyFilmFilterToRegion } from './filters';
import { PAPER_FINISHES, type ThemeMotif } from './finishes';
import { LAYOUTS, getEffectiveLayout } from './layouts';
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

  // 3D radial-shaded bauble sphere
  const grad = ctx.createRadialGradient(
    x - r * 0.34,
    cy - r * 0.34,
    r * 0.12,
    x,
    cy,
    r,
  );
  if (color === '#C92D24') {
    grad.addColorStop(0, '#F06458');
    grad.addColorStop(0.5, '#C82820');
    grad.addColorStop(1, '#6D100C');
  } else {
    grad.addColorStop(0, '#FFF0C2');
    grad.addColorStop(0.5, '#D9AD4E');
    grad.addColorStop(1, '#8A6118');
  }

  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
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
  ctx.moveTo(0, -2);
  ctx.lineTo(15, -10);
  ctx.moveTo(0, -2);
  ctx.lineTo(-15, -10);
  ctx.stroke();
  ctx.restore();
}

function drawGinkgoLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const s = size / 28;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(0, 3);
  ctx.bezierCurveTo(-18, 0, -24, -18, -12, -22);
  ctx.bezierCurveTo(-5, -24, -1, -18, 0, -13);
  ctx.bezierCurveTo(1, -18, 5, -24, 12, -22);
  ctx.bezierCurveTo(24, -18, 18, 0, 0, 3);
  ctx.closePath();
  ctx.fillStyle = '#E2A43C';
  ctx.fill();
  ctx.strokeStyle = '#855212';
  ctx.lineWidth = 1.6;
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
    const pGrad = ctx.createLinearGradient(0, 0, 0, -34);
    pGrad.addColorStop(0, '#F2A4BC');
    pGrad.addColorStop(0.6, '#FCE1EA');
    pGrad.addColorStop(1, '#FFF7F9');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-13, -8, -14, -28, -3.5, -34);
    ctx.lineTo(0, -27);
    ctx.lineTo(3.5, -34);
    ctx.bezierCurveTo(14, -28, 13, -8, 0, 0);
    ctx.closePath();
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = '#CF718B';
    ctx.lineWidth = 1.3;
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

function drawNotchedCornerFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  notch: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + notch, y);
  ctx.lineTo(x + w - notch, y);
  ctx.arc(x + w, y, notch, Math.PI, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - notch);
  ctx.arc(x + w, y + h, notch, -Math.PI / 2, Math.PI, true);
  ctx.lineTo(x + notch, y + h);
  ctx.arc(x, y + h, notch, 0, -Math.PI / 2, true);
  ctx.lineTo(x, y + notch);
  ctx.arc(x, y, notch, Math.PI / 2, 0, true);
  ctx.closePath();
}

function drawCinemaTicketBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  headerOffset: number,
  slotCount: number,
  timestamp: number,
): void {
  const wine = '#5E1216';
  const cream = '#FAF4E8';
  const ink = '#631418';
  const muted = '#8A393D';

  ctx.save();

  // 1. Deep burgundy wine outer bleed
  ctx.fillStyle = wine;
  ctx.fillRect(0, 0, width, height);

  // 2. Inner cream perforated ticket body
  const padX = 24;
  const padY = 20;
  const cardX = padX;
  const cardY = padY;
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  ctx.fillStyle = cream;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 10);
  ctx.fill();

  // 3. Semicircular scalloped ticket perforations down left & right edges
  const scallopR = 11;
  const scallopPitch = 36;
  ctx.fillStyle = wine;
  for (let sy = cardY + 34; sy < cardY + cardH - 28; sy += scallopPitch) {
    ctx.beginPath();
    ctx.arc(cardX, sy, scallopR, -Math.PI / 2, Math.PI / 2, false);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cardX + cardW, sy, scallopR, Math.PI / 2, (3 * Math.PI) / 2, false);
    ctx.fill();
  }

  // 4. Vintage concave notched-corner double border + antique brass rivets
  const frameX = cardX + 16;
  const frameY = cardY + 14;
  const frameW = cardW - 32;
  const frameH = cardH - 28;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  drawNotchedCornerFrame(ctx, frameX, frameY, frameW, frameH, 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(99, 20, 24, 0.32)';
  ctx.lineWidth = 1;
  drawNotchedCornerFrame(ctx, frameX + 5, frameY + 5, frameW - 10, frameH - 10, 15);
  ctx.stroke();

  // Four antique brass-gold corner ticket rivets
  const rivets = [
    [frameX + 14, frameY + 14],
    [frameX + frameW - 14, frameY + 14],
    [frameX + 14, frameY + frameH - 14],
    [frameX + frameW - 14, frameY + frameH - 14],
  ];
  ctx.fillStyle = '#C99846';
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Dedicated "Theater Show" Vintage Ticket Stub Header above Frame 01
  if (headerOffset > 0) {
    const cx = width / 2;
    const starY = frameY + 22;

    // 3 tiny stars emblem
    drawFourPointStar(ctx, cx, starY - 2, 7.5, 2.4, ink);
    drawFourPointStar(ctx, cx - 22, starY + 2, 5, 1.7, ink);
    drawFourPointStar(ctx, cx + 22, starY + 2, 5, 1.7, ink);

    // Script-like italic editorial headline
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 400 54px "Instrument Serif", Georgia, serif';
    ctx.fillText('Theater Show', cx, frameY + 62);

    // Structured vintage ticket stub table (ROW | SHOW | DATE & TIME)
    const tableX = frameX + 16;
    const tableW = frameW - 32;
    const tableY = frameY + 96;
    const tableH = 78;

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(tableX, tableY, tableW, tableH);

    const col1W = Math.round(tableW * 0.22);
    const col2W = Math.round(tableW * 0.22);
    const col3X = tableX + col1W + col2W;
    const col3W = tableW - col1W - col2W;

    // Column dividers
    ctx.beginPath();
    ctx.moveTo(tableX + col1W, tableY);
    ctx.lineTo(tableX + col1W, tableY + tableH);
    ctx.moveTo(col3X, tableY);
    ctx.lineTo(col3X, tableY + tableH);
    // Horizontal divider inside date/time right cell
    ctx.moveTo(col3X, tableY + tableH * 0.52);
    ctx.lineTo(tableX + tableW, tableY + tableH * 0.52);
    ctx.stroke();

    // Cell 1: ROW B2
    ctx.fillStyle = muted;
    ctx.font = '500 13px "Instrument Serif", Georgia, serif';
    ctx.fillText('Row', tableX + col1W / 2, tableY + 18);
    ctx.fillStyle = ink;
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.fillText('B2', tableX + col1W / 2, tableY + 51);

    // Cell 2: SHOW 04
    ctx.fillStyle = muted;
    ctx.font = '500 13px "Instrument Serif", Georgia, serif';
    ctx.fillText('Show', tableX + col1W + col2W / 2, tableY + 18);
    ctx.fillStyle = ink;
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.fillText(
      String(slotCount).padStart(2, '0'),
      tableX + col1W + col2W / 2,
      tableY + 51,
    );

    // Cell 3: Live formatted day & time
    const d = new Date(timestamp);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
    const monthDay = d.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'long',
    });
    const hhmm = `${String(d.getHours()).padStart(2, '0')}.${String(
      d.getMinutes(),
    ).padStart(2, '0')}`;

    ctx.fillStyle = ink;
    ctx.font = 'italic 400 22px "Instrument Serif", Georgia, serif';
    ctx.fillText(`${weekday}, ${monthDay}`, col3X + col3W / 2, tableY + 21, col3W - 14);
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillText(hhmm, col3X + col3W / 2, tableY + 58);

    // Subtle dashed tear-off perforation line right under the ticket stub table
    ctx.save();
    ctx.strokeStyle = 'rgba(99, 20, 24, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(frameX + 12, tableY + tableH + 14);
    ctx.lineTo(frameX + frameW - 12, tableY + tableH + 14);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSketchStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rot: number,
  filled = false,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.44;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = 'rgba(244, 241, 234, 0.9)';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawSketchButterfly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rot: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const s = size / 44;
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.88)';
  ctx.fillStyle = 'rgba(244, 241, 234, 0.14)';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Upper wings
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.bezierCurveTo(-14, -30, -40, -18, -26, 4);
  ctx.bezierCurveTo(-18, 10, -6, 6, 0, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.bezierCurveTo(14, -30, 40, -18, 26, 4);
  ctx.bezierCurveTo(18, 10, 6, 6, 0, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower wings
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-22, 6, -24, 26, -8, 24);
  ctx.bezierCurveTo(-2, 22, -1, 12, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(22, 6, 24, 26, 8, 24);
  ctx.bezierCurveTo(2, 22, 1, 12, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body & antennae
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 14);
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(-5, -18, -9, -19);
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(5, -18, 9, -19);
  ctx.stroke();
  ctx.restore();
}

function drawSketchHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rot: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const s = size / 32;
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.9)';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-28, 4, -30, -18, -12, -20);
  ctx.bezierCurveTo(-3, -21, 0, -10, 0, -8);
  ctx.bezierCurveTo(0, -10, 3, -21, 12, -20);
  ctx.bezierCurveTo(30, -18, 28, 4, 0, 22);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** Layer A: Subtle paper backdrop borders & ambient textures drawn behind photos */
function drawSeasonalBackdrop(
  ctx: CanvasRenderingContext2D,
  motif: ThemeMotif,
  width: number,
  height: number,
  accentHex: string,
  headerOffset: number,
  slotCount: number,
  timestamp: number,
): void {
  ctx.save();
  const rand = seededRandom(motif.charCodeAt(0) * 131 + width);

  if (motif === 'cinema') {
    drawCinemaTicketBackdrop(
      ctx,
      width,
      height,
      headerOffset,
      slotCount,
      timestamp,
    );
  } else if (motif === 'midnight') {
    // Authentic retro dark film negative amber markings along top & left margin
    ctx.fillStyle = '#D8B46C';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PHOTOBOOTH', width / 2, 34);

    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('KOMA & CO.', width - 48, 34);

    // Subtle vertical Kodak/Koma edge codes down the left side
    ctx.fillStyle = 'rgba(216, 180, 108, 0.78)';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    const edgeLabels = ['KOMA 400', '23A · 35MM', 'KOMA 400'];
    edgeLabels.forEach((lbl, idx) => {
      const ly = Math.round(height * (0.28 + idx * 0.26));
      ctx.save();
      ctx.translate(28, ly);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(lbl, 0, 0);
      ctx.restore();
    });

    // Subtle analog white micro-specks along the black border
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(244, 241, 234, ${(0.08 + rand() * 0.18).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rand() * width, rand() * height, 0.9 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'christmas') {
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
 * seasonal ornaments, pine boughs, maple leaves, sakura branches, palm fronds, and
 * Y2K Midnight hand-drawn chalk doodles physically overlap photo corners & gutters!
 */
function drawSeasonalForegroundDepth(
  ctx: CanvasRenderingContext2D,
  motif: ThemeMotif,
  width: number,
  footerY: number,
  slots: LayoutSlotRect[],
  accentHex: string,
): void {
  if (motif === 'cinema') return;

  const firstSlot = slots[0];
  const lastSlot = slots[slots.length - 1];
  const midSlot = slots[Math.min(1, slots.length - 1)];

  ctx.save();
  ctx.shadowColor = 'rgba(16, 12, 8, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  if (motif === 'midnight') {
    // Hand-drawn chalk/white-ink Y2K stars, chrome 4-point sparkles, butterflies, & hearts!
    drawSketchStar(ctx, firstSlot.x + 14, firstSlot.y - 4, 24, -0.2);
    drawFourPointStar(ctx, firstSlot.x + 58, firstSlot.y - 16, 15, 3.6, '#F4F1EA');
    drawSketchStar(ctx, firstSlot.x - 10, firstSlot.y + 34, 16, 0.35);
    drawFourPointStar(ctx, width - 92, firstSlot.y - 12, 10, 2.5, '#E5C478');

    // Butterflies overlapping top-right & mid-left edges
    drawSketchButterfly(ctx, width - 58, firstSlot.y + 18, 44, 0.32);
    drawSketchButterfly(
      ctx,
      firstSlot.x - 4,
      Math.round(footerY * 0.68),
      42,
      -0.25,
    );

    // Mid-left cluster of hollow stars
    const midY = Math.round(footerY * 0.36);
    drawSketchStar(ctx, firstSlot.x + 8, midY, 22, 0.18);
    drawSketchStar(ctx, firstSlot.x - 14, midY + 34, 15, -0.3);

    // Right-side hand-drawn hearts overlapping photo borders
    drawSketchHeart(ctx, width - 48, midY + 18, 22, 0.2);
    drawSketchHeart(ctx, width - 78, midY - 2, 13, -0.25);
    drawSketchHeart(ctx, width - 54, Math.round(footerY * 0.68), 26, -0.18);

    // Bottom-left star constellation & bottom-right heart + gold sparkle
    drawSketchStar(ctx, firstSlot.x + 14, lastSlot.y + lastSlot.height - 14, 24, -0.15);
    drawFourPointStar(ctx, firstSlot.x + 54, lastSlot.y + lastSlot.height + 6, 11, 2.8, '#F4F1EA');
    drawSketchHeart(ctx, width - 58, lastSlot.y + lastSlot.height - 6, 22, 0.15);
    drawFourPointStar(ctx, width - 86, lastSlot.y + lastSlot.height - 28, 10, 2.5, '#E5C478');
  } else if (motif === 'christmas') {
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
    // Layered pressed maple leaves & golden ginkgo fans physically overlapping photo corners!
    drawGinkgoLeaf(ctx, firstSlot.x + 54, firstSlot.y - 4, 26, 0.45);
    drawMapleLeaf(ctx, firstSlot.x + 12, firstSlot.y + 10, 42, -0.45, '#C44820', '#6B200B');
    drawMapleLeaf(ctx, firstSlot.x + firstSlot.width - 10, firstSlot.y + 14, 34, 0.55, '#D4682A', '#6E240E');

    if (slots.length > 1) {
      drawMapleLeaf(ctx, midSlot.x + midSlot.width - 8, midSlot.y + midSlot.height - 4, 36, 0.72, '#B33E1D', '#5A1A09');
      drawGinkgoLeaf(ctx, midSlot.x + 8, midSlot.y + midSlot.height + 6, 26, -0.75);
    }

    drawGinkgoLeaf(ctx, lastSlot.x + 54, lastSlot.y + lastSlot.height + 4, 24, 0.6);
    drawMapleLeaf(ctx, lastSlot.x + 14, lastSlot.y + lastSlot.height - 6, 38, -0.35, '#C44820', '#6B200B');
    drawMapleLeaf(ctx, width - 64, footerY + 74, 22, 0.45, '#D4682A', '#6E240E');
    drawGinkgoLeaf(ctx, 64, footerY + 74, 20, -0.45);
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
  const baseLayout = LAYOUTS[layoutId];
  const geom = getEffectiveLayout(layoutId, options.finish);
  const finish = PAPER_FINISHES[options.finish];

  const outW = Math.round(geom.canvasWidth * scale);
  const outH = Math.round(geom.canvasHeight * scale);
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  let latestTimestamp = Date.now();
  for (const frame of frames) {
    if (frame?.capturedAt) latestTimestamp = frame.capturedAt;
  }

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Paper surface fill
  ctx.fillStyle = finish.paperHex;
  ctx.fillRect(0, 0, geom.canvasWidth, geom.canvasHeight);

  ctx.strokeStyle = finish.isDark
    ? 'rgba(244, 241, 234, 0.08)'
    : 'rgba(24, 23, 21, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, geom.canvasWidth - 2, geom.canvasHeight - 2);

  // 2. Layer A: Contact Sheet sprockets or Theme/Seasonal paper backdrop (behind photos)
  if (finish.hasSprockets) {
    drawContactSheetSprockets(
      ctx,
      geom.canvasWidth,
      geom.canvasHeight,
      finish.inkHex,
      finish.mutedInkHex,
    );
  }
  if (finish.seasonalMotif) {
    drawSeasonalBackdrop(
      ctx,
      finish.seasonalMotif,
      geom.canvasWidth,
      geom.canvasHeight,
      finish.accentHex,
      geom.headerOffset,
      baseLayout.slotCount,
      latestTimestamp,
    );
  }

  // 3. Photo frames + exact cover-crop + pixel-level film grading
  geom.slots.forEach((slot, idx) => {
    const frame = frames[idx] ?? null;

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

    // Subtle recessed archival mat inner shadow inside each photo window for physical cardstock depth
    ctx.save();
    const topMat = ctx.createLinearGradient(slot.x, slot.y, slot.x, slot.y + 10);
    topMat.addColorStop(
      0,
      finish.isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(24, 18, 12, 0.2)',
    );
    topMat.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topMat;
    ctx.fillRect(slot.x, slot.y, slot.width, 10);

    const leftMat = ctx.createLinearGradient(slot.x, slot.y, slot.x + 8, slot.y);
    leftMat.addColorStop(
      0,
      finish.isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(24, 18, 12, 0.12)',
    );
    leftMat.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftMat;
    ctx.fillRect(slot.x, slot.y, 8, slot.height);
    ctx.restore();

    ctx.strokeStyle = finish.photoBorderHex;
    ctx.lineWidth = finish.seasonalMotif === 'cinema' ? 2 : 1.5;
    ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);

    if (options.showFrameNumbers && finish.seasonalMotif !== 'cinema') {
      ctx.fillStyle = finish.mutedInkHex;
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(slot.label, slot.x + slot.width, slot.y + slot.height + 6);
    }
  });

  // 4. Quartz analog date stamp on lower-right corner of final frame
  if (options.showDateStamp && options.dateStyle === 'quartz') {
    const lastSlot = geom.slots[geom.slots.length - 1];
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

  // 5. Layer B: FOREGROUND DEPTH OVERLAP (overlaps photo edges & corners!)
  if (finish.seasonalMotif) {
    drawSeasonalForegroundDepth(
      ctx,
      finish.seasonalMotif,
      geom.canvasWidth,
      geom.footerY,
      geom.slots,
      finish.accentHex,
    );
  }

  // 6. Editorial Footer: hairline rule, custom note, brand mark, edition/date metadata
  const marginX = geom.slots[0].x;
  const contentW = geom.canvasWidth - marginX * 2;
  const ruleY = geom.footerY + 24;
  const cleanCaption = options.caption.trim();
  const isPolaroid = layoutId === 'polaroid';
  const centerX = geom.canvasWidth / 2;

  if (finish.seasonalMotif === 'cinema') {
    // Authentic vintage Cinema Ticket bottom stub footer
    const bannerY = geom.footerY + 34;
    ctx.strokeStyle = finish.inkHex;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(marginX, bannerY - 14);
    ctx.lineTo(marginX + contentW, bannerY - 14);
    ctx.moveTo(marginX, bannerY + 14);
    ctx.lineTo(marginX + contentW, bannerY + 14);
    ctx.stroke();

    ctx.fillStyle = finish.inkHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    const bannerText = cleanCaption
      ? `${cleanCaption.toUpperCase()}  ★  SAVE THE BEST MOMENT`
      : 'SAVE THE BEST MOMENT  ★  SAVE THE BEST MOMENT';
    ctx.fillText(bannerText, centerX, bannerY, contentW - 12);

    // Classic mixed italic serif + bold sans studio signature ("koma studio.")
    const sigY = geom.canvasHeight - 86;
    ctx.fillStyle = finish.inkHex;
    ctx.font = 'italic 400 54px "Instrument Serif", Georgia, serif';
    ctx.fillText('koma studio.', centerX, sigY);
  } else {
    ctx.strokeStyle = finish.isDark
      ? 'rgba(244, 241, 234, 0.18)'
      : 'rgba(24, 23, 21, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginX, ruleY);
    ctx.lineTo(marginX + contentW, ruleY);
    ctx.stroke();

    if (cleanCaption) {
      ctx.fillStyle = finish.inkHex;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = isPolaroid
        ? '400 44px "Instrument Serif", Georgia, serif'
        : '500 18px "IBM Plex Mono", monospace';
      const displayCaption = isPolaroid ? cleanCaption : cleanCaption.toUpperCase();
      ctx.fillText(
        displayCaption,
        centerX,
        ruleY + (isPolaroid ? 78 : geom.footerHeight < 150 ? 28 : 54),
        contentW - 24,
      );
    }

    const brandY =
      geom.canvasHeight - (isPolaroid ? 86 : geom.footerHeight < 150 ? 48 : 64);
    ctx.fillStyle = finish.inkHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 400 30px "Instrument Serif", Georgia, serif';
    ctx.fillText(
      'Koma Booth',
      centerX,
      cleanCaption
        ? brandY
        : ruleY + (isPolaroid ? 86 : geom.footerHeight < 150 ? 40 : 64),
    );

    const metaY = geom.canvasHeight - 24;
    ctx.fillStyle = finish.mutedInkHex;
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const baseEdition =
      finish.editionStamp ?? `35MM ARCHIVE · ${baseLayout.shortLabel}`;
    const monoDate =
      options.showDateStamp && options.dateStyle === 'mono'
        ? ` · ${formatAnalogDate(latestTimestamp, 'mono')}`
        : '';
    ctx.fillText(`${baseEdition}${monoDate}`, centerX, metaY);
  }

  // 7. Minimalist preset stamps
  drawStamps(
    ctx,
    options.stamps,
    geom.canvasWidth,
    geom.canvasHeight,
    geom.footerY,
    finish.inkHex,
    finish.isDark,
  );

  // 8. User-placed Drag-and-Drop Stickers (rendered right on top of photos & card!)
  if (includePlacedStickers && options.stickers.length > 0) {
    for (const placed of options.stickers) {
      const def = STICKERS[placed.stickerId];
      if (!def) continue;
      const cx = placed.x * geom.canvasWidth;
      const cy = placed.y * geom.canvasHeight;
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
