import type { ThemeMotif } from './finishes';

export interface ThemeOutlineMetrics {
  width: number;
  height: number;
  /** Uniform base margin of the card layout (e.g. 40 on 4-Cut, 72 on 6-Cut, 64 on Polaroid) */
  baseMargin: number;
  /** Equal inset from all 4 edges for outer border rule */
  outerInset: number;
  /** Equal inset from all 4 edges for secondary inner hairline */
  innerInset: number;
  /** Proportional primary stroke thickness */
  strokeW: number;
  /** Proportional secondary hairline thickness */
  thinStrokeW: number;
  /** Corner motif size (notch radius / deco step / chamfer cut) */
  cornerSize: number;
  /** Cinema ticket burgundy outer bleed */
  cinemaBleed: number;
  /** Cinema ticket true-circle side perforation radius */
  cinemaScallopR: number;
  /** Cinema ticket inner double-rule frame inset */
  cinemaFrameInset: number;
  /** Cinema ticket concave corner notch radius */
  cinemaNotchR: number;
  /** Cinema ticket side perforation vertical centers */
  cinemaScallopYs: number[];
}

/**
 * Computes strictly uniform, aspect-ratio-safe outline geometry in canonical print
 * coordinates (`width × height`) so theme outlines sit squarely inside the paper margin
 * without ever colliding with photos or shifting across screen sizes and layout cuts.
 */
export function getThemeOutlineMetrics(
  width: number,
  height: number,
  baseMargin = 40,
): ThemeOutlineMetrics {
  const safeMargin = Math.max(24, baseMargin);
  const outerInset = Math.round(safeMargin * 0.34);
  const innerInset = Math.round(safeMargin * 0.56);
  const strokeW = Number(Math.max(1.6, safeMargin * 0.048).toFixed(2));
  const thinStrokeW = Number(Math.max(1.0, safeMargin * 0.026).toFixed(2));
  const cornerSize = Math.round(safeMargin * 0.32);

  // Cinema ticket true-circle scallops computed along actual card height
  const cinemaBleed = Math.round(safeMargin * 0.38);
  const cinemaScallopR = Number(Math.max(6, safeMargin * 0.19).toFixed(2));
  const cinemaFrameInset = Math.round(safeMargin * 0.68);
  const cinemaNotchR = Math.round(safeMargin * 0.34);
  const scallopPitch = Math.max(24, Math.round(cinemaScallopR * 3.45));
  const usableH = height - cinemaBleed * 2;
  const startOffset = Math.max(cinemaScallopR * 3.2, 28);
  const cinemaScallopYs: number[] = [];
  for (
    let y = cinemaBleed + startOffset;
    y <= cinemaBleed + usableH - startOffset;
    y += scallopPitch
  ) {
    cinemaScallopYs.push(Math.round(y));
  }

  return {
    width,
    height,
    baseMargin: safeMargin,
    outerInset,
    innerInset,
    strokeW,
    thinStrokeW,
    cornerSize,
    cinemaBleed,
    cinemaScallopR,
    cinemaFrameInset,
    cinemaNotchR,
    cinemaScallopYs,
  };
}

/* ============================================================================
 * SHARED SVG PATH BUILDERS (Exact 1:1 coordinate math, zero distortion)
 * ============================================================================ */

/** Concave circular notched corners (Cinema Ticket & Spring Washi) */
export function buildNotchedCornerSvgPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  const n = Math.min(r, w / 4, h / 4);
  return [
    `M ${x + n} ${y}`,
    `H ${x + w - n}`,
    `A ${n} ${n} 0 0 0 ${x + w} ${y + n}`,
    `V ${y + h - n}`,
    `A ${n} ${n} 0 0 0 ${x + w - n} ${y + h}`,
    `H ${x + n}`,
    `A ${n} ${n} 0 0 0 ${x} ${y + h - n}`,
    `V ${y + n}`,
    `A ${n} ${n} 0 0 0 ${x + n} ${y}`,
    'Z',
  ].join(' ');
}

/** Art-Deco stepped inset corners (Christmas Noel gold foil frame) */
export function buildSteppedDecoSvgPath(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
): string {
  const s = Math.min(step, w / 5, h / 5);
  return [
    `M ${x + s} ${y}`,
    `H ${x + w - s}`,
    `V ${y + s}`,
    `H ${x + w}`,
    `V ${y + h - s}`,
    `H ${x + w - s}`,
    `V ${y + h}`,
    `H ${x + s}`,
    `V ${y + h - s}`,
    `H ${x}`,
    `V ${y + s}`,
    `H ${x + s}`,
    'Z',
  ].join(' ');
}

/** 45-degree beveled heirloom botanical corners (Autumn Maple) */
export function buildChamferedSvgPath(
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): string {
  const c = Math.min(cut, w / 5, h / 5);
  return [
    `M ${x + c} ${y}`,
    `H ${x + w - c}`,
    `L ${x + w} ${y + c}`,
    `V ${y + h - c}`,
    `L ${x + w - c} ${y + h}`,
    `H ${x + c}`,
    `L ${x} ${y + h - c}`,
    `V ${y + c}`,
    'Z',
  ].join(' ');
}

/** Rounded postcard corners (Summer Coast) */
export function buildRoundedRectSvgPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  const rad = Math.min(r, w / 4, h / 4);
  return [
    `M ${x + rad} ${y}`,
    `H ${x + w - rad}`,
    `Q ${x + w} ${y} ${x + w} ${y + rad}`,
    `V ${y + h - rad}`,
    `Q ${x + w} ${y + h} ${x + w - rad} ${y + h}`,
    `H ${x + rad}`,
    `Q ${x} ${y + h} ${x} ${y + h - rad}`,
    `V ${y + rad}`,
    `Q ${x} ${y} ${x + rad} ${y}`,
    'Z',
  ].join(' ');
}

/* ============================================================================
 * CANVAS2D EQUIVALENT OUTLINE RENDERERS (1-to-1 mirror for Print & Exports)
 * ============================================================================ */

function traceNotchedCornerCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const n = Math.min(r, w / 4, h / 4);
  ctx.beginPath();
  ctx.moveTo(x + n, y);
  ctx.lineTo(x + w - n, y);
  ctx.arc(x + w, y, n, Math.PI, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - n);
  ctx.arc(x + w, y + h, n, -Math.PI / 2, Math.PI, true);
  ctx.lineTo(x + n, y + h);
  ctx.arc(x, y + h, n, 0, -Math.PI / 2, true);
  ctx.lineTo(x, y + n);
  ctx.arc(x, y, n, Math.PI / 2, 0, true);
  ctx.closePath();
}

function traceSteppedDecoCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
): void {
  const s = Math.min(step, w / 5, h / 5);
  ctx.beginPath();
  ctx.moveTo(x + s, y);
  ctx.lineTo(x + w - s, y);
  ctx.lineTo(x + w - s, y + s);
  ctx.lineTo(x + w, y + s);
  ctx.lineTo(x + w, y + h - s);
  ctx.lineTo(x + w - s, y + h - s);
  ctx.lineTo(x + w - s, y + h);
  ctx.lineTo(x + s, y + h);
  ctx.lineTo(x + s, y + h - s);
  ctx.lineTo(x, y + h - s);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x + s, y + s);
  ctx.closePath();
}

function traceChamferedCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): void {
  const c = Math.min(cut, w / 5, h / 5);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function traceRoundedRectCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 4, h / 4);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawTinyDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawTinyFourStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
): void {
  const ir = r * 0.34;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : ir;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * Draws the Cinema Ticket burgundy bleed, true-circle side scallops, concave
 * double border, antique brass rivets, and top/bottom diamond accents onto Canvas2D.
 */
export function drawCinemaTicketOutlineOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseMargin: number,
): ThemeOutlineMetrics {
  const m = getThemeOutlineMetrics(width, height, baseMargin);
  const wine = '#5E1216';
  const cream = '#FAF4E8';
  const ink = '#631418';

  ctx.save();

  // 1. Deep burgundy wine outer bleed
  ctx.fillStyle = wine;
  ctx.fillRect(0, 0, width, height);

  // 2. Inner cream perforated ticket body
  const cardX = m.cinemaBleed;
  const cardY = m.cinemaBleed;
  const cardW = width - m.cinemaBleed * 2;
  const cardH = height - m.cinemaBleed * 2;
  ctx.fillStyle = cream;
  traceRoundedRectCanvas(ctx, cardX, cardY, cardW, cardH, Math.round(m.baseMargin * 0.18));
  ctx.fill();

  // 3. True-circle semicircular side perforations
  ctx.fillStyle = wine;
  for (const sy of m.cinemaScallopYs) {
    ctx.beginPath();
    ctx.arc(cardX, sy, m.cinemaScallopR, -Math.PI / 2, Math.PI / 2, false);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cardX + cardW, sy, m.cinemaScallopR, Math.PI / 2, (3 * Math.PI) / 2, false);
    ctx.fill();
  }

  // 4. Concave notched-corner double rule
  const fx = m.cinemaFrameInset;
  const fw = width - fx * 2;
  const fh = height - fx * 2;
  ctx.strokeStyle = ink;
  ctx.lineWidth = m.strokeW;
  traceNotchedCornerCanvas(ctx, fx, fx, fw, fh, m.cinemaNotchR);
  ctx.stroke();

  const innerGap = Math.max(4, Math.round(m.baseMargin * 0.11));
  ctx.strokeStyle = 'rgba(99, 20, 24, 0.32)';
  ctx.lineWidth = m.thinStrokeW;
  traceNotchedCornerCanvas(
    ctx,
    fx + innerGap,
    fx + innerGap,
    fw - innerGap * 2,
    fh - innerGap * 2,
    Math.max(4, m.cinemaNotchR - innerGap * 0.6),
  );
  ctx.stroke();

  // 5. Antique brass corner pin rivets + subtle top/bottom center diamonds
  const rivetOffset = fx + Math.round(m.cinemaNotchR * 0.55);
  const rivetR = Math.max(2.4, m.baseMargin * 0.075);
  ctx.fillStyle = '#C99846';
  const rivets: [number, number][] = [
    [rivetOffset, rivetOffset],
    [width - rivetOffset, rivetOffset],
    [rivetOffset, height - rivetOffset],
    [width - rivetOffset, height - rivetOffset],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, rivetR, 0, Math.PI * 2);
    ctx.fill();
  }

  const dR = Math.max(2.4, m.baseMargin * 0.072);
  drawTinyDiamond(ctx, width / 2, fx, dR, ink);
  drawTinyDiamond(ctx, width / 2, height - fx, dR, ink);

  ctx.restore();
  return m;
}

/**
 * Draws the exact bespoke theme outline onto a print/preview Canvas2D context
 * using identical canonical metrics to `SeasonalDepthOverlay.tsx`.
 */
export function drawThemeOutlineOnCanvas(
  ctx: CanvasRenderingContext2D,
  motif: Exclude<ThemeMotif, 'cinema'>,
  width: number,
  height: number,
  baseMargin: number,
): void {
  const m = getThemeOutlineMetrics(width, height, baseMargin);
  const ox = m.outerInset;
  const ow = width - ox * 2;
  const oh = height - ox * 2;
  const ix = m.innerInset;
  const iw = width - ix * 2;
  const ih = height - ix * 2;

  ctx.save();

  if (motif === 'midnight') {
    // Crisp darkroom silver-ink hairline + corner L-crop brackets + amber registration dots
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.22)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ox, ox, ow, oh);

    const arm = Math.round(m.baseMargin * 0.42);
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.75)';
    ctx.lineWidth = m.strokeW;
    ctx.lineCap = 'square';
    ctx.beginPath();
    // TL
    ctx.moveTo(ox, ox + arm);
    ctx.lineTo(ox, ox);
    ctx.lineTo(ox + arm, ox);
    // TR
    ctx.moveTo(ox + ow - arm, ox);
    ctx.lineTo(ox + ow, ox);
    ctx.lineTo(ox + ow, ox + arm);
    // BL
    ctx.moveTo(ox, ox + oh - arm);
    ctx.lineTo(ox, ox + oh);
    ctx.lineTo(ox + arm, ox + oh);
    // BR
    ctx.moveTo(ox + ow - arm, ox + oh);
    ctx.lineTo(ox + ow, ox + oh);
    ctx.lineTo(ox + ow, ox + oh - arm);
    ctx.stroke();

    // Four warm amber 35mm registration micro-dots
    const dotOffset = ox + Math.round(m.baseMargin * 0.16);
    const dotR = Math.max(1.5, m.baseMargin * 0.048);
    ctx.fillStyle = 'rgba(216, 180, 108, 0.85)';
    const dots: [number, number][] = [
      [dotOffset, dotOffset],
      [width - dotOffset, dotOffset],
      [dotOffset, height - dotOffset],
      [width - dotOffset, height - dotOffset],
    ];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Proportional top 35mm darkroom header markings centered cleanly in top margin
    const topY = ox + Math.round(m.baseMargin * 0.34);
    const padX = ix + Math.round(m.baseMargin * 0.28);
    const fontSize = Math.max(10, Math.round(m.baseMargin * 0.28));
    ctx.fillStyle = 'rgba(216, 180, 108, 0.92)';
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('KOMA 400', padX, topY);
    ctx.textAlign = 'center';
    ctx.fillText('PHOTOBOOTH', width / 2, topY);
    ctx.textAlign = 'right';
    ctx.fillText('DX', width - padX, topY);
  } else if (motif === 'christmas') {
    // Art-Deco champagne-gold stepped double frame + corner micro-stars
    const step = m.cornerSize;
    ctx.strokeStyle = 'rgba(229, 196, 120, 0.58)';
    ctx.lineWidth = m.strokeW;
    traceSteppedDecoCanvas(ctx, ox, ox, ow, oh, step);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(229, 196, 120, 0.28)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ix, ix, iw, ih);

    // Delicate 4-point champagne-gold foil stars tucked neatly into stepped corners
    const starOffset = ox + step * 0.5;
    const starR = Math.max(2.6, m.baseMargin * 0.088);
    const stars: [number, number][] = [
      [starOffset, starOffset],
      [width - starOffset, starOffset],
      [starOffset, height - starOffset],
      [width - starOffset, height - starOffset],
    ];
    for (const [sx, sy] of stars) {
      drawTinyFourStar(ctx, sx, sy, starR, 'rgba(229, 196, 120, 0.78)');
    }
  } else if (motif === 'autumn') {
    // Heirloom pressed-paper 45° beveled terracotta double frame + midpoint diamonds
    const cut = m.cornerSize;
    ctx.strokeStyle = 'rgba(178, 67, 34, 0.46)';
    ctx.lineWidth = m.strokeW;
    traceChamferedCanvas(ctx, ox, ox, ow, oh, cut);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(209, 132, 46, 0.34)';
    ctx.lineWidth = m.thinStrokeW;
    traceChamferedCanvas(
      ctx,
      ix,
      ix,
      iw,
      ih,
      Math.max(4, cut - (ix - ox) * 0.65),
    );
    ctx.stroke();

    // Subtle botanical diamond accents at top/bottom/left/right midpoints
    const dR = Math.max(2.2, m.baseMargin * 0.072);
    drawTinyDiamond(ctx, width / 2, ox, dR, 'rgba(178, 67, 34, 0.58)');
    drawTinyDiamond(ctx, width / 2, height - ox, dR, 'rgba(178, 67, 34, 0.58)');
    drawTinyDiamond(ctx, ox, height / 2, dR, 'rgba(178, 67, 34, 0.45)');
    drawTinyDiamond(ctx, width - ox, height / 2, dR, 'rgba(178, 67, 34, 0.45)');
  } else if (motif === 'spring') {
    // Delicate Japanese washi scalloped-corner double hairline + golden stamen corner dots
    const notch = m.cornerSize;
    ctx.strokeStyle = 'rgba(209, 108, 132, 0.46)';
    ctx.lineWidth = m.strokeW;
    traceNotchedCornerCanvas(ctx, ox, ox, ow, oh, notch);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(209, 108, 132, 0.22)';
    ctx.lineWidth = m.thinStrokeW;
    traceNotchedCornerCanvas(
      ctx,
      ix,
      ix,
      iw,
      ih,
      Math.max(4, notch * 0.72),
    );
    ctx.stroke();

    // Dainty golden sakura stamen dots nestled into the 4 scalloped corners
    const dotOffset = ox + Math.round(notch * 0.36);
    const dotR = Math.max(1.8, m.baseMargin * 0.055);
    ctx.fillStyle = 'rgba(232, 164, 70, 0.82)';
    const dots: [number, number][] = [
      [dotOffset, dotOffset],
      [width - dotOffset, dotOffset],
      [dotOffset, height - dotOffset],
      [width - dotOffset, height - dotOffset],
    ];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'summer') {
    // Sunlit Riviera postcard rounded frame + breezy dashed air-mail inner rule + terracotta sun dots
    const rad = Math.round(m.baseMargin * 0.34);
    ctx.strokeStyle = 'rgba(23, 52, 71, 0.36)';
    ctx.lineWidth = m.strokeW;
    traceRoundedRectCanvas(ctx, ox, ox, ow, oh, rad);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(54, 135, 113, 0.38)';
    ctx.lineWidth = m.thinStrokeW;
    const dash = Math.max(4, Math.round(m.baseMargin * 0.16));
    ctx.setLineDash([dash, dash * 0.9]);
    traceRoundedRectCanvas(
      ctx,
      ix,
      ix,
      iw,
      ih,
      Math.max(4, rad - (ix - ox) * 0.5),
    );
    ctx.stroke();
    ctx.restore();

    // Terracotta coastal corner pins
    const dotOffset = ix + Math.round(m.baseMargin * 0.14);
    const dotR = Math.max(1.8, m.baseMargin * 0.052);
    ctx.fillStyle = 'rgba(224, 122, 56, 0.78)';
    const dots: [number, number][] = [
      [dotOffset, dotOffset],
      [width - dotOffset, dotOffset],
      [dotOffset, height - dotOffset],
      [width - dotOffset, height - dotOffset],
    ];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'cafe') {
    // Thermal café receipt: serrated top/bottom tear edge + olive outer frame + masthead + dashed tear rules
    const toothW = Math.max(12, Math.round(m.baseMargin * 0.36));
    const toothH = Math.max(5, Math.round(m.baseMargin * 0.16));
    ctx.fillStyle = 'rgba(37, 53, 40, 0.12)';
    // Top serrated edge shadow notches
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= width + toothW; x += toothW) {
      ctx.lineTo(x + toothW * 0.5, toothH);
      ctx.lineTo(x + toothW, 0);
    }
    ctx.closePath();
    ctx.fill();

    // Bottom serrated edge shadow notches
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + toothW; x += toothW) {
      ctx.lineTo(x + toothW * 0.5, height - toothH);
      ctx.lineTo(x + toothW, height);
    }
    ctx.closePath();
    ctx.fill();

    // Clean olive outer hairline + dashed horizontal receipt tear lines
    ctx.strokeStyle = 'rgba(92, 127, 84, 0.44)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ox, ox, ow, oh);

    const tearTopY = Math.round(m.baseMargin * 0.86);
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 53, 40, 0.36)';
    ctx.lineWidth = m.thinStrokeW;
    const dash = Math.max(4, Math.round(m.baseMargin * 0.15));
    ctx.setLineDash([dash, dash * 0.85]);
    ctx.beginPath();
    ctx.moveTo(ix, tearTopY);
    ctx.lineTo(width - ix, tearTopY);
    ctx.moveTo(ix, height - ix);
    ctx.lineTo(width - ix, height - ix);
    ctx.stroke();
    ctx.restore();

    // Tiny café receipt header code tucked cleanly between outer rule and dashed tear line
    const topY = Math.round(ox + (tearTopY - ox) * 0.52);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));
    ctx.fillStyle = 'rgba(37, 53, 40, 0.78)';
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('ORDER #04', ix, topY);
    ctx.textAlign = 'right';
    ctx.fillText('KOMA CAFÉ', width - ix, topY);
  } else if (motif === 'valentine') {
    // Classic Par Avion alternating crimson & slate-navy air-mail diagonal stripe border
    const bandThickness = Math.max(4, Math.round(m.baseMargin * 0.14));
    const stripePitch = Math.max(18, Math.round(m.baseMargin * 0.55));
    const stripeLen = Math.round(stripePitch * 0.52);
    const skew = Math.round(bandThickness * 0.75);

    const drawHStripeBand = (yTop: number) => {
      let idx = 0;
      const maxRight = width - ox - skew;
      for (let x = ox; x < maxRight - stripeLen * 0.35; x += stripePitch) {
        const w = Math.min(stripeLen, maxRight - x);
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(184, 41, 61, 0.8)' : 'rgba(44, 68, 107, 0.7)';
        ctx.beginPath();
        ctx.moveTo(x + skew, yTop);
        ctx.lineTo(x + w + skew, yTop);
        ctx.lineTo(x + w, yTop + bandThickness);
        ctx.lineTo(x, yTop + bandThickness);
        ctx.closePath();
        ctx.fill();
        idx++;
      }
    };

    const drawVStripeBand = (xLeft: number) => {
      let idx = 0;
      const startY = ox + bandThickness + 6;
      const maxBottom = height - ox - bandThickness - 6 - skew;
      for (let y = startY; y < maxBottom - stripeLen * 0.35; y += stripePitch) {
        const h = Math.min(stripeLen, maxBottom - y);
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(44, 68, 107, 0.7)' : 'rgba(184, 41, 61, 0.8)';
        ctx.beginPath();
        ctx.moveTo(xLeft, y + skew);
        ctx.lineTo(xLeft + bandThickness, y);
        ctx.lineTo(xLeft + bandThickness, y + h);
        ctx.lineTo(xLeft, y + h + skew);
        ctx.closePath();
        ctx.fill();
        idx++;
      }
    };

    drawHStripeBand(ox);
    drawHStripeBand(height - ox - bandThickness);
    drawVStripeBand(ox);
    drawVStripeBand(width - ox - bandThickness);

    // Delicate rose inner stationery hairline
    ctx.strokeStyle = 'rgba(122, 30, 46, 0.24)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ix + 2, ix + 2, iw - 4, ih - 4);
  } else if (motif === 'y2k') {
    // Silver Y2K brushed chrome digicam viewfinder frame + precision focus brackets + telemetry header
    ctx.strokeStyle = 'rgba(24, 40, 76, 0.22)';
    ctx.lineWidth = m.thinStrokeW;
    traceChamferedCanvas(ctx, ox, ox, ow, oh, Math.round(m.cornerSize * 0.75));
    ctx.stroke();

    const arm = Math.round(m.baseMargin * 0.44);
    ctx.strokeStyle = 'rgba(42, 91, 224, 0.78)';
    ctx.lineWidth = m.strokeW;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(ox, ox + arm);
    ctx.lineTo(ox, ox);
    ctx.lineTo(ox + arm, ox);
    ctx.moveTo(ox + ow - arm, ox);
    ctx.lineTo(ox + ow, ox);
    ctx.lineTo(ox + ow, ox + arm);
    ctx.moveTo(ox, ox + oh - arm);
    ctx.lineTo(ox, ox + oh);
    ctx.lineTo(ox + arm, ox + oh);
    ctx.moveTo(ox + ow - arm, ox + oh);
    ctx.lineTo(ox + ow, ox + oh);
    ctx.lineTo(ox + ow, ox + oh - arm);
    ctx.stroke();

    // Digicam telemetry header centered cleanly between outer rule and photo slot top
    const topY = Math.round(ox + (m.baseMargin - ox) * 0.48);
    const padX = ox + arm + Math.round(m.baseMargin * 0.22);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.23));
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(24, 40, 76, 0.8)';
    ctx.textAlign = 'left';
    ctx.fillText('DSC 2004', padX, topY);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(42, 91, 224, 0.88)';
    ctx.fillText('● HQ FINE', width / 2, topY);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(24, 40, 76, 0.8)';
    ctx.fillText('3.2MP', width - padX, topY);
  } else if (motif === 'press') {
    // Broadsheet Daily Press: bold outer ink rule + masthead strip + inner column rule + side registration crosshairs
    ctx.strokeStyle = 'rgba(26, 25, 23, 0.8)';
    ctx.lineWidth = Number((m.strokeW * 1.25).toFixed(2));
    ctx.strokeRect(ox, ox, ow, oh);

    const innerTopY = Math.round(m.baseMargin * 0.86);
    ctx.strokeStyle = 'rgba(26, 25, 23, 0.34)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ix, innerTopY, iw, height - ix - innerTopY);

    // Printer's registration crosshairs at left & right midpoints
    const cr = Math.max(3.2, m.baseMargin * 0.095);
    const drawCrosshair = (cx: number, cy: number) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(200, 50, 30, 0.82)';
      ctx.lineWidth = Math.max(1, m.thinStrokeW * 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 0.62, 0, Math.PI * 2);
      ctx.moveTo(cx - cr, cy);
      ctx.lineTo(cx + cr, cy);
      ctx.moveTo(cx, cy - cr);
      ctx.lineTo(cx, cy + cr);
      ctx.stroke();
      ctx.restore();
    };
    const midInset = (ox + ix) * 0.5;
    drawCrosshair(midInset, height / 2);
    drawCrosshair(width - midInset, height / 2);

    // Compact broadsheet masthead tucked cleanly between outer ink rule and inner column rule
    const topY = Math.round(ox + (innerTopY - ox) * 0.52);
    const padX = ix + Math.round(m.baseMargin * 0.14);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(26, 25, 23, 0.82)';
    ctx.textAlign = 'left';
    ctx.fillText('VOL. IV', padX, topY);
    ctx.textAlign = 'center';
    ctx.fillText('THE KOMA DAILY', width / 2, topY);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(200, 50, 30, 0.9)';
    ctx.fillText('EXTRA', width - padX, topY);
  } else if (motif === 'newyear') {
    // Midnight gala Art-Deco champagne-gold stepped double frame + corner starbursts + 2027 masthead
    const step = m.cornerSize;
    ctx.strokeStyle = 'rgba(242, 207, 126, 0.65)';
    ctx.lineWidth = m.strokeW;
    traceSteppedDecoCanvas(ctx, ox, ox, ow, oh, step);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(242, 207, 126, 0.26)';
    ctx.lineWidth = m.thinStrokeW;
    ctx.strokeRect(ix, ix, iw, ih);

    // Radiant 4-point champagne-gold foil stars in all four stepped corners
    const starOffset = ox + step * 0.5;
    const starR = Math.max(2.8, m.baseMargin * 0.095);
    const stars: [number, number][] = [
      [starOffset, starOffset],
      [width - starOffset, starOffset],
      [starOffset, height - starOffset],
      [width - starOffset, height - starOffset],
    ];
    for (const [sx, sy] of stars) {
      drawTinyFourStar(ctx, sx, sy, starR, 'rgba(242, 207, 126, 0.92)');
    }

    // Celebratory top margin masthead centered cleanly above photo frame
    const topY = Math.round(ox + (m.baseMargin - ox) * 0.48);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));
    ctx.fillStyle = 'rgba(242, 207, 126, 0.92)';
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('★  HAPPY NEW YEAR · 2027  ★', width / 2, topY);
  }

  ctx.restore();
}
