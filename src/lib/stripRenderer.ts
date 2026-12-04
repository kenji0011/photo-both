import type {
  CustomizationOptions,
  LayoutId,
  StampId,
} from '../types/booth';
import { drawImageCover } from './cropMath';
import { applyFilmFilterToRegion } from './filters';
import { PAPER_FINISHES } from './finishes';
import { LAYOUTS } from './layouts';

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
    // Left sprocket perforation
    drawRoundedRectPath(ctx, leftX, y, holeW, holeH, 3);
    ctx.fillStyle = '#121410';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 222, 199, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right sprocket perforation
    drawRoundedRectPath(ctx, rightX, y, holeW, holeH, 3);
    ctx.fillStyle = '#121410';
    ctx.fill();
    ctx.stroke();
  }

  // Subtle vertical Kodak/Koma edge registration markings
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

  // Delicate archival negative specks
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

  // 2 ultra-subtle hairline fiber marks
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
  filled = true,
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
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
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
      // Translucent archival matte tape centered along the top edge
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
      drawFourPointStar(ctx, 64, footerY + 54, 15, 4.2, inkHex, true);
    } else if (stamp === 'sparkle') {
      drawFourPointStar(ctx, width - 58, 26, 11, 3, inkHex, true);
      drawFourPointStar(ctx, width - 80, 38, 6.5, 2, inkHex, true);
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
 * (or scaled down cleanly via `scale` for animated GIF / live preview playback).
 */
export function renderStripToCanvas(
  canvas: HTMLCanvasElement,
  layoutId: LayoutId,
  frames: (StripFrameInput | null)[],
  options: CustomizationOptions,
  scale = 1,
  animationTickSeed = 0,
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

  // Subtle paper border hairline
  ctx.strokeStyle = finish.isDark
    ? 'rgba(244, 241, 234, 0.08)'
    : 'rgba(24, 23, 21, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, layout.canvasWidth - 2, layout.canvasHeight - 2);

  // 2. Olive Contact Sheet film sprocket holes + edge markings
  if (finish.hasSprockets) {
    drawContactSheetSprockets(
      ctx,
      layout.canvasWidth,
      layout.canvasHeight,
      finish.inkHex,
      finish.mutedInkHex,
    );
  }

  // 3. Draw each photo slot with exact cover-crop + cross-browser film grading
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

      // Apply pixel-level film filter directly to scaled slot coordinates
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
      // Clean archival empty slot placeholder
      ctx.fillStyle = finish.isDark ? '#1E1D1B' : '#E6E0D3';
      ctx.fillRect(slot.x, slot.y, slot.width, slot.height);
    }

    // Crisp 1px inner hairline border around each photo
    ctx.strokeStyle = finish.photoBorderHex;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);

    // Optional Contact-sheet Frame Numbers (01A–04A)
    if (options.showFrameNumbers) {
      ctx.fillStyle = finish.mutedInkHex;
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(slot.label, slot.x + slot.width, slot.y + slot.height + 6);
    }
  });

  // 4. Quartz analog date stamp burned into the lower-right corner of the last frame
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
    ctx.fillText(dateText, lastSlot.x + lastSlot.width - 16, lastSlot.y + lastSlot.height - 14);
    ctx.restore();
  }

  // 5. Editorial Footer Desk: hairline rule, custom note, brand mark, and mono date
  const marginX = layout.slots[0].x;
  const contentW = layout.canvasWidth - marginX * 2;
  const ruleY = layout.footerY + 26;

  ctx.strokeStyle = finish.isDark
    ? 'rgba(244, 241, 234, 0.16)'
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

  // Brand signature + registration dot at bottom of footer
  const brandY = layout.canvasHeight - (isPolaroid ? 86 : 64);
  ctx.fillStyle = finish.inkHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = isPolaroid
    ? 'italic 400 28px "Instrument Serif", Georgia, serif'
    : 'italic 400 30px "Instrument Serif", Georgia, serif';
  ctx.fillText('Koma Booth', centerX, cleanCaption ? brandY : ruleY + (isPolaroid ? 86 : 64));

  // Micro metadata line
  const metaY = layout.canvasHeight - 30;
  ctx.fillStyle = finish.mutedInkHex;
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const monoDate =
    options.showDateStamp && options.dateStyle === 'mono'
      ? ` · ${formatAnalogDate(latestTimestamp, 'mono')}`
      : '';
  ctx.fillText(`35MM ARCHIVE · ${layout.shortLabel}${monoDate}`, centerX, metaY);

  // Tiny signature vermilion registration dot in bottom-left margin
  ctx.fillStyle = '#D9381E';
  ctx.beginPath();
  ctx.arc(marginX + 5, metaY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // 6. Minimalist curated vector stamps on margins
  drawStamps(
    ctx,
    options.stamps,
    layout.canvasWidth,
    layout.canvasHeight,
    layout.footerY,
    finish.inkHex,
    finish.isDark,
  );

  ctx.restore();
}
