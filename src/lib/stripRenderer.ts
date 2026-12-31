import type {
  CustomizationOptions,
  FilterId,
  LayoutId,
  StampId,
} from '../types/booth';
import { drawImageCover } from './cropMath';
import { applyFilmFilterToRegion } from './filters';
import { PAPER_FINISHES, type ThemeMotif } from './finishes';
import { LAYOUTS, getEffectiveLayout } from './layouts';
import {
  buildFrameFilterCacheKey,
  getCachedFilteredFrame,
  setCachedFilteredFrame,
} from './frameFilterCache';
import { STICKERS, drawStickerOnCanvas } from './stickers';
import {
  drawCinemaTicketOutlineOnCanvas,
  drawThemeOutlineOnCanvas,
} from './themeOutlines';

export interface StripFrameInput {
  source: CanvasImageSource;
  width: number;
  height: number;
  capturedAt?: number;
  /** Per-frame film stock captured with this shot (overridden when options.applyFilterToAll is true) */
  filterId?: FilterId;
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

function drawCinemaTicketBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  headerOffset: number,
  slotCount: number,
  timestamp: number,
  baseMargin: number,
): void {
  const ink = '#631418';
  const muted = '#8A393D';

  ctx.save();

  // 1-4. Canonical burgundy bleed, true-circle scallops, notched double rule, brass rivets & diamonds
  const m = drawCinemaTicketOutlineOnCanvas(ctx, width, height, baseMargin);
  const frameX = m.cinemaFrameInset;
  const frameY = m.cinemaFrameInset;
  const frameW = width - frameX * 2;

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
    ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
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
    ctx.font = '500 13px "Newsreader", Georgia, serif';
    ctx.fillText('Row', tableX + col1W / 2, tableY + 18);
    ctx.fillStyle = ink;
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.fillText('B2', tableX + col1W / 2, tableY + 51);

    // Cell 2: SHOW 04
    ctx.fillStyle = muted;
    ctx.font = '500 13px "Newsreader", Georgia, serif';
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
    ctx.font = 'italic 400 22px "Newsreader", Georgia, serif';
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

/**
 * Maps an SVG viewBox (`vbW × vbH`) into a target rectangle using the exact same
 * `preserveAspectRatio="xMidYMid meet"` transform used by `SeasonalDepthOverlay.tsx`,
 * guaranteeing 1-to-1 identical composition between Card Preview, Print Preview, and exports.
 */
function withSvgBox(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  vbW: number,
  vbH: number,
  draw: () => void,
): void {
  const s = Math.min(boxW / vbW, boxH / vbH);
  const ox = boxX + (boxW - vbW * s) / 2;
  const oy = boxY + (boxH - vbH * s) / 2;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  draw();
  ctx.restore();
}

function drawSvgStarPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(3.3, -4.5);
  ctx.lineTo(12.4, -4);
  ctx.lineTo(5.2, 1.6);
  ctx.lineTo(7.6, 10.6);
  ctx.lineTo(0, 5.4);
  ctx.lineTo(-7.6, 10.6);
  ctx.lineTo(-5.2, 1.6);
  ctx.lineTo(-12.4, -4);
  ctx.lineTo(-3.3, -4.5);
  ctx.closePath();
}

function drawSvgSparklePath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(1.5, -1.5, 12, 0);
  ctx.quadraticCurveTo(1.5, 1.5, 0, 12);
  ctx.quadraticCurveTo(-1.5, 1.5, -12, 0);
  ctx.quadraticCurveTo(-1.5, -1.5, 0, -12);
  ctx.closePath();
}

function drawSvgHeartPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-12, 2, -13, -8, -5, -9);
  ctx.bezierCurveTo(-1, -9.5, 0, -4.5, 0, -3.2);
  ctx.bezierCurveTo(0, -4.5, 1, -9.5, 5, -9);
  ctx.bezierCurveTo(13, -8, 12, 2, 0, 10);
  ctx.closePath();
}

function drawSvgButterfly(ctx: CanvasRenderingContext2D, withBody = false): void {
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.bezierCurveTo(-7, -15, -20, -9, -13, 2);
  ctx.bezierCurveTo(-9, 6, -3, 3, 0, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.bezierCurveTo(7, -15, 20, -9, 13, 2);
  ctx.bezierCurveTo(9, 6, 3, 3, 0, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(-11, 3, -12, 13, -4.5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(11, 3, 12, 13, 4.5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (withBody) {
    ctx.save();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 10);
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(-4, -14, -7, -15);
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(4, -14, 7, -15);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSvgMaple(
  ctx: CanvasRenderingContext2D,
  fill: string,
  stroke: string,
  withVeins = false,
): void {
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(4, -10);
  ctx.lineTo(15, -15);
  ctx.lineTo(10, -3);
  ctx.lineTo(21, 2.5);
  ctx.lineTo(8, 8);
  ctx.lineTo(10, 16);
  ctx.lineTo(0, 11);
  ctx.lineTo(-10, 16);
  ctx.lineTo(-8, 8);
  ctx.lineTo(-21, 2.5);
  ctx.lineTo(-10, -3);
  ctx.lineTo(-15, -15);
  ctx.lineTo(-4, -10);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 18);
  if (withVeins) {
    ctx.moveTo(0, -2);
    ctx.lineTo(10, -8);
    ctx.moveTo(0, -2);
    ctx.lineTo(-10, -8);
  }
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawSvgGinkgo(
  ctx: CanvasRenderingContext2D,
  fill: string,
  stroke: string,
): void {
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 2);
  ctx.bezierCurveTo(-14, 0, -18, -14, -10, -18);
  ctx.bezierCurveTo(-4, -20, -1, -15, 0, -11);
  ctx.bezierCurveTo(1, -15, 4, -20, 10, -18);
  ctx.bezierCurveTo(18, -14, 14, 0, 0, 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

function drawSvgSakuraBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  rotDeg = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.scale(s, s);

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * 72 * Math.PI) / 180);
    const grad = ctx.createLinearGradient(0, 0, 0, -17);
    grad.addColorStop(0, '#F2A4BC');
    grad.addColorStop(0.6, '#FCE1EA');
    grad.addColorStop(1, '#FFF7F9');

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-6.5, -4, -7, -14, -2, -17);
    ctx.lineTo(0, -13);
    ctx.lineTo(2, -17);
    ctx.bezierCurveTo(7, -14, 6.5, -4, 0, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#CF718B';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = '#E8A446';
  ctx.fill();
  ctx.restore();
}

function drawSvgSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  arm: number,
  color: string,
  lineW: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * 60 * Math.PI) / 180);
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(0, arm);
    ctx.stroke();

    ctx.lineWidth = 1.3;
    const tip = arm * 0.78;
    const base = arm * 0.58;
    ctx.beginPath();
    ctx.moveTo(-4, -base);
    ctx.lineTo(0, -tip);
    ctx.lineTo(4, -base);
    ctx.moveTo(-4, base);
    ctx.lineTo(0, tip);
    ctx.lineTo(4, base);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Layer A: Paper backdrop borders & ambient marks drawn behind photos (matched 1-to-1 with Card Preview) */
function drawSeasonalBackdrop(
  ctx: CanvasRenderingContext2D,
  motif: ThemeMotif,
  width: number,
  height: number,
  headerOffset: number,
  slotCount: number,
  timestamp: number,
  baseMargin: number,
): void {
  if (motif === 'cinema') {
    drawCinemaTicketBackdrop(
      ctx,
      width,
      height,
      headerOffset,
      slotCount,
      timestamp,
      baseMargin,
    );
  } else {
    drawThemeOutlineOnCanvas(ctx, motif, width, height, baseMargin);
  }
}

/**
 * Layer B: FOREGROUND DEPTH OVERLAY drawn AFTER photos using exact `SeasonalDepthOverlay`
 * percentage boxes & `xMidYMid meet` scaling so Card Preview and Print exports match 1-to-1!
 */
function drawSeasonalForegroundDepth(
  ctx: CanvasRenderingContext2D,
  motif: ThemeMotif,
  width: number,
  height: number,
): void {
  if (motif === 'cinema') return;

  ctx.save();
  const shadowBase = Math.max(8, Math.round(Math.min(width, height) * 0.016));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(shadowBase * 0.45);
  ctx.shadowBlur = shadowBase;

  if (motif === 'midnight') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';

    // Top-left star + chrome sparkle cluster
    withSvgBox(ctx, width * 0.004, height * 0.008, width * 0.22, height * 0.13, 80, 80, () => {
      ctx.save();
      ctx.translate(22, 22);
      ctx.rotate((-14 * Math.PI) / 180);
      drawSvgStarPath(ctx);
      ctx.fillStyle = 'rgba(244, 241, 234, 0.12)';
      ctx.fill();
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(48, 16);
      ctx.scale(0.72, 0.72);
      drawSvgSparklePath(ctx);
      ctx.fillStyle = '#F4F1EA';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(15, 48);
      ctx.rotate((22 * Math.PI) / 180);
      ctx.scale(0.62, 0.62);
      drawSvgStarPath(ctx);
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });

    // Top-right luminous silver-ink butterfly
    withSvgBox(ctx, width * (1 - 0.21 - 0.004), height * 0.008, width * 0.21, height * 0.12, 76, 76, () => {
      ctx.save();
      ctx.translate(46, 26);
      ctx.rotate((18 * Math.PI) / 180);
      ctx.scale(1.05, 1.05);
      ctx.fillStyle = 'rgba(244, 241, 234, 0.18)';
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      drawSvgButterfly(ctx, true);
      ctx.restore();

      ctx.save();
      ctx.translate(22, 16);
      ctx.scale(0.42, 0.42);
      drawSvgSparklePath(ctx);
      ctx.fillStyle = '#E5C478';
      ctx.fill();
      ctx.restore();
    });

    // Mid-right double hearts
    withSvgBox(ctx, width * (1 - 0.16), height * 0.43, width * 0.16, height * 0.1, 64, 64, () => {
      ctx.save();
      ctx.translate(42, 34);
      ctx.rotate((12 * Math.PI) / 180);
      ctx.scale(1.05, 1.05);
      drawSvgHeartPath(ctx);
      ctx.fillStyle = 'rgba(244, 241, 234, 0.12)';
      ctx.fill();
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(22, 20);
      ctx.rotate((-18 * Math.PI) / 180);
      ctx.scale(0.62, 0.62);
      drawSvgHeartPath(ctx);
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });

    // Lower-left butterfly + star constellation
    withSvgBox(ctx, width * 0.004, height * (1 - 0.095 - 0.12), width * 0.21, height * 0.12, 80, 80, () => {
      ctx.save();
      ctx.translate(26, 28);
      ctx.rotate((-18 * Math.PI) / 180);
      ctx.scale(0.95, 0.95);
      ctx.fillStyle = 'rgba(244, 241, 234, 0.16)';
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      drawSvgButterfly(ctx, false);
      ctx.restore();

      ctx.save();
      ctx.translate(46, 56);
      ctx.rotate((14 * Math.PI) / 180);
      ctx.scale(0.75, 0.75);
      drawSvgStarPath(ctx);
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(18, 60);
      ctx.scale(0.45, 0.45);
      drawSvgSparklePath(ctx);
      ctx.fillStyle = '#F4F1EA';
      ctx.fill();
      ctx.restore();
    });

    // Lower-right heart & sparkle
    withSvgBox(ctx, width * (1 - 0.16 - 0.004), height * (1 - 0.095 - 0.1), width * 0.16, height * 0.1, 64, 64, () => {
      ctx.save();
      ctx.translate(38, 36);
      ctx.rotate((-12 * Math.PI) / 180);
      ctx.scale(0.95, 0.95);
      drawSvgHeartPath(ctx);
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(22, 18);
      ctx.scale(0.45, 0.45);
      drawSvgSparklePath(ctx);
      ctx.fillStyle = '#E5C478';
      ctx.fill();
      ctx.restore();
    });
  } else if (motif === 'christmas') {
    ctx.shadowColor = 'rgba(8, 16, 10, 0.48)';

    // Top-left layered evergreen pine garland + ruby bauble + holly cluster
    withSvgBox(ctx, 0, 0, width * 0.34, height * 0.16, 120, 110, () => {
      ctx.lineCap = 'round';
      // Cedar shadow layer
      ctx.strokeStyle = '#193B28';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.quadraticCurveTo(46, 8, 98, 28);
      ctx.stroke();

      ctx.lineWidth = 3.2;
      const darkNeedles: [number, number, number, number][] = [
        [8, 14, 22, 2], [24, 14, 38, 4], [42, 16, 56, 7], [62, 20, 74, 12],
        [18, 18, 10, 34], [38, 20, 30, 35], [58, 24, 50, 38],
      ];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of darkNeedles) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Bright foreground spruce needle layer
      ctx.strokeStyle = '#36704F';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.quadraticCurveTo(42, 6, 88, 22);
      ctx.stroke();

      ctx.lineWidth = 2.1;
      const lightNeedles: [number, number, number, number][] = [
        [12, 11, 24, 1], [28, 12, 42, 3], [46, 15, 58, 6], [64, 19, 76, 11],
        [16, 14, 6, 27], [36, 16, 28, 29], [54, 20, 46, 32],
      ];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of lightNeedles) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Ruby ornament
      ctx.strokeStyle = '#E5C478';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(26, 16);
      ctx.lineTo(26, 36);
      ctx.stroke();

      ctx.fillStyle = '#E5C478';
      ctx.fillRect(21.5, 34.5, 9, 4.5);

      const rubyGrad = ctx.createRadialGradient(22, 45, 1.8, 26, 49, 11.5);
      rubyGrad.addColorStop(0, '#F06458');
      rubyGrad.addColorStop(0.48, '#C82820');
      rubyGrad.addColorStop(1, '#6D100C');
      ctx.beginPath();
      ctx.arc(26, 49, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = rubyGrad;
      ctx.fill();
      ctx.strokeStyle = '#E5C478';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(22, 45);
      ctx.rotate((-25 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 244, 235, 0.68)';
      ctx.fill();
      ctx.restore();

      // Holly cluster & berries
      ctx.save();
      ctx.translate(18, 22);
      ctx.save();
      ctx.rotate((-25 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(-8, 2, 11, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2A6141';
      ctx.fill();
      ctx.strokeStyle = '#132F1E';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate((22 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(9, 2, 11, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2A6141';
      ctx.fill();
      ctx.strokeStyle = '#132F1E';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      const berries: [number, number, string][] = [
        [-3.5, 3, '#D42F25'],
        [3.5, 3, '#C4241B'],
        [0, -2, '#E03B2F'],
      ];
      for (const [bx, by, col] of berries) {
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(-1, -3.2, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 248, 240, 0.75)';
      ctx.fill();
      ctx.restore();
    });

    // Top-right evergreen pine garland + champagne gold ornament
    withSvgBox(ctx, width * (1 - 0.34), 0, width * 0.34, height * 0.16, 120, 110, () => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#193B28';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(126, 12);
      ctx.quadraticCurveTo(74, 8, 22, 28);
      ctx.stroke();

      ctx.lineWidth = 3.2;
      const darkNeedles: [number, number, number, number][] = [
        [112, 14, 98, 2], [96, 14, 82, 4], [78, 16, 64, 7], [58, 20, 46, 12],
        [102, 18, 110, 34], [82, 20, 90, 35], [62, 24, 70, 38],
      ];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of darkNeedles) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      ctx.strokeStyle = '#36704F';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(124, 10);
      ctx.quadraticCurveTo(78, 6, 32, 22);
      ctx.stroke();

      ctx.lineWidth = 2.1;
      const lightNeedles: [number, number, number, number][] = [
        [108, 11, 96, 1], [92, 12, 78, 3], [74, 15, 62, 6], [56, 19, 44, 11],
        [104, 14, 114, 27], [84, 16, 92, 29], [66, 20, 74, 32],
      ];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of lightNeedles) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Gold ornament
      ctx.strokeStyle = '#E5C478';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(94, 16);
      ctx.lineTo(94, 39);
      ctx.stroke();

      ctx.fillStyle = '#F4EDE0';
      ctx.fillRect(90, 37.5, 8, 4.5);

      const goldGrad = ctx.createRadialGradient(90, 47, 1.8, 94, 51, 11);
      goldGrad.addColorStop(0, '#FFF0C2');
      goldGrad.addColorStop(0.5, '#D9AD4E');
      goldGrad.addColorStop(1, '#8A6118');
      ctx.beginPath();
      ctx.arc(94, 51, 11, 0, Math.PI * 2);
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.strokeStyle = '#F4EDE0';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.save();
      ctx.translate(90, 47);
      ctx.rotate((-25 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 254, 244, 0.8)';
      ctx.fill();
      ctx.restore();
    });

    // Mid-right gold snowflake
    withSvgBox(ctx, width * (1 - 0.15 - 0.004), height * 0.44, width * 0.15, height * 0.09, 64, 64, () => {
      drawSvgSnowflake(ctx, 36, 32, 15, '#E5C478', 1.7);
    });

    // Lower-left frost snowflake
    withSvgBox(ctx, width * 0.004, height * (1 - 0.09 - 0.1), width * 0.17, height * 0.1, 72, 72, () => {
      drawSvgSnowflake(ctx, 28, 38, 16, 'rgba(244, 237, 224, 0.92)', 1.8);
    });
  } else if (motif === 'autumn') {
    ctx.shadowColor = 'rgba(48, 20, 8, 0.32)';

    // Top-left pressed maple + golden ginkgo cluster
    withSvgBox(ctx, 0, 0, width * 0.28, height * 0.14, 110, 96, () => {
      ctx.save();
      ctx.translate(56, 22);
      ctx.rotate((28 * Math.PI) / 180);
      ctx.scale(0.95, 0.95);
      drawSvgGinkgo(ctx, '#E2A43C', '#855212');
      ctx.restore();

      ctx.save();
      ctx.translate(28, 30);
      ctx.rotate((-24 * Math.PI) / 180);
      ctx.scale(1.25, 1.25);
      drawSvgMaple(ctx, '#C44820', '#6B200B', true);
      ctx.restore();
    });

    // Top-right sienna maple
    withSvgBox(ctx, width * (1 - 0.21), 0, width * 0.21, height * 0.12, 84, 84, () => {
      ctx.save();
      ctx.translate(56, 28);
      ctx.rotate((34 * Math.PI) / 180);
      ctx.scale(1.12, 1.12);
      drawSvgMaple(ctx, '#D4682A', '#6E240E', false);
      ctx.restore();
    });

    // Mid-right layered rust maple
    withSvgBox(ctx, width * (1 - 0.19), height * 0.43, width * 0.19, height * 0.11, 84, 84, () => {
      ctx.save();
      ctx.translate(54, 42);
      ctx.rotate((44 * Math.PI) / 180);
      ctx.scale(1.15, 1.15);
      drawSvgMaple(ctx, '#B33E1D', '#5A1A09', false);
      ctx.restore();
    });

    // Lower-left layered crimson maple + ginkgo fan
    withSvgBox(ctx, 0, height * (1 - 0.09 - 0.13), width * 0.25, height * 0.13, 100, 90, () => {
      ctx.save();
      ctx.translate(52, 60);
      ctx.rotate((36 * Math.PI) / 180);
      ctx.scale(0.88, 0.88);
      drawSvgGinkgo(ctx, '#DF9C36', '#7D4A10');
      ctx.restore();

      ctx.save();
      ctx.translate(28, 48);
      ctx.rotate((-20 * Math.PI) / 180);
      ctx.scale(1.22, 1.22);
      drawSvgMaple(ctx, '#C44820', '#6B200B', false);
      ctx.restore();
    });
  } else if (motif === 'spring') {
    ctx.shadowColor = 'rgba(68, 26, 40, 0.26)';

    // Top-left arching cherry blossom branch + 4 layered gradient blossoms
    withSvgBox(ctx, 0, 0, width * 0.34, height * 0.14, 130, 90, () => {
      ctx.strokeStyle = '#6C464D';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 30);
      ctx.quadraticCurveTo(42, 16, 106, 34);
      ctx.moveTo(38, 22);
      ctx.quadraticCurveTo(56, 10, 74, 14);
      ctx.stroke();

      drawSvgSakuraBlossom(ctx, 28, 26, 1.2, 10);
      drawSvgSakuraBlossom(ctx, 62, 26, 0.92, -18);
      drawSvgSakuraBlossom(ctx, 92, 34, 0.74, 24);
      drawSvgSakuraBlossom(ctx, 68, 13, 0.62, -8);
    });

    // Top-right drifting loose petals
    withSvgBox(ctx, width * (1 - 0.15 - 0.005), height * 0.01, width * 0.15, height * 0.09, 60, 60, () => {
      const drawLoosePetal = (x: number, y: number, rotDeg: number, s: number, fill: string) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((rotDeg * Math.PI) / 180);
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.bezierCurveTo(5, 2, 5, -5, 1.2, -7);
        ctx.lineTo(0, -4.5);
        ctx.lineTo(-1.2, -7);
        ctx.bezierCurveTo(-5, -5, -5, 2, 0, 7);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#CF718B';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      };
      drawLoosePetal(36, 20, 36, 1.2, '#F9D0DE');
      drawLoosePetal(22, 40, -24, 0.95, '#FCE4EC');
    });

    // Mid-right sakura blossom
    withSvgBox(ctx, width * (1 - 0.16 - 0.003), height * 0.43, width * 0.16, height * 0.1, 64, 64, () => {
      drawSvgSakuraBlossom(ctx, 36, 32, 1.1, -14);
    });

    // Lower-left blossom & delicate horizontal twig
    withSvgBox(ctx, 0, height * (1 - 0.09 - 0.11), width * 0.22, height * 0.11, 80, 76, () => {
      ctx.strokeStyle = '#6C464D';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 54);
      ctx.quadraticCurveTo(26, 42, 54, 46);
      ctx.stroke();
      drawSvgSakuraBlossom(ctx, 26, 44, 1.12, 22);
    });
  } else if (motif === 'summer') {
    ctx.shadowColor = 'rgba(15, 38, 48, 0.28)';

    // Top-left terracotta sunburst
    withSvgBox(ctx, width * 0.005, height * 0.006, width * 0.17, height * 0.1, 68, 68, () => {
      ctx.save();
      ctx.translate(28, 28);
      ctx.strokeStyle = '#E07A38';
      ctx.fillStyle = '#E07A38';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 10; i++) {
        const a = (i * 36 * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * 11.5, -Math.cos(a) * 11.5);
        ctx.lineTo(Math.sin(a) * 16.5, -Math.cos(a) * 16.5);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Top-right 2-layer dappled sunlit palm frond
    withSvgBox(ctx, width * (1 - 0.32), 0, width * 0.32, height * 0.15, 120, 100, () => {
      const drawTopRightPalm = (stemColor: string, leafColor: string, stemW: number, leafW: number) => {
        ctx.lineCap = 'round';
        ctx.strokeStyle = stemColor;
        ctx.lineWidth = stemW;
        ctx.beginPath();
        ctx.moveTo(124, 10);
        ctx.quadraticCurveTo(78, 18, 36, 52);
        ctx.stroke();

        ctx.strokeStyle = leafColor;
        ctx.lineWidth = leafW;
        const blades: [number, number, number, number, number, number][] = [
          [104, 14, 92, 2, 76, 6],
          [90, 20, 74, 8, 58, 18],
          [74, 28, 58, 18, 44, 30],
          [102, 18, 106, 34, 92, 46],
          [84, 25, 86, 42, 72, 52],
          [66, 34, 66, 50, 52, 58],
        ];
        ctx.beginPath();
        for (const [x0, y0, cx, cy, x1, y1] of blades) {
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx, cy, x1, y1);
        }
        ctx.stroke();
      };

      ctx.save();
      ctx.translate(-4, 7);
      drawTopRightPalm('rgba(18, 52, 46, 0.26)', 'rgba(18, 52, 46, 0.26)', 3.6, 2.8);
      ctx.restore();

      drawTopRightPalm('#246654', '#368771', 3.4, 2.5);
    });

    // Lower-left sweeping emerald palm frond
    withSvgBox(ctx, 0, height * (1 - 0.085 - 0.13), width * 0.28, height * 0.13, 110, 92, () => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#246654';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-4, 66);
      ctx.quadraticCurveTo(38, 52, 80, 28);
      ctx.stroke();

      ctx.strokeStyle = '#368771';
      ctx.lineWidth = 2.4;
      const blades: [number, number, number, number, number, number][] = [
        [16, 58, 28, 38, 44, 34],
        [34, 50, 46, 32, 62, 30],
        [20, 60, 38, 68, 52, 58],
        [38, 52, 56, 58, 70, 46],
      ];
      ctx.beginPath();
      for (const [x0, y0, cx, cy, x1, y1] of blades) {
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
      }
      ctx.stroke();
    });
  } else if (motif === 'cafe') {
    ctx.shadowColor = 'rgba(37, 53, 40, 0.24)';

    // Top-left roasted coffee bean & warm rising steam wisps
    withSvgBox(ctx, width * 0.004, height * 0.014, width * 0.16, height * 0.09, 64, 64, () => {
      ctx.save();
      ctx.strokeStyle = 'rgba(92, 127, 84, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 18);
      ctx.quadraticCurveTo(18, 11, 23, 5);
      ctx.moveTo(33, 17);
      ctx.quadraticCurveTo(30, 10, 35, 4);
      ctx.stroke();

      ctx.translate(28, 37);
      ctx.rotate((-28 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#5B3824';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#331D10';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.strokeStyle = '#F7F3E7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.bezierCurveTo(3.5, -5, -3.5, 5, 0, 13);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(247, 243, 231, 0.3)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-5, -7);
      ctx.quadraticCurveTo(-7, 0, -5, 7);
      ctx.stroke();
      ctx.restore();
    });

    // Mid-left circular botanical rubber café stamp
    withSvgBox(ctx, width * 0.002, height * 0.44, width * 0.17, height * 0.1, 72, 72, () => {
      ctx.save();
      ctx.shadowColor = 'rgba(37, 53, 40, 0.16)';
      ctx.translate(32, 36);
      ctx.rotate((-14 * Math.PI) / 180);

      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(247, 243, 231, 0.72)';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(92, 127, 84, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([3, 2.5]);
      ctx.beginPath();
      ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(92, 127, 84, 0.46)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(37, 53, 40, 0.42)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-17, -6);
      ctx.lineTo(17, -6);
      ctx.moveTo(-17, 6);
      ctx.lineTo(17, 6);
      ctx.stroke();

      ctx.fillStyle = '#5C7F54';
      ctx.beginPath();
      ctx.arc(0, -11.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(37, 53, 40, 0.82)';
      ctx.font = '700 6.6px "IBM Plex Mono", monospace';
      ctx.fillText('BREWED', 0, 0.5);
      ctx.fillStyle = 'rgba(92, 127, 84, 0.88)';
      ctx.font = '600 5.2px "IBM Plex Mono", monospace';
      ctx.fillText('NO. 04', 0, 12);
      ctx.restore();
    });

    // Lower-right iced matcha takeaway cup
    withSvgBox(
      ctx,
      width * (1 - 0.19 - 0.004),
      height * (1 - 0.075 - 0.12),
      width * 0.19,
      height * 0.12,
      74,
      84,
      () => {
        ctx.save();
        ctx.shadowColor = 'rgba(37, 53, 40, 0.28)';
        ctx.translate(38, 44);
        ctx.rotate((7 * Math.PI) / 180);
        ctx.translate(-38, -44);

        // Straw
        ctx.strokeStyle = '#C96A22';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(44, 6);
        ctx.lineTo(38, 30);
        ctx.stroke();

        // Cup silhouette
        ctx.beginPath();
        ctx.moveTo(20, 26);
        ctx.lineTo(56, 26);
        ctx.lineTo(50, 72);
        ctx.quadraticCurveTo(49, 75, 45, 75);
        ctx.lineTo(31, 75);
        ctx.quadraticCurveTo(27, 75, 26, 72);
        ctx.closePath();
        ctx.fillStyle = '#F7F3E7';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#253528';
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Matcha liquid
        ctx.beginPath();
        ctx.moveTo(22.5, 40);
        ctx.lineTo(53.5, 40);
        ctx.lineTo(49.4, 71.5);
        ctx.quadraticCurveTo(48.8, 73.5, 45.2, 73.5);
        ctx.lineTo(30.8, 73.5);
        ctx.quadraticCurveTo(27.2, 73.5, 26.6, 71.5);
        ctx.closePath();
        ctx.fillStyle = '#7FA36E';
        ctx.fill();

        // Oat-milk swirl layer
        ctx.beginPath();
        ctx.moveTo(21.5, 34);
        ctx.lineTo(54.5, 34);
        ctx.lineTo(53.6, 41);
        ctx.quadraticCurveTo(44, 44, 38, 40);
        ctx.quadraticCurveTo(30, 37, 22.4, 41);
        ctx.closePath();
        ctx.fillStyle = '#EAE0C8';
        ctx.fill();

        // Two translucent ice cubes
        const drawIceCube = (x: number, y: number, w: number, h: number, deg: number) => {
          ctx.save();
          ctx.translate(x + w / 2, y + h / 2);
          ctx.rotate((deg * Math.PI) / 180);
          drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 1.5);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.restore();
        };
        drawIceCube(27, 43, 9, 8, -8);
        drawIceCube(40, 45, 8, 8, 11);

        // Domed lid
        ctx.beginPath();
        ctx.ellipse(38, 22, 17, 11, 0, Math.PI, 0, false);
        ctx.fillStyle = 'rgba(247, 243, 231, 0.68)';
        ctx.fill();
        ctx.strokeStyle = '#253528';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawRoundedRectPath(ctx, 17, 22, 42, 5.5, 2.5);
        ctx.fillStyle = '#F7F3E7';
        ctx.fill();
        ctx.strokeStyle = '#253528';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Kraft paper sleeve
        ctx.beginPath();
        ctx.moveTo(23.2, 51);
        ctx.lineTo(52.8, 51);
        ctx.lineTo(51.2, 63);
        ctx.lineTo(24.8, 63);
        ctx.closePath();
        ctx.fillStyle = '#D6B88D';
        ctx.fill();
        ctx.strokeStyle = '#253528';
        ctx.lineWidth = 1.2;
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.fillStyle = '#253528';
        ctx.beginPath();
        ctx.arc(38, 57, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    );
  } else if (motif === 'valentine') {
    ctx.shadowColor = 'rgba(122, 30, 46, 0.28)';

    // Top-left crimson silk ribbon bow
    withSvgBox(ctx, width * 0.004, height * 0.01, width * 0.19, height * 0.1, 78, 60, () => {
      ctx.save();
      ctx.translate(36, 28);
      ctx.rotate((-12 * Math.PI) / 180);
      ctx.translate(-36, -28);

      ctx.strokeStyle = '#B8293D';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(34, 30);
      ctx.bezierCurveTo(26, 38, 22, 46, 16, 54);
      ctx.moveTo(38, 30);
      ctx.bezierCurveTo(46, 39, 52, 46, 56, 54);
      ctx.stroke();

      ctx.fillStyle = '#C83448';
      ctx.strokeStyle = '#7A1E2E';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(34, 28);
      ctx.bezierCurveTo(22, 14, 10, 20, 14, 31);
      ctx.bezierCurveTo(17, 38, 27, 34, 34, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(38, 28);
      ctx.bezierCurveTo(50, 14, 62, 20, 58, 31);
      ctx.bezierCurveTo(55, 38, 45, 34, 38, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(250, 240, 241, 0.48)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(28, 26);
      ctx.bezierCurveTo(22, 21, 17, 24, 19, 29);
      ctx.moveTo(44, 26);
      ctx.bezierCurveTo(50, 21, 55, 24, 53, 29);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(36, 29, 4.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9C1F31';
      ctx.fill();
      ctx.strokeStyle = '#7A1E2E';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    });

    // Top-right vintage postmark & wavy air-mail cancellation lines
    withSvgBox(
      ctx,
      width * (1 - 0.22 - 0.004),
      height * 0.01,
      width * 0.22,
      height * 0.1,
      92,
      58,
      () => {
        ctx.save();
        ctx.shadowColor = 'rgba(122, 30, 46, 0.16)';
        ctx.translate(48, 28);
        ctx.rotate((6 * Math.PI) / 180);
        ctx.translate(-48, -28);

        ctx.strokeStyle = 'rgba(122, 30, 46, 0.44)';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        for (const y of [20, 27, 34]) {
          ctx.beginPath();
          ctx.moveTo(6, y);
          ctx.quadraticCurveTo(16, y - 4, 26, y);
          ctx.quadraticCurveTo(36, y + 4, 46, y);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(64, 28, 17, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 240, 241, 0.62)';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(122, 30, 46, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(64, 28, 12.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(122, 30, 46, 0.4)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(64, 33);
        ctx.bezierCurveTo(64, 33, 58, 29.2, 58, 25.8);
        ctx.bezierCurveTo(58, 23.8, 59.8, 22.6, 61.7, 23.3);
        ctx.bezierCurveTo(62.8, 23.7, 63.5, 24.5, 64, 25.4);
        ctx.bezierCurveTo(64.5, 24.5, 65.2, 23.7, 66.3, 23.3);
        ctx.bezierCurveTo(68.2, 22.6, 70, 23.8, 70, 25.8);
        ctx.bezierCurveTo(70, 29.2, 64, 33, 64, 33);
        ctx.closePath();
        ctx.fillStyle = 'rgba(184, 41, 61, 0.72)';
        ctx.fill();
        ctx.restore();
      },
    );

    // Lower-right embossed crimson wax seal with ivory heart
    withSvgBox(
      ctx,
      width * (1 - 0.19 - 0.004),
      height * (1 - 0.075 - 0.11),
      width * 0.19,
      height * 0.11,
      76,
      76,
      () => {
        ctx.save();
        ctx.shadowColor = 'rgba(90, 16, 28, 0.34)';
        ctx.beginPath();
        ctx.moveTo(40, 12);
        ctx.bezierCurveTo(48, 11, 56, 15, 61, 22);
        ctx.bezierCurveTo(66, 28, 67, 37, 64, 45);
        ctx.bezierCurveTo(61, 54, 54, 61, 45, 63);
        ctx.bezierCurveTo(36, 65, 26, 62, 20, 55);
        ctx.bezierCurveTo(14, 48, 13, 38, 16, 29);
        ctx.bezierCurveTo(19, 20, 29, 13, 40, 12);
        ctx.closePath();
        ctx.fillStyle = '#A62033';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#7A1E2E';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(40, 38, 19.5, 0, Math.PI * 2);
        ctx.fillStyle = '#B8293D';
        ctx.fill();
        ctx.strokeStyle = '#8C1B2B';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(
          40,
          38,
          18,
          Math.atan2(27 - 38, 25 - 40),
          Math.atan2(21 - 38, 46 - 40),
          false,
        );
        ctx.strokeStyle = 'rgba(255, 224, 228, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(40, 46.5);
        ctx.bezierCurveTo(40, 46.5, 30, 40.5, 30, 34.5);
        ctx.bezierCurveTo(30, 31, 33, 29, 36.2, 30.2);
        ctx.bezierCurveTo(38, 30.9, 39.2, 32.3, 40, 33.8);
        ctx.bezierCurveTo(40.8, 32.3, 42, 30.9, 43.8, 30.2);
        ctx.bezierCurveTo(47, 29, 50, 31, 50, 34.5);
        ctx.bezierCurveTo(50, 40.5, 40, 46.5, 40, 46.5);
        ctx.closePath();
        ctx.fillStyle = '#FAF0F1';
        ctx.fill();
        ctx.strokeStyle = '#8C1B2B';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      },
    );
  } else if (motif === 'y2k') {
    ctx.shadowColor = 'rgba(24, 40, 76, 0.28)';

    const traceY2kStar = () => {
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(2.6, -3.6, 19, 0);
      ctx.quadraticCurveTo(2.6, 3.6, 0, 22);
      ctx.quadraticCurveTo(-2.6, 3.6, -19, 0);
      ctx.quadraticCurveTo(-2.6, -3.6, 0, -22);
      ctx.closePath();
    };

    // Top-left liquid chrome Y2K 4-point starburst cluster
    withSvgBox(ctx, width * 0.004, height * 0.012, width * 0.19, height * 0.11, 80, 76, () => {
      ctx.save();
      ctx.translate(28, 30);
      traceY2kStar();
      ctx.fillStyle = '#F6F9FF';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#2A5BE0';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(42, 91, 224, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 14);
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(56, 20);
      ctx.scale(0.5, 0.5);
      traceY2kStar();
      ctx.fillStyle = '#2A5BE0';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(18, 56);
      ctx.scale(0.42, 0.42);
      traceY2kStar();
      ctx.fillStyle = '#DCE5F5';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#18284C';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });

    // Mid-left orbital chrome ring & pearl
    withSvgBox(ctx, width * 0.002, height * 0.44, width * 0.16, height * 0.085, 68, 52, () => {
      ctx.save();
      ctx.shadowColor = 'rgba(24, 40, 76, 0.22)';
      ctx.translate(32, 26);
      ctx.rotate((-22 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 7.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#2A5BE0';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(46, 19, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#F6F9FF';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#18284C';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(16, 14);
      ctx.scale(0.28, 0.28);
      traceY2kStar();
      ctx.fillStyle = '#2A5BE0';
      ctx.fill();
      ctx.restore();
    });

    // Lower-right mini iridescent CD-R disc & cobalt glint
    withSvgBox(
      ctx,
      width * (1 - 0.19 - 0.004),
      height * (1 - 0.075 - 0.11),
      width * 0.19,
      height * 0.11,
      76,
      76,
      () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(40, 38, 23, 0, Math.PI * 2);
        ctx.fillStyle = '#E6EEF9';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#18284C';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Holographic pastel reflection wedges
        const drawWedge = (
          ax: number,
          ay: number,
          bx: number,
          by: number,
          fill: string,
        ) => {
          ctx.beginPath();
          ctx.moveTo(40, 38);
          ctx.arc(
            40,
            38,
            22.5,
            Math.atan2(ay - 38, ax - 40),
            Math.atan2(by - 38, bx - 40),
            false,
          );
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        };
        drawWedge(54, 20, 62, 35, 'rgba(116, 186, 255, 0.48)');
        drawWedge(26, 56, 18, 41, 'rgba(174, 148, 255, 0.4)');
        drawWedge(24, 22, 36, 16, 'rgba(255, 255, 255, 0.68)');

        ctx.beginPath();
        ctx.arc(40, 38, 8.2, 0, Math.PI * 2);
        ctx.fillStyle = '#CBD6E8';
        ctx.fill();
        ctx.strokeStyle = '#18284C';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(40, 38, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#E5EAF1';
        ctx.fill();
        ctx.strokeStyle = '#18284C';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.translate(57, 20);
        ctx.scale(0.36, 0.36);
        traceY2kStar();
        ctx.fillStyle = '#2A5BE0';
        ctx.fill();
        ctx.restore();
      },
    );
  } else if (motif === 'press') {
    ctx.shadowColor = 'rgba(26, 25, 23, 0.22)';

    // Top-left printmaker's corner crop & CMYK calibration swatches
    withSvgBox(ctx, width * 0.004, height * 0.014, width * 0.15, height * 0.085, 60, 60, () => {
      ctx.save();
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(10, 32);
      ctx.lineTo(10, 10);
      ctx.lineTo(32, 10);
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#1A1917';
      ctx.fillRect(14, 14, 6.5, 6.5);
      ctx.fillStyle = '#C8321E';
      ctx.fillRect(22.5, 14, 6.5, 6.5);
      ctx.fillStyle = '#D4A13B';
      ctx.fillRect(14, 22.5, 6.5, 6.5);
      ctx.fillStyle = '#ECE7DC';
      ctx.fillRect(22.5, 22.5, 6.5, 6.5);
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(22.5, 22.5, 6.5, 6.5);
      ctx.restore();
    });

    // Lower-left halftone ink dots & editorial press bar
    withSvgBox(
      ctx,
      width * 0.004,
      height * (1 - 0.095 - 0.085),
      width * 0.16,
      height * 0.085,
      68,
      56,
      () => {
        ctx.save();
        ctx.shadowColor = 'rgba(26, 25, 23, 0.2)';
        const dots: [number, number, number, string][] = [
          [14, 40, 3.4, '#1A1917'],
          [24, 40, 2.8, '#1A1917'],
          [34, 40, 2.1, '#C8321E'],
          [14, 30, 2.8, '#1A1917'],
          [24, 30, 2.1, '#C8321E'],
          [14, 20, 2.0, '#1A1917'],
        ];
        for (const [dx, dy, r, color] of dots) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(dx, dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#1A1917';
        ctx.fillRect(10, 47, 32, 2.4);
        ctx.restore();
      },
    );

    // Lower-right tilted vermilion rubber press stamp
    withSvgBox(
      ctx,
      width * (1 - 0.22 - 0.004),
      height * (1 - 0.075 - 0.11),
      width * 0.22,
      height * 0.11,
      94,
      56,
      () => {
        ctx.save();
        ctx.shadowColor = 'rgba(26, 25, 23, 0.24)';
        ctx.translate(47, 28);
        ctx.rotate((-9 * Math.PI) / 180);
        ctx.translate(-47, -28);

        drawRoundedRectPath(ctx, 10, 11, 74, 34, 3);
        ctx.fillStyle = 'rgba(236, 231, 220, 0.9)';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#C8321E';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        drawRoundedRectPath(ctx, 14, 15, 66, 26, 1.5);
        ctx.strokeStyle = '#C8321E';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#C8321E';
        ctx.font = '700 12.5px "IBM Plex Mono", monospace';
        const extraLetters = ['E', 'X', 'T', 'R', 'A'];
        const extraStep = 9.4;
        const extraStart = 47 - ((extraLetters.length - 1) * extraStep) / 2;
        extraLetters.forEach((ch, idx) => {
          ctx.fillText(ch, extraStart + idx * extraStep, 26);
        });

        ctx.fillStyle = '#1A1917';
        ctx.font = '600 5.2px "IBM Plex Mono", monospace';
        ctx.fillText('PRESS EDITION', 47, 36.2);
        ctx.restore();
      },
    );
  } else if (motif === 'newyear') {
    ctx.shadowColor = 'rgba(6, 8, 16, 0.7)';

    const traceGoldSpark = () => {
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.quadraticCurveTo(1.6, -1.8, 13, 0);
      ctx.quadraticCurveTo(1.6, 1.8, 0, 13);
      ctx.quadraticCurveTo(-1.6, 1.8, -13, 0);
      ctx.quadraticCurveTo(-1.6, -1.8, 0, -13);
      ctx.closePath();
    };

    // Top-left radiant champagne-gold firework burst
    withSvgBox(ctx, width * 0.004, height * 0.006, width * 0.22, height * 0.13, 84, 84, () => {
      ctx.save();
      ctx.translate(32, 32);
      ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 * Math.PI) / 180;
        const even = i % 2 === 0;
        ctx.save();
        ctx.rotate(a);
        ctx.strokeStyle = even ? '#F2CF7E' : '#F8F2E4';
        ctx.lineWidth = even ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(0, even ? -24 : -17);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, even ? -27 : -20, even ? 1.7 : 1.2, 0, Math.PI * 2);
        ctx.fillStyle = even ? '#FFF3D1' : '#F2CF7E';
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF3D1';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(64, 20);
      ctx.scale(0.45, 0.45);
      traceGoldSpark();
      ctx.fillStyle = '#F2CF7E';
      ctx.fill();
      ctx.restore();
    });

    // Top-right champagne & pearl starburst cluster
    withSvgBox(
      ctx,
      width * (1 - 0.18 - 0.004),
      height * 0.008,
      width * 0.18,
      height * 0.11,
      72,
      72,
      () => {
        ctx.save();
        ctx.translate(46, 24);
        ctx.scale(1.15, 1.15);
        traceGoldSpark();
        ctx.fillStyle = '#F2CF7E';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#FFF4D6';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(22, 18);
        ctx.scale(0.55, 0.55);
        traceGoldSpark();
        ctx.fillStyle = '#F8F2E4';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(52, 50);
        ctx.scale(0.48, 0.48);
        traceGoldSpark();
        ctx.fillStyle = '#F8F2E4';
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(30, 38, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#F2CF7E';
        ctx.fill();
      },
    );

    // Mid-right gold confetti ribbon & glint
    withSvgBox(
      ctx,
      width * (1 - 0.14 - 0.003),
      height * 0.43,
      width * 0.14,
      height * 0.09,
      56,
      64,
      () => {
        ctx.save();
        ctx.strokeStyle = '#F2CF7E';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(34, 10);
        ctx.quadraticCurveTo(24, 20, 34, 30);
        ctx.quadraticCurveTo(44, 41, 32, 52);
        ctx.stroke();

        ctx.translate(18, 28);
        ctx.scale(0.45, 0.45);
        traceGoldSpark();
        ctx.fillStyle = '#F8F2E4';
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(42, 40, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#F2CF7E';
        ctx.fill();
      },
    );

    // Lower-left champagne gold burst & confetti
    withSvgBox(
      ctx,
      width * 0.004,
      height * (1 - 0.085 - 0.11),
      width * 0.19,
      height * 0.11,
      76,
      76,
      () => {
        ctx.save();
        ctx.translate(28, 44);
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.rotate((i * 45 * Math.PI) / 180);
          ctx.strokeStyle = i % 2 === 0 ? '#F2CF7E' : '#F8F2E4';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(0, i % 2 === 0 ? -19 : -13);
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF3D1';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(52, 24);
        ctx.scale(0.5, 0.5);
        traceGoldSpark();
        ctx.fillStyle = '#F2CF7E';
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(54, 54, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#F8F2E4';
        ctx.fill();
      },
    );

    // Lower-right tilted champagne-gold 2027 foil seal
    withSvgBox(
      ctx,
      width * (1 - 0.19 - 0.004),
      height * (1 - 0.075 - 0.11),
      width * 0.19,
      height * 0.11,
      88,
      54,
      () => {
        ctx.save();
        ctx.translate(44, 27);
        ctx.rotate((-8 * Math.PI) / 180);
        ctx.translate(-44, -27);

        drawRoundedRectPath(ctx, 8, 10, 72, 34, 4);
        ctx.fillStyle = 'rgba(17, 19, 29, 0.9)';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#F2CF7E';
        ctx.lineWidth = 2;
        ctx.stroke();

        drawRoundedRectPath(ctx, 12, 14, 64, 26, 2);
        ctx.strokeStyle = 'rgba(242, 207, 126, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#F2CF7E';
        ctx.font = '700 13.5px "IBM Plex Mono", monospace';
        const digits = ['2', '0', '2', '7'];
        const step = 10.2;
        const startX = 44 - ((digits.length - 1) * step) / 2;
        digits.forEach((ch, idx) => {
          ctx.fillText(ch, startX + idx * step, 26.5);
        });

        ctx.fillStyle = '#F8F2E4';
        ctx.font = '600 4.8px "IBM Plex Mono", monospace';
        ctx.fillText('NEW YEAR', 44, 36);
        ctx.restore();
      },
    );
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
  useFilterCache = false,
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
    const baseMargin = Math.min(baseLayout.slots[0].x, baseLayout.slots[0].y);
    drawSeasonalBackdrop(
      ctx,
      finish.seasonalMotif,
      geom.canvasWidth,
      geom.canvasHeight,
      geom.headerOffset,
      baseLayout.slotCount,
      latestTimestamp,
      baseMargin,
    );
  }

  // 3. Photo frames + exact cover-crop + pixel-level film grading
  geom.slots.forEach((slot, idx) => {
    const frame = frames[idx] ?? null;

    if (frame) {
      const slotFilterId = options.applyFilterToAll
        ? options.filter
        : (frame.filterId ?? options.filter);
      const slotSeed = useFilterCache
        ? 101 + idx * 37 + (animationTickSeed % 16) * 13
        : 101 + idx * 37 + animationTickSeed * 13;

      if (useFilterCache) {
        const pxW = Math.max(1, Math.round(slot.width * scale));
        const pxH = Math.max(1, Math.round(slot.height * scale));
        const cacheKey = buildFrameFilterCacheKey({
          source: frame.source,
          targetWidth: pxW,
          targetHeight: pxH,
          filterId: slotFilterId,
          filmGrain: options.filmGrain,
          lightDust: options.lightDust,
          seedKey: slotSeed,
        });
        let slotCanvas = getCachedFilteredFrame(cacheKey);
        if (!slotCanvas) {
          slotCanvas = document.createElement('canvas');
          slotCanvas.width = pxW;
          slotCanvas.height = pxH;
          const sCtx = slotCanvas.getContext('2d', { willReadFrequently: true });
          if (sCtx) {
            drawImageCover(
              sCtx,
              frame.source,
              frame.width,
              frame.height,
              0,
              0,
              pxW,
              pxH,
              false,
            );
            applyFilmFilterToRegion(
              sCtx,
              0,
              0,
              pxW,
              pxH,
              slotFilterId,
              options.filmGrain,
              slotSeed,
            );
            if (options.lightDust) {
              sCtx.save();
              sCtx.scale(scale, scale);
              drawLightDustInRect(sCtx, 0, 0, slot.width, slot.height, 900 + idx * 71);
              sCtx.restore();
            }
          }
          setCachedFilteredFrame(cacheKey, slotCanvas);
        }
        ctx.drawImage(slotCanvas, slot.x, slot.y, slot.width, slot.height);
      } else {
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
          slotFilterId,
          options.filmGrain,
          slotSeed,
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
      let minRowGap = Number.POSITIVE_INFINITY;
      for (let i = 0; i < geom.slots.length; i++) {
        for (let j = i + 1; j < geom.slots.length; j++) {
          const dy = geom.slots[j].y - (geom.slots[i].y + geom.slots[i].height);
          if (dy > 0 && dy < minRowGap) {
            minRowGap = dy;
          }
        }
      }

      ctx.fillStyle = finish.mutedInkHex;
      ctx.textAlign = 'right';
      if (Number.isFinite(minRowGap) && minRowGap <= 18) {
        const fontPx = minRowGap <= 14 ? 9 : 10;
        ctx.font = `500 ${fontPx}px "IBM Plex Mono", monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillText(
          slot.label,
          slot.x + slot.width,
          slot.y + slot.height + minRowGap / 2 + 0.5,
        );
      } else {
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.textBaseline = 'top';
        ctx.fillText(slot.label, slot.x + slot.width, slot.y + slot.height + 6);
      }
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

  // 5. Layer B: FOREGROUND DEPTH OVERLAY (1-to-1 unified with Card Preview!)
  if (finish.seasonalMotif) {
    drawSeasonalForegroundDepth(
      ctx,
      finish.seasonalMotif,
      geom.canvasWidth,
      geom.canvasHeight,
    );
  }

  // 6. Editorial Footer: custom note, brand mark, edition/date metadata (cleanly centered inside safe frame inset)
  const marginX = geom.slots[0].x;
  const contentW = geom.canvasWidth - marginX * 2;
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
    ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
    ctx.fillText('koma studio.', centerX, sigY);
  } else {
    // Only draw the subtle top hairline divider on classic non-seasonal stocks
    if (!finish.seasonalMotif) {
      const ruleY = geom.footerY + 24;
      ctx.strokeStyle = finish.isDark
        ? 'rgba(244, 241, 234, 0.18)'
        : 'rgba(24, 23, 21, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marginX, ruleY);
      ctx.lineTo(marginX + contentW, ruleY);
      ctx.stroke();
    }

    const safeBottom = geom.canvasHeight - Math.round(geom.canvasHeight * 0.042);
    const footerTop = geom.footerY + (options.showFrameNumbers ? 24 : 12);
    const footerMidY = Math.round((footerTop + safeBottom) / 2);

    const baseEdition =
      finish.editionStamp ?? `35MM ARCHIVE · ${baseLayout.shortLabel}`;
    const monoDate =
      options.showDateStamp && options.dateStyle === 'mono'
        ? ` · ${formatAnalogDate(latestTimestamp, 'mono')}`
        : '';
    const metaText = `${baseEdition}${monoDate}`;
    const brandFontPx = isPolaroid ? 40 : geom.footerHeight < 150 ? 28 : 34;
    const metaFontPx = isPolaroid ? 15 : geom.footerHeight < 150 ? 11 : 13;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (cleanCaption) {
      ctx.fillStyle = finish.inkHex;
      ctx.font = isPolaroid
        ? '400 44px "Newsreader", Georgia, serif'
        : '500 18px "IBM Plex Mono", monospace';
      const displayCaption = isPolaroid ? cleanCaption : cleanCaption.toUpperCase();
      ctx.fillText(
        displayCaption,
        centerX,
        footerMidY - (isPolaroid ? 48 : geom.footerHeight < 150 ? 26 : 36),
        contentW - 24,
      );

      ctx.font = `italic 400 ${brandFontPx}px "Newsreader", Georgia, serif`;
      ctx.fillText(
        'Koma Booth',
        centerX,
        footerMidY + (isPolaroid ? 14 : geom.footerHeight < 150 ? 6 : 10),
      );

      ctx.fillStyle = finish.mutedInkHex;
      ctx.font = `500 ${metaFontPx}px "IBM Plex Mono", monospace`;
      ctx.fillText(
        metaText,
        centerX,
        footerMidY + (isPolaroid ? 50 : geom.footerHeight < 150 ? 28 : 38),
      );
    } else {
      ctx.fillStyle = finish.inkHex;
      ctx.font = `italic 400 ${brandFontPx}px "Newsreader", Georgia, serif`;
      ctx.fillText('Koma Booth', centerX, footerMidY - (isPolaroid ? 14 : 10));

      ctx.fillStyle = finish.mutedInkHex;
      ctx.font = `500 ${metaFontPx}px "IBM Plex Mono", monospace`;
      ctx.fillText(metaText, centerX, footerMidY + (isPolaroid ? 22 : 16));
    }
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
