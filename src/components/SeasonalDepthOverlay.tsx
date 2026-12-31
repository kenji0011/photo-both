import type { ThemeMotif } from '../lib/finishes';
import {
  buildChamferedSvgPath,
  buildNotchedCornerSvgPath,
  buildRoundedRectSvgPath,
  buildSteppedDecoSvgPath,
  getThemeOutlineMetrics,
} from '../lib/themeOutlines';

interface SeasonalDepthOverlayProps {
  motif: ThemeMotif;
  canvasWidth?: number;
  canvasHeight?: number;
  baseMargin?: number;
}

function buildFourStarPath(cx: number, cy: number, r: number): string {
  const ir = r * 0.34;
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : ir;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = (cx + Math.cos(a) * rad).toFixed(2);
    const py = (cy + Math.sin(a) * rad).toFixed(2);
    pts.push(`${i === 0 ? 'M' : 'L'} ${px} ${py}`);
  }
  return `${pts.join(' ')} Z`;
}

function buildDiamondPath(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`;
}

/**
 * Multi-plane foreground SVG depth layer + canonical scale-invariant theme outline
 * rendered ABOVE photo frames. Every outline uses exact canonical print coordinates
 * (`canvasWidth × canvasHeight`, zero `preserveAspectRatio="none"`) so borders,
 * corner notches, rivets, and typography stay 100% identical across all screen sizes,
 * layouts, and Print / PNG / GIF / Story exports.
 */
export function SeasonalDepthOverlay({
  motif,
  canvasWidth = 600,
  canvasHeight = 1830,
  baseMargin = 40,
}: SeasonalDepthOverlayProps) {
  const m = getThemeOutlineMetrics(canvasWidth, canvasHeight, baseMargin);
  const ox = m.outerInset;
  const ow = canvasWidth - ox * 2;
  const oh = canvasHeight - ox * 2;
  const ix = m.innerInset;
  const iw = canvasWidth - ix * 2;
  const ih = canvasHeight - ix * 2;

  if (motif === 'cinema') {
    const fx = m.cinemaFrameInset;
    const fw = canvasWidth - fx * 2;
    const fh = canvasHeight - fx * 2;
    const innerGap = Math.max(4, Math.round(m.baseMargin * 0.11));
    const rivetOffset = fx + Math.round(m.cinemaNotchR * 0.55);
    const rivetR = Math.max(2.4, m.baseMargin * 0.075);
    const dR = Math.max(2.4, m.baseMargin * 0.072);
    const cardX = m.cinemaBleed;
    const cardW = canvasWidth - m.cinemaBleed * 2;
    const cardH = canvasHeight - m.cinemaBleed * 2;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
          style={{ filter: 'drop-shadow(0 1px 3px rgba(42, 6, 8, 0.24))' }}
        >
          {/* Burgundy outer bleed */}
          <path
            fill="#5E1216"
            fillRule="evenodd"
            d={`M 0 0 H ${canvasWidth} V ${canvasHeight} H 0 Z M ${cardX} ${cardX} H ${
              cardX + cardW
            } V ${cardX + cardH} H ${cardX} Z`}
          />
          {/* True-circle semicircular side ticket perforations */}
          {m.cinemaScallopYs.map((cy) => (
            <g key={cy} fill="#5E1216">
              <circle cx={cardX} cy={cy} r={m.cinemaScallopR} />
              <circle cx={cardX + cardW} cy={cy} r={m.cinemaScallopR} />
            </g>
          ))}
          {/* Concave notched vintage double rule */}
          <path
            d={buildNotchedCornerSvgPath(fx, fx, fw, fh, m.cinemaNotchR)}
            fill="none"
            stroke="#631418"
            strokeWidth={m.strokeW}
          />
          <path
            d={buildNotchedCornerSvgPath(
              fx + innerGap,
              fx + innerGap,
              fw - innerGap * 2,
              fh - innerGap * 2,
              Math.max(4, m.cinemaNotchR - innerGap * 0.6),
            )}
            fill="none"
            stroke="#631418"
            strokeOpacity="0.32"
            strokeWidth={m.thinStrokeW}
          />
          {/* Corner antique brass pin rivets */}
          <g fill="#C99846">
            <circle cx={rivetOffset} cy={rivetOffset} r={rivetR} />
            <circle cx={canvasWidth - rivetOffset} cy={rivetOffset} r={rivetR} />
            <circle cx={rivetOffset} cy={canvasHeight - rivetOffset} r={rivetR} />
            <circle
              cx={canvasWidth - rivetOffset}
              cy={canvasHeight - rivetOffset}
              r={rivetR}
            />
          </g>
          {/* Top & bottom center diamond ornaments */}
          <path d={buildDiamondPath(canvasWidth / 2, fx, dR)} fill="#631418" />
          <path
            d={buildDiamondPath(canvasWidth / 2, canvasHeight - fx, dR)}
            fill="#631418"
          />
        </svg>
      </div>
    );
  }

  if (motif === 'midnight') {
    const starPath =
      'M0 -13 L3.3 -4.5 L12.4 -4 L5.2 1.6 L7.6 10.6 L0 5.4 L-7.6 10.6 L-5.2 1.6 L-12.4 -4 L-3.3 -4.5 Z';
    const sparklePath =
      'M0 -12 Q1.5 -1.5 12 0 Q1.5 1.5 0 12 Q-1.5 1.5 -12 0 Q-1.5 -1.5 0 -12 Z';
    const heartPath =
      'M0 10 C-12 2,-13 -8,-5 -9 C-1 -9.5,0 -4.5,0 -3.2 C0 -4.5,1 -9.5,5 -9 C13 -8,12 2,0 10 Z';
    const butterflyPath =
      'M0 -1 C-7 -15,-20 -9,-13 2 C-9 6,-3 3,0 1 Z M0 -1 C7 -15,20 -9,13 2 C9 6,3 3,0 1 Z M0 2 C-11 3,-12 13,-4.5 12 Z M0 2 C11 3,12 13,4.5 12 Z';

    const arm = Math.round(m.baseMargin * 0.42);
    const dotOffset = ox + Math.round(m.baseMargin * 0.16);
    const dotR = Math.max(1.5, m.baseMargin * 0.048);
    const topY = ox + Math.round(m.baseMargin * 0.34);
    const padX = ix + Math.round(m.baseMargin * 0.28);
    const fontSize = Math.max(10, Math.round(m.baseMargin * 0.28));

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Canonical 35mm darkroom negative frame + corner crop brackets + proportional header marks */}
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <rect
            x={ox}
            y={ox}
            width={ow}
            height={oh}
            fill="none"
            stroke="rgba(244,241,234,0.22)"
            strokeWidth={m.thinStrokeW}
          />
          <path
            d={`M ${ox} ${ox + arm} V ${ox} H ${ox + arm} M ${
              ox + ow - arm
            } ${ox} H ${ox + ow} V ${ox + arm} M ${ox} ${ox + oh - arm} V ${
              ox + oh
            } H ${ox + arm} M ${ox + ow - arm} ${ox + oh} H ${ox + ow} V ${
              ox + oh - arm
            }`}
            fill="none"
            stroke="rgba(244,241,234,0.75)"
            strokeWidth={m.strokeW}
            strokeLinecap="square"
          />
          <g fill="rgba(216,180,108,0.85)">
            <circle cx={dotOffset} cy={dotOffset} r={dotR} />
            <circle cx={canvasWidth - dotOffset} cy={dotOffset} r={dotR} />
            <circle cx={dotOffset} cy={canvasHeight - dotOffset} r={dotR} />
            <circle
              cx={canvasWidth - dotOffset}
              cy={canvasHeight - dotOffset}
              r={dotR}
            />
          </g>
          <g
            fill="rgba(216,180,108,0.92)"
            fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
            fontSize={fontSize}
            fontWeight="600"
            dominantBaseline="middle"
          >
            <text x={padX} y={topY} textAnchor="start">
              KOMA 400
            </text>
            <text x={canvasWidth / 2} y={topY} textAnchor="middle">
              PHOTOBOOTH
            </text>
            <text x={canvasWidth - padX} y={topY} textAnchor="end">
              DX
            </text>
          </g>
        </svg>

        {/* Top-left Y2K chrome sparkle + hand-drawn star cluster */}
        <svg
          viewBox="0 0 80 80"
          className="absolute top-[0.8%] left-[0.4%] h-[13%] w-[22%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))' }}
        >
          <path
            d={starPath}
            transform="translate(22, 22) rotate(-14)"
            fill="rgba(244,241,234,0.12)"
            stroke="#F4F1EA"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d={sparklePath}
            transform="translate(48, 16) scale(0.72)"
            fill="#F4F1EA"
          />
          <path
            d={starPath}
            transform="translate(15, 48) rotate(22) scale(0.62)"
            fill="none"
            stroke="#F4F1EA"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>

        {/* Top-right luminous silver-ink butterfly */}
        <svg
          viewBox="0 0 76 76"
          className="absolute top-[0.8%] right-[0.4%] h-[12%] w-[21%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))' }}
        >
          <g
            transform="translate(46, 26) rotate(18) scale(1.05)"
            fill="rgba(244,241,234,0.18)"
            stroke="#F4F1EA"
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <path d={butterflyPath} />
            <path
              d="M0 -8 L0 10 M0 -8 Q-4 -14 -7 -15 M0 -8 Q4 -14 7 -15"
              fill="none"
              strokeWidth="1.2"
            />
          </g>
          <path
            d={sparklePath}
            transform="translate(22, 16) scale(0.42)"
            fill="#E5C478"
          />
        </svg>

        {/* Mid-right double-outline hearts overlapping photo edge */}
        <svg
          viewBox="0 0 64 64"
          className="absolute top-[43%] right-0 h-[10%] w-[16%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))' }}
        >
          <path
            d={heartPath}
            transform="translate(42, 34) rotate(12) scale(1.05)"
            fill="rgba(244,241,234,0.12)"
            stroke="#F4F1EA"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d={heartPath}
            transform="translate(22, 20) rotate(-18) scale(0.62)"
            fill="none"
            stroke="#F4F1EA"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>

        {/* Lower-left butterfly + star constellation */}
        <svg
          viewBox="0 0 80 80"
          className="absolute bottom-[9.5%] left-[0.4%] h-[12%] w-[21%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))' }}
        >
          <g
            transform="translate(26, 28) rotate(-18) scale(0.95)"
            fill="rgba(244,241,234,0.16)"
            stroke="#F4F1EA"
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <path d={butterflyPath} />
          </g>
          <path
            d={starPath}
            transform="translate(46, 56) rotate(14) scale(0.75)"
            fill="none"
            stroke="#F4F1EA"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d={sparklePath}
            transform="translate(18, 60) scale(0.45)"
            fill="#F4F1EA"
          />
        </svg>

        {/* Lower-right heart & sparkle */}
        <svg
          viewBox="0 0 64 64"
          className="absolute right-[0.4%] bottom-[9.5%] h-[10%] w-[16%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))' }}
        >
          <path
            d={heartPath}
            transform="translate(38, 36) rotate(-12) scale(0.95)"
            fill="none"
            stroke="#F4F1EA"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d={sparklePath}
            transform="translate(22, 18) scale(0.45)"
            fill="#E5C478"
          />
        </svg>
      </div>
    );
  }

  if (motif === 'christmas') {
    const step = m.cornerSize;
    const starOffset = ox + step * 0.5;
    const starR = Math.max(2.6, m.baseMargin * 0.088);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Canonical Art-Deco champagne-gold stepped double frame + corner micro-stars */}
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path
            d={buildSteppedDecoSvgPath(ox, ox, ow, oh, step)}
            fill="none"
            stroke="rgba(229,196,120,0.58)"
            strokeWidth={m.strokeW}
          />
          <rect
            x={ix}
            y={ix}
            width={iw}
            height={ih}
            fill="none"
            stroke="rgba(229,196,120,0.28)"
            strokeWidth={m.thinStrokeW}
          />
          <g fill="rgba(229,196,120,0.78)">
            <path d={buildFourStarPath(starOffset, starOffset, starR)} />
            <path
              d={buildFourStarPath(canvasWidth - starOffset, starOffset, starR)}
            />
            <path
              d={buildFourStarPath(
                starOffset,
                canvasHeight - starOffset,
                starR,
              )}
            />
            <path
              d={buildFourStarPath(
                canvasWidth - starOffset,
                canvasHeight - starOffset,
                starR,
              )}
            />
          </g>
        </svg>

        {/* Top-left layered evergreen pine garland + glossy ruby ornament */}
        <svg
          viewBox="0 0 120 110"
          className="absolute top-0 left-0 h-[16%] w-[34%]"
          style={{ filter: 'drop-shadow(0 4px 6px rgba(8, 16, 10, 0.48))' }}
        >
          <defs>
            <radialGradient id="sdo-ruby-orn" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#F06458" />
              <stop offset="48%" stopColor="#C82820" />
              <stop offset="100%" stopColor="#6D100C" />
            </radialGradient>
          </defs>
          <g stroke="#193B28" strokeLinecap="round" fill="none">
            <path d="M-6 12 Q46 8 98 28" strokeWidth="7" />
            <path
              d="M8 14 L22 2 M24 14 L38 4 M42 16 L56 7 M62 20 L74 12 M18 18 L10 34 M38 20 L30 35 M58 24 L50 38"
              strokeWidth="3.2"
            />
          </g>
          <g stroke="#36704F" strokeLinecap="round" fill="none">
            <path d="M-4 10 Q42 6 88 22" strokeWidth="3.6" />
            <path
              d="M12 11 L24 1 M28 12 L42 3 M46 15 L58 6 M64 19 L76 11 M16 14 L6 27 M36 16 L28 29 M54 20 L46 32"
              strokeWidth="2.1"
            />
          </g>
          <line
            x1="26"
            y1="16"
            x2="26"
            y2="36"
            stroke="#E5C478"
            strokeWidth="1.5"
          />
          <rect x="21.5" y="34.5" width="9" height="4.5" rx="1" fill="#E5C478" />
          <circle
            cx="26"
            cy="49"
            r="11.5"
            fill="url(#sdo-ruby-orn)"
            stroke="#E5C478"
            strokeWidth="1"
          />
          <ellipse
            cx="22"
            cy="45"
            rx="3.2"
            ry="2.2"
            transform="rotate(-25 22 45)"
            fill="rgba(255,244,235,0.68)"
          />
          <g transform="translate(18, 22)">
            <ellipse
              cx="-8"
              cy="2"
              rx="11"
              ry="5"
              fill="#2A6141"
              stroke="#132F1E"
              strokeWidth="0.9"
              transform="rotate(-25)"
            />
            <ellipse
              cx="9"
              cy="2"
              rx="11"
              ry="5"
              fill="#2A6141"
              stroke="#132F1E"
              strokeWidth="0.9"
              transform="rotate(22)"
            />
            <circle cx="-3.5" cy="3" r="4" fill="#D42F25" />
            <circle cx="3.5" cy="3" r="4" fill="#C4241B" />
            <circle cx="0" cy="-2" r="4" fill="#E03B2F" />
            <circle
              cx="-1"
              cy="-3.2"
              r="1.2"
              fill="rgba(255,248,240,0.75)"
            />
          </g>
        </svg>

        {/* Top-right evergreen pine garland + champagne gold ornament */}
        <svg
          viewBox="0 0 120 110"
          className="absolute top-0 right-0 h-[16%] w-[34%]"
          style={{ filter: 'drop-shadow(0 4px 6px rgba(8, 16, 10, 0.48))' }}
        >
          <defs>
            <radialGradient id="sdo-gold-orn" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FFF0C2" />
              <stop offset="50%" stopColor="#D9AD4E" />
              <stop offset="100%" stopColor="#8A6118" />
            </radialGradient>
          </defs>
          <g stroke="#193B28" strokeLinecap="round" fill="none">
            <path d="M126 12 Q74 8 22 28" strokeWidth="7" />
            <path
              d="M112 14 L98 2 M96 14 L82 4 M78 16 L64 7 M58 20 L46 12 M102 18 L110 34 M82 20 L90 35 M62 24 L70 38"
              strokeWidth="3.2"
            />
          </g>
          <g stroke="#36704F" strokeLinecap="round" fill="none">
            <path d="M124 10 Q78 6 32 22" strokeWidth="3.6" />
            <path
              d="M108 11 L96 1 M92 12 L78 3 M74 15 L62 6 M56 19 L44 11 M104 14 L114 27 M84 16 L92 29 M66 20 L74 32"
              strokeWidth="2.1"
            />
          </g>
          <line
            x1="94"
            y1="16"
            x2="94"
            y2="39"
            stroke="#E5C478"
            strokeWidth="1.5"
          />
          <rect x="90" y="37.5" width="8" height="4.5" rx="1" fill="#F4EDE0" />
          <circle
            cx="94"
            cy="51"
            r="11"
            fill="url(#sdo-gold-orn)"
            stroke="#F4EDE0"
            strokeWidth="0.9"
          />
          <ellipse
            cx="90"
            cy="47"
            rx="3"
            ry="2"
            transform="rotate(-25 90 47)"
            fill="rgba(255,254,244,0.8)"
          />
        </svg>

        {/* Crisp ice-crystal snowflakes */}
        <svg
          viewBox="0 0 64 64"
          className="absolute top-[44%] right-[0.4%] h-[9%] w-[15%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(8,14,10,0.45))' }}
        >
          <g
            transform="translate(36, 32)"
            stroke="#E5C478"
            strokeWidth="1.7"
            strokeLinecap="round"
          >
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-15" x2="0" y2="15" />
                <path
                  d="M-4 -9 L0 -12 L4 -9 M-4 9 L0 12 L4 9"
                  fill="none"
                  strokeWidth="1.3"
                />
              </g>
            ))}
          </g>
        </svg>

        <svg
          viewBox="0 0 72 72"
          className="absolute bottom-[9%] left-[0.4%] h-[10%] w-[17%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(8,14,10,0.48))' }}
        >
          <g
            transform="translate(28, 38)"
            stroke="#F4EDE0"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.92"
          >
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-16" x2="0" y2="16" />
                <path
                  d="M-4 -9 L0 -12.5 L4 -9 M-4 9 L0 12.5 L4 9"
                  fill="none"
                  strokeWidth="1.3"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'autumn') {
    const maplePath =
      'M0 -22 L4 -10 L15 -15 L10 -3 L21 2.5 L8 8 L10 16 L0 11 L-10 16 L-8 8 L-21 2.5 L-10 -3 L-15 -15 L-4 -10 Z';
    const ginkgoPath =
      'M0 14 L0 2 C-14 0,-18 -14,-10 -18 C-4 -20,-1 -15,0 -11 C1 -15,4 -20,10 -18 C18 -14,14 0,0 2 Z';
    const cut = m.cornerSize;
    const dR = Math.max(2.2, m.baseMargin * 0.072);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Canonical heirloom 45° beveled terracotta double frame + midpoint diamonds */}
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path
            d={buildChamferedSvgPath(ox, ox, ow, oh, cut)}
            fill="none"
            stroke="rgba(178,67,34,0.46)"
            strokeWidth={m.strokeW}
          />
          <path
            d={buildChamferedSvgPath(
              ix,
              ix,
              iw,
              ih,
              Math.max(4, cut - (ix - ox) * 0.65),
            )}
            fill="none"
            stroke="rgba(209,132,46,0.34)"
            strokeWidth={m.thinStrokeW}
          />
          <path
            d={buildDiamondPath(canvasWidth / 2, ox, dR)}
            fill="rgba(178,67,34,0.58)"
          />
          <path
            d={buildDiamondPath(canvasWidth / 2, canvasHeight - ox, dR)}
            fill="rgba(178,67,34,0.58)"
          />
          <path
            d={buildDiamondPath(ox, canvasHeight / 2, dR)}
            fill="rgba(178,67,34,0.45)"
          />
          <path
            d={buildDiamondPath(canvasWidth - ox, canvasHeight / 2, dR)}
            fill="rgba(178,67,34,0.45)"
          />
        </svg>

        {/* Top-left pressed maple + golden ginkgo cluster */}
        <svg
          viewBox="0 0 110 96"
          className="absolute top-0 left-0 h-[14%] w-[28%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.32))' }}
        >
          <g transform="translate(56, 22) rotate(28) scale(0.95)">
            <path
              d={ginkgoPath}
              fill="#E2A43C"
              stroke="#855212"
              strokeWidth="1.1"
            />
          </g>
          <g transform="translate(28, 30) rotate(-24) scale(1.25)">
            <path
              d={maplePath}
              fill="#C44820"
              stroke="#6B200B"
              strokeWidth="1.1"
            />
            <path
              d="M0 -14 L0 18 M0 -2 L10 -8 M0 -2 L-10 -8"
              stroke="#6B200B"
              strokeWidth="0.9"
              fill="none"
            />
          </g>
        </svg>

        {/* Top-right sienna maple */}
        <svg
          viewBox="0 0 84 84"
          className="absolute top-0 right-0 h-[12%] w-[21%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.3))' }}
        >
          <g transform="translate(56, 28) rotate(34) scale(1.12)">
            <path
              d={maplePath}
              fill="#D4682A"
              stroke="#6E240E"
              strokeWidth="1.1"
            />
            <path
              d="M0 -14 L0 18"
              stroke="#6E240E"
              strokeWidth="0.9"
              fill="none"
            />
          </g>
        </svg>

        {/* Mid-right layered maple */}
        <svg
          viewBox="0 0 84 84"
          className="absolute top-[43%] right-0 h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.3))' }}
        >
          <g transform="translate(54, 42) rotate(44) scale(1.15)">
            <path
              d={maplePath}
              fill="#B33E1D"
              stroke="#5A1A09"
              strokeWidth="1.1"
            />
            <path
              d="M0 -14 L0 18"
              stroke="#5A1A09"
              strokeWidth="0.9"
              fill="none"
            />
          </g>
        </svg>

        {/* Lower-left layered crimson maple + ginkgo fan */}
        <svg
          viewBox="0 0 100 90"
          className="absolute bottom-[9%] left-0 h-[13%] w-[25%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.32))' }}
        >
          <g transform="translate(52, 60) rotate(36) scale(0.88)">
            <path
              d={ginkgoPath}
              fill="#DF9C36"
              stroke="#7D4A10"
              strokeWidth="1.1"
            />
          </g>
          <g transform="translate(28, 48) rotate(-20) scale(1.22)">
            <path
              d={maplePath}
              fill="#C44820"
              stroke="#6B200B"
              strokeWidth="1.1"
            />
            <path
              d="M0 -14 L0 18"
              stroke="#6B200B"
              strokeWidth="0.9"
              fill="none"
            />
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'spring') {
    const notch = m.cornerSize;
    const dotOffset = ox + Math.round(notch * 0.36);
    const dotR = Math.max(1.8, m.baseMargin * 0.055);

    const Blossom = ({
      x,
      y,
      s,
      rot = 0,
    }: {
      x: number;
      y: number;
      s: number;
      rot?: number;
    }) => (
      <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${s})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            d="M0 0 C-6.5 -4,-7 -14,-2 -17 L0 -13 L2 -17 C7 -14,6.5 -4,0 0 Z"
            fill="url(#sdo-sakura-petal)"
            stroke="#CF718B"
            strokeWidth="0.85"
            transform={`rotate(${a})`}
          />
        ))}
        <circle cx="0" cy="0" r="2.8" fill="#E8A446" />
      </g>
    );

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Canonical Japanese washi scalloped-corner double hairline + golden stamen dots */}
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path
            d={buildNotchedCornerSvgPath(ox, ox, ow, oh, notch)}
            fill="none"
            stroke="rgba(209,108,132,0.46)"
            strokeWidth={m.strokeW}
          />
          <path
            d={buildNotchedCornerSvgPath(
              ix,
              ix,
              iw,
              ih,
              Math.max(4, notch * 0.72),
            )}
            fill="none"
            stroke="rgba(209,108,132,0.22)"
            strokeWidth={m.thinStrokeW}
          />
          <g fill="rgba(232,164,70,0.82)">
            <circle cx={dotOffset} cy={dotOffset} r={dotR} />
            <circle cx={canvasWidth - dotOffset} cy={dotOffset} r={dotR} />
            <circle cx={dotOffset} cy={canvasHeight - dotOffset} r={dotR} />
            <circle
              cx={canvasWidth - dotOffset}
              cy={canvasHeight - dotOffset}
              r={dotR}
            />
          </g>
        </svg>

        {/* Arching top-left cherry blossom branch */}
        <svg
          viewBox="0 0 130 90"
          className="absolute top-0 left-0 h-[14%] w-[34%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(68, 26, 40, 0.26))' }}
        >
          <defs>
            <radialGradient id="sdo-sakura-petal" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#F2A4BC" />
              <stop offset="60%" stopColor="#FCE1EA" />
              <stop offset="100%" stopColor="#FFF7F9" />
            </radialGradient>
          </defs>
          <path
            d="M-6 30 Q42 16 106 34 M38 22 Q56 10 74 14"
            fill="none"
            stroke="#6C464D"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <Blossom x={28} y={26} s={1.2} rot={10} />
          <Blossom x={62} y={26} s={0.92} rot={-18} />
          <Blossom x={92} y={34} s={0.74} rot={24} />
          <Blossom x={68} y={13} s={0.62} rot={-8} />
        </svg>

        {/* Drifting loose petals on top-right */}
        <svg
          viewBox="0 0 60 60"
          className="absolute top-[1%] right-[0.5%] h-[9%] w-[15%]"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(68,26,40,0.22))' }}
        >
          <path
            d="M0 7 C5 2,5 -5,1.2 -7 L0 -4.5 L-1.2 -7 C-5 -5,-5 2,0 7 Z"
            transform="translate(36, 20) rotate(36) scale(1.2)"
            fill="#F9D0DE"
            stroke="#CF718B"
            strokeWidth="0.9"
          />
          <path
            d="M0 7 C5 2,5 -5,1.2 -7 L0 -4.5 L-1.2 -7 C-5 -5,-5 2,0 7 Z"
            transform="translate(22, 40) rotate(-24) scale(0.95)"
            fill="#FCE4EC"
            stroke="#CF718B"
            strokeWidth="0.9"
          />
        </svg>

        {/* Mid-right sakura blossom */}
        <svg
          viewBox="0 0 64 64"
          className="absolute top-[43%] right-[0.3%] h-[10%] w-[16%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(68,26,40,0.24))' }}
        >
          <defs>
            <radialGradient id="sdo-sakura-mid" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#F2A4BC" />
              <stop offset="100%" stopColor="#FFF7F9" />
            </radialGradient>
          </defs>
          <g transform="translate(36, 32) rotate(-14) scale(1.1)">
            {[0, 72, 144, 216, 288].map((a) => (
              <path
                key={a}
                d="M0 0 C-6.5 -4,-7 -14,-2 -17 L0 -13 L2 -17 C7 -14,6.5 -4,0 0 Z"
                fill="url(#sdo-sakura-mid)"
                stroke="#CF718B"
                strokeWidth="0.85"
                transform={`rotate(${a})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.8" fill="#E8A446" />
          </g>
        </svg>

        {/* Lower-left blossom & branch tip */}
        <svg
          viewBox="0 0 80 76"
          className="absolute bottom-[9%] left-0 h-[11%] w-[22%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(68,26,40,0.25))' }}
        >
          <defs>
            <radialGradient id="sdo-sakura-low" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#F2A4BC" />
              <stop offset="100%" stopColor="#FFF7F9" />
            </radialGradient>
          </defs>
          <path
            d="M-4 54 Q26 42 54 46"
            fill="none"
            stroke="#6C464D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <g transform="translate(26, 44) rotate(22) scale(1.12)">
            {[0, 72, 144, 216, 288].map((a) => (
              <path
                key={a}
                d="M0 0 C-6.5 -4,-7 -14,-2 -17 L0 -13 L2 -17 C7 -14,6.5 -4,0 0 Z"
                fill="url(#sdo-sakura-low)"
                stroke="#CF718B"
                strokeWidth="0.85"
                transform={`rotate(${a})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.8" fill="#E8A446" />
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'cafe') {
    const toothW = Math.max(12, Math.round(m.baseMargin * 0.36));
    const toothH = Math.max(5, Math.round(m.baseMargin * 0.16));
    const topTeeth: string[] = ['M 0 0'];
    const botTeeth: string[] = [`M 0 ${canvasHeight}`];
    for (let x = 0; x <= canvasWidth + toothW; x += toothW) {
      topTeeth.push(`L ${(x + toothW * 0.5).toFixed(1)} ${toothH} L ${x + toothW} 0`);
      botTeeth.push(
        `L ${(x + toothW * 0.5).toFixed(1)} ${canvasHeight - toothH} L ${x + toothW} ${canvasHeight}`,
      );
    }
    topTeeth.push('Z');
    botTeeth.push('Z');

    const tearTopY = Math.round(m.baseMargin * 0.86);
    const dash = Math.max(4, Math.round(m.baseMargin * 0.15));
    const topY = Math.round(ox + (tearTopY - ox) * 0.52);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path d={topTeeth.join(' ')} fill="rgba(37,53,40,0.12)" />
          <path d={botTeeth.join(' ')} fill="rgba(37,53,40,0.12)" />
          <rect
            x={ox}
            y={ox}
            width={ow}
            height={oh}
            fill="none"
            stroke="rgba(92,127,84,0.44)"
            strokeWidth={m.thinStrokeW}
          />
          <g
            stroke="rgba(37,53,40,0.36)"
            strokeWidth={m.thinStrokeW}
            strokeDasharray={`${dash} ${(dash * 0.85).toFixed(1)}`}
          >
            <line x1={ix} y1={tearTopY} x2={canvasWidth - ix} y2={tearTopY} />
            <line
              x1={ix}
              y1={canvasHeight - ix}
              x2={canvasWidth - ix}
              y2={canvasHeight - ix}
            />
          </g>
          <g
            fill="rgba(37,53,40,0.78)"
            fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
            fontSize={fontSize}
            fontWeight="600"
            dominantBaseline="middle"
          >
            <text x={ix} y={topY} textAnchor="start">
              ORDER #04
            </text>
            <text x={canvasWidth - ix} y={topY} textAnchor="end">
              KOMA CAFÉ
            </text>
          </g>
        </svg>

        {/* Top-left roasted coffee bean & warm rising steam wisps */}
        <svg
          viewBox="0 0 64 64"
          className="absolute top-[1.4%] left-[0.4%] h-[9%] w-[16%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(37, 53, 40, 0.24))' }}
        >
          <path
            d="M22 18 Q18 11 23 5 M33 17 Q30 10 35 4"
            fill="none"
            stroke="#5C7F54"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.78"
          />
          <g transform="translate(28, 37) rotate(-28)">
            <ellipse
              cx="0"
              cy="0"
              rx="11"
              ry="15"
              fill="#5B3824"
              stroke="#331D10"
              strokeWidth="1.4"
            />
            <path
              d="M0 -13 C3.5 -5, -3.5 5, 0 13"
              fill="none"
              stroke="#F7F3E7"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M-5 -7 Q-7 0 -5 7"
              fill="none"
              stroke="rgba(247,243,231,0.3)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Mid-left circular botanical rubber café stamp */}
        <svg
          viewBox="0 0 72 72"
          className="absolute top-[44%] left-[0.2%] h-[10%] w-[17%]"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(37, 53, 40, 0.16))' }}
        >
          <g transform="translate(32, 36) rotate(-14)">
            <circle
              cx="0"
              cy="0"
              r="23"
              fill="rgba(247,243,231,0.72)"
              stroke="rgba(92,127,84,0.68)"
              strokeWidth="1.6"
            />
            <circle
              cx="0"
              cy="0"
              r="18.5"
              fill="none"
              stroke="rgba(92,127,84,0.46)"
              strokeWidth="0.9"
              strokeDasharray="3 2.5"
            />
            <line
              x1="-17"
              y1="-6"
              x2="17"
              y2="-6"
              stroke="rgba(37,53,40,0.42)"
              strokeWidth="0.9"
            />
            <line
              x1="-17"
              y1="6"
              x2="17"
              y2="6"
              stroke="rgba(37,53,40,0.42)"
              strokeWidth="0.9"
            />
            <circle cx="0" cy="-11.5" r="2.2" fill="#5C7F54" />
            <text
              x="0"
              y="0.5"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(37,53,40,0.82)"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="6.6"
              fontWeight="700"
              letterSpacing="0.8"
            >
              BREWED
            </text>
            <text
              x="0"
              y="12"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(92,127,84,0.88)"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="5.2"
              fontWeight="600"
            >
              NO. 04
            </text>
          </g>
        </svg>

        {/* Lower-right iced matcha takeaway cup */}
        <svg
          viewBox="0 0 74 84"
          className="absolute bottom-[7.5%] right-[0.4%] h-[12%] w-[19%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(37, 53, 40, 0.28))' }}
        >
          <g transform="translate(38, 44) rotate(7) translate(-38, -44)">
            <line
              x1="44"
              y1="6"
              x2="38"
              y2="30"
              stroke="#C96A22"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M20 26 L56 26 L50 72 Q49 75 45 75 L31 75 Q27 75 26 72 Z"
              fill="#F7F3E7"
              stroke="#253528"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M22.5 40 L53.5 40 L49.4 71.5 Q48.8 73.5 45.2 73.5 L30.8 73.5 Q27.2 73.5 26.6 71.5 Z"
              fill="#7FA36E"
            />
            <path
              d="M21.5 34 L54.5 34 L53.6 41 Q44 44 38 40 Q30 37 22.4 41 Z"
              fill="#EAE0C8"
            />
            <rect
              x="27"
              y="43"
              width="9"
              height="8"
              rx="1.5"
              transform="rotate(-8 31.5 47)"
              fill="rgba(255,255,255,0.45)"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="0.9"
            />
            <rect
              x="40"
              y="45"
              width="8"
              height="8"
              rx="1.5"
              transform="rotate(11 44 49)"
              fill="rgba(255,255,255,0.45)"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="0.9"
            />
            <path
              d="M21 22 A17 11 0 0 1 55 22"
              fill="rgba(247,243,231,0.68)"
              stroke="#253528"
              strokeWidth="1.5"
            />
            <rect
              x="17"
              y="22"
              width="42"
              height="5.5"
              rx="2.5"
              fill="#F7F3E7"
              stroke="#253528"
              strokeWidth="1.6"
            />
            <path
              d="M23.2 51 L52.8 51 L51.2 63 L24.8 63 Z"
              fill="#D6B88D"
              stroke="#253528"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="38" cy="57" r="2.6" fill="#253528" />
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'valentine') {
    const bandThickness = Math.max(4, Math.round(m.baseMargin * 0.14));
    const stripePitch = Math.max(18, Math.round(m.baseMargin * 0.55));
    const stripeLen = Math.round(stripePitch * 0.52);
    const skew = Math.round(bandThickness * 0.75);

    const hStripes = (yTop: number) => {
      const items: { points: string; fill: string; key: string }[] = [];
      let idx = 0;
      const maxRight = canvasWidth - ox - skew;
      for (let x = ox; x < maxRight - stripeLen * 0.35; x += stripePitch) {
        const w = Math.min(stripeLen, maxRight - x);
        items.push({
          key: `h-${yTop}-${idx}`,
          fill: idx % 2 === 0 ? 'rgba(184,41,61,0.8)' : 'rgba(44,68,107,0.7)',
          points: `${x + skew},${yTop} ${x + w + skew},${yTop} ${x + w},${
            yTop + bandThickness
          } ${x},${yTop + bandThickness}`,
        });
        idx++;
      }
      return items;
    };

    const vStripes = (xLeft: number) => {
      const items: { points: string; fill: string; key: string }[] = [];
      let idx = 0;
      const startY = ox + bandThickness + 6;
      const maxBottom = canvasHeight - ox - bandThickness - 6 - skew;
      for (let y = startY; y < maxBottom - stripeLen * 0.35; y += stripePitch) {
        const h = Math.min(stripeLen, maxBottom - y);
        items.push({
          key: `v-${xLeft}-${idx}`,
          fill: idx % 2 === 0 ? 'rgba(44,68,107,0.7)' : 'rgba(184,41,61,0.8)',
          points: `${xLeft},${y + skew} ${xLeft + bandThickness},${y} ${
            xLeft + bandThickness
          },${y + h} ${xLeft},${y + h + skew}`,
        });
        idx++;
      }
      return items;
    };

    const allStripes = [
      ...hStripes(ox),
      ...hStripes(canvasHeight - ox - bandThickness),
      ...vStripes(ox),
      ...vStripes(canvasWidth - ox - bandThickness),
    ];

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          {allStripes.map((s) => (
            <polygon key={s.key} points={s.points} fill={s.fill} />
          ))}
          <rect
            x={ix + 2}
            y={ix + 2}
            width={iw - 4}
            height={ih - 4}
            fill="none"
            stroke="rgba(122,30,46,0.24)"
            strokeWidth={m.thinStrokeW}
          />
        </svg>

        {/* Top-left crimson silk ribbon bow */}
        <svg
          viewBox="0 0 78 60"
          className="absolute top-[1%] left-[0.4%] h-[10%] w-[19%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(122, 30, 46, 0.28))' }}
        >
          <g transform="translate(36, 28) rotate(-12) translate(-36, -28)">
            <path
              d="M34 30 C26 38, 22 46, 16 54 M38 30 C46 39, 52 46, 56 54"
              fill="none"
              stroke="#B8293D"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M34 28 C22 14, 10 20, 14 31 C17 38, 27 34, 34 29 Z"
              fill="#C83448"
              stroke="#7A1E2E"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M38 28 C50 14, 62 20, 58 31 C55 38, 45 34, 38 29 Z"
              fill="#C83448"
              stroke="#7A1E2E"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M28 26 C22 21, 17 24, 19 29 M44 26 C50 21, 55 24, 53 29"
              fill="none"
              stroke="rgba(250,240,241,0.48)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <ellipse
              cx="36"
              cy="29"
              rx="4.2"
              ry="3.6"
              fill="#9C1F31"
              stroke="#7A1E2E"
              strokeWidth="1.2"
            />
          </g>
        </svg>

        {/* Top-right vintage postmark & wavy air-mail cancellation lines */}
        <svg
          viewBox="0 0 92 58"
          className="absolute top-[1%] right-[0.4%] h-[10%] w-[22%]"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(122, 30, 46, 0.16))' }}
        >
          <g transform="translate(48, 28) rotate(6) translate(-48, -28)">
            <g
              fill="none"
              stroke="rgba(122,30,46,0.44)"
              strokeWidth="1.2"
              strokeLinecap="round"
            >
              <path d="M6 20 Q16 16 26 20 T46 20" />
              <path d="M6 27 Q16 23 26 27 T46 27" />
              <path d="M6 34 Q16 30 26 34 T46 34" />
            </g>
            <circle
              cx="64"
              cy="28"
              r="17"
              fill="rgba(250,240,241,0.62)"
              stroke="rgba(122,30,46,0.58)"
              strokeWidth="1.3"
            />
            <circle
              cx="64"
              cy="28"
              r="12.5"
              fill="none"
              stroke="rgba(122,30,46,0.4)"
              strokeWidth="0.9"
            />
            <path
              d="M64 33 C64 33, 58 29.2, 58 25.8 C58 23.8, 59.8 22.6, 61.7 23.3 C62.8 23.7, 63.5 24.5, 64 25.4 C64.5 24.5, 65.2 23.7, 66.3 23.3 C68.2 22.6, 70 23.8, 70 25.8 C70 29.2, 64 33, 64 33 Z"
              fill="rgba(184,41,61,0.72)"
            />
          </g>
        </svg>

        {/* Lower-right embossed crimson wax seal with ivory heart */}
        <svg
          viewBox="0 0 76 76"
          className="absolute bottom-[7.5%] right-[0.4%] h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(90, 16, 28, 0.34))' }}
        >
          <path
            d="M40 12 C48 11, 56 15, 61 22 C66 28, 67 37, 64 45 C61 54, 54 61, 45 63 C36 65, 26 62, 20 55 C14 48, 13 38, 16 29 C19 20, 29 13, 40 12 Z"
            fill="#A62033"
            stroke="#7A1E2E"
            strokeWidth="1.4"
          />
          <circle
            cx="40"
            cy="38"
            r="19.5"
            fill="#B8293D"
            stroke="#8C1B2B"
            strokeWidth="1.3"
          />
          <path
            d="M25 27 A18 18 0 0 1 46 21"
            fill="none"
            stroke="rgba(255,224,228,0.45)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M40 46.5 C40 46.5, 30 40.5, 30 34.5 C30 31, 33 29, 36.2 30.2 C38 30.9, 39.2 32.3, 40 33.8 C40.8 32.3, 42 30.9, 43.8 30.2 C47 29, 50 31, 50 34.5 C50 40.5, 40 46.5, 40 46.5 Z"
            fill="#FAF0F1"
            stroke="#8C1B2B"
            strokeWidth="0.9"
          />
        </svg>
      </div>
    );
  }

  if (motif === 'y2k') {
    const arm = Math.round(m.baseMargin * 0.44);
    const topY = Math.round(ox + (m.baseMargin - ox) * 0.48);
    const padX = ox + arm + Math.round(m.baseMargin * 0.22);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.23));
    const y2kStarPath =
      'M0 -22 Q2.6 -3.6 19 0 Q2.6 3.6 0 22 Q-2.6 3.6 -19 0 Q-2.6 -3.6 0 -22 Z';

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path
            d={buildChamferedSvgPath(
              ox,
              ox,
              ow,
              oh,
              Math.round(m.cornerSize * 0.75),
            )}
            fill="none"
            stroke="rgba(24,40,76,0.22)"
            strokeWidth={m.thinStrokeW}
          />
          <path
            d={`M ${ox} ${ox + arm} V ${ox} H ${ox + arm} M ${
              ox + ow - arm
            } ${ox} H ${ox + ow} V ${ox + arm} M ${ox} ${ox + oh - arm} V ${
              ox + oh
            } H ${ox + arm} M ${ox + ow - arm} ${ox + oh} H ${ox + ow} V ${
              ox + oh - arm
            }`}
            fill="none"
            stroke="rgba(42,91,224,0.78)"
            strokeWidth={m.strokeW}
            strokeLinecap="square"
          />
          <g
            fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
            fontSize={fontSize}
            fontWeight="600"
            dominantBaseline="middle"
          >
            <text x={padX} y={topY} textAnchor="start" fill="rgba(24,40,76,0.8)">
              DSC 2004
            </text>
            <text
              x={canvasWidth / 2}
              y={topY}
              textAnchor="middle"
              fill="rgba(42,91,224,0.88)"
            >
              ● HQ FINE
            </text>
            <text
              x={canvasWidth - padX}
              y={topY}
              textAnchor="end"
              fill="rgba(24,40,76,0.8)"
            >
              3.2MP
            </text>
          </g>
        </svg>

        {/* Top-left liquid chrome Y2K 4-point starburst cluster */}
        <svg
          viewBox="0 0 80 76"
          className="absolute top-[1.2%] left-[0.4%] h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(24, 40, 76, 0.28))' }}
        >
          <g transform="translate(28, 30)">
            <path
              d={y2kStarPath}
              fill="#F6F9FF"
              stroke="#2A5BE0"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <line
              x1="0"
              y1="-14"
              x2="0"
              y2="14"
              stroke="rgba(42,91,224,0.34)"
              strokeWidth="1"
            />
            <line
              x1="-12"
              y1="0"
              x2="12"
              y2="0"
              stroke="rgba(42,91,224,0.34)"
              strokeWidth="1"
            />
          </g>
          <g transform="translate(56, 20) scale(0.5)">
            <path d={y2kStarPath} fill="#2A5BE0" />
          </g>
          <g transform="translate(18, 56) scale(0.42)">
            <path
              d={y2kStarPath}
              fill="#DCE5F5"
              stroke="#18284C"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>

        {/* Mid-left orbital chrome ring & pearl */}
        <svg
          viewBox="0 0 68 52"
          className="absolute top-[44%] left-[0.2%] h-[8.5%] w-[16%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(24, 40, 76, 0.22))' }}
        >
          <ellipse
            cx="32"
            cy="26"
            rx="21"
            ry="7.5"
            transform="rotate(-22 32 26)"
            fill="none"
            stroke="#2A5BE0"
            strokeWidth="1.7"
          />
          <circle
            cx="46"
            cy="19"
            r="4.2"
            fill="#F6F9FF"
            stroke="#18284C"
            strokeWidth="1.3"
          />
          <g transform="translate(16, 14) scale(0.28)">
            <path d={y2kStarPath} fill="#2A5BE0" />
          </g>
        </svg>

        {/* Lower-right mini iridescent CD-R disc & cobalt glint */}
        <svg
          viewBox="0 0 76 76"
          className="absolute bottom-[7.5%] right-[0.4%] h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(24, 40, 76, 0.28))' }}
        >
          <circle
            cx="40"
            cy="38"
            r="23"
            fill="#E6EEF9"
            stroke="#18284C"
            strokeWidth="1.5"
          />
          <path
            d="M40 38 L54 20 A22.5 22.5 0 0 1 62 35 Z"
            fill="rgba(116,186,255,0.48)"
          />
          <path
            d="M40 38 L26 56 A22.5 22.5 0 0 1 18 41 Z"
            fill="rgba(174,148,255,0.4)"
          />
          <path
            d="M40 38 L24 22 A22.5 22.5 0 0 1 36 16 Z"
            fill="rgba(255,255,255,0.68)"
          />
          <circle
            cx="40"
            cy="38"
            r="8.2"
            fill="#CBD6E8"
            stroke="#18284C"
            strokeWidth="1.2"
          />
          <circle
            cx="40"
            cy="38"
            r="3.8"
            fill="#E5EAF1"
            stroke="#18284C"
            strokeWidth="1.1"
          />
          <g transform="translate(57, 20) scale(0.36)">
            <path d={y2kStarPath} fill="#2A5BE0" />
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'press') {
    const innerTopY = Math.round(m.baseMargin * 0.86);
    const cr = Math.max(3.2, m.baseMargin * 0.095);
    const midInset = (ox + ix) * 0.5;
    const topY = Math.round(ox + (innerTopY - ox) * 0.52);
    const padX = ix + Math.round(m.baseMargin * 0.14);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));
    const crossStroke = Math.max(1, m.thinStrokeW * 0.95);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <rect
            x={ox}
            y={ox}
            width={ow}
            height={oh}
            fill="none"
            stroke="rgba(26,25,23,0.8)"
            strokeWidth={Number((m.strokeW * 1.25).toFixed(2))}
          />
          <rect
            x={ix}
            y={innerTopY}
            width={iw}
            height={canvasHeight - ix - innerTopY}
            fill="none"
            stroke="rgba(26,25,23,0.34)"
            strokeWidth={m.thinStrokeW}
          />
          <g
            fill="none"
            stroke="rgba(200,50,30,0.82)"
            strokeWidth={crossStroke}
          >
            {[midInset, canvasWidth - midInset].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy={canvasHeight / 2} r={cr * 0.62} />
                <line
                  x1={cx - cr}
                  y1={canvasHeight / 2}
                  x2={cx + cr}
                  y2={canvasHeight / 2}
                />
                <line
                  x1={cx}
                  y1={canvasHeight / 2 - cr}
                  x2={cx}
                  y2={canvasHeight / 2 + cr}
                />
              </g>
            ))}
          </g>
          <g
            fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
            fontSize={fontSize}
            fontWeight="600"
            dominantBaseline="middle"
          >
            <text x={padX} y={topY} textAnchor="start" fill="rgba(26,25,23,0.82)">
              VOL. IV
            </text>
            <text
              x={canvasWidth / 2}
              y={topY}
              textAnchor="middle"
              fill="rgba(26,25,23,0.82)"
            >
              THE KOMA DAILY
            </text>
            <text
              x={canvasWidth - padX}
              y={topY}
              textAnchor="end"
              fill="rgba(200,50,30,0.9)"
            >
              EXTRA
            </text>
          </g>
        </svg>

        {/* Top-left printmaker's corner crop & CMYK calibration swatches */}
        <svg
          viewBox="0 0 60 60"
          className="absolute top-[1.4%] left-[0.4%] h-[8.5%] w-[15%]"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(26, 25, 23, 0.22))' }}
        >
          <path
            d="M10 32 V10 H32"
            fill="none"
            stroke="#1A1917"
            strokeWidth="2.4"
            strokeLinecap="square"
          />
          <rect x="14" y="14" width="6.5" height="6.5" fill="#1A1917" />
          <rect x="22.5" y="14" width="6.5" height="6.5" fill="#C8321E" />
          <rect x="14" y="22.5" width="6.5" height="6.5" fill="#D4A13B" />
          <rect
            x="22.5"
            y="22.5"
            width="6.5"
            height="6.5"
            fill="#ECE7DC"
            stroke="#1A1917"
            strokeWidth="1.1"
          />
        </svg>

        {/* Lower-left halftone ink dots & editorial press bar */}
        <svg
          viewBox="0 0 68 56"
          className="absolute bottom-[9.5%] left-[0.4%] h-[8.5%] w-[16%]"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(26, 25, 23, 0.2))' }}
        >
          <circle cx="14" cy="40" r="3.4" fill="#1A1917" />
          <circle cx="24" cy="40" r="2.8" fill="#1A1917" />
          <circle cx="34" cy="40" r="2.1" fill="#C8321E" />
          <circle cx="14" cy="30" r="2.8" fill="#1A1917" />
          <circle cx="24" cy="30" r="2.1" fill="#C8321E" />
          <circle cx="14" cy="20" r="2" fill="#1A1917" />
          <rect x="10" y="47" width="32" height="2.4" fill="#1A1917" />
        </svg>

        {/* Lower-right tilted vermilion rubber press stamp */}
        <svg
          viewBox="0 0 94 56"
          className="absolute bottom-[7.5%] right-[0.4%] h-[11%] w-[22%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(26, 25, 23, 0.24))' }}
        >
          <g transform="translate(47, 28) rotate(-9) translate(-47, -28)">
            <rect
              x="10"
              y="11"
              width="74"
              height="34"
              rx="3"
              fill="rgba(236,231,220,0.9)"
              stroke="#C8321E"
              strokeWidth="2.2"
            />
            <rect
              x="14"
              y="15"
              width="66"
              height="26"
              rx="1.5"
              fill="none"
              stroke="#C8321E"
              strokeWidth="0.9"
            />
            <text
              x="47"
              y="26"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#C8321E"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="12.5"
              fontWeight="700"
              letterSpacing="2"
            >
              EXTRA
            </text>
            <text
              x="47"
              y="36.2"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#1A1917"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="5.2"
              fontWeight="600"
              letterSpacing="0.8"
            >
              PRESS EDITION
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'newyear') {
    const step = m.cornerSize;
    const starOffset = ox + step * 0.5;
    const starR = Math.max(2.8, m.baseMargin * 0.095);
    const topY = Math.round(ox + (m.baseMargin - ox) * 0.48);
    const fontSize = Math.max(8.5, Math.round(m.baseMargin * 0.22));
    const sparkPath =
      'M0 -13 Q1.6 -1.8 13 0 Q1.6 1.8 0 13 Q-1.6 1.8 -13 0 Q-1.6 -1.8 0 -13 Z';

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Canonical midnight-gala Art-Deco champagne-gold frame + 2027 masthead */}
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 h-full w-full"
        >
          <path
            d={buildSteppedDecoSvgPath(ox, ox, ow, oh, step)}
            fill="none"
            stroke="rgba(242,207,126,0.65)"
            strokeWidth={m.strokeW}
          />
          <rect
            x={ix}
            y={ix}
            width={iw}
            height={ih}
            fill="none"
            stroke="rgba(242,207,126,0.26)"
            strokeWidth={m.thinStrokeW}
          />
          <g fill="rgba(242,207,126,0.92)">
            <path d={buildFourStarPath(starOffset, starOffset, starR)} />
            <path
              d={buildFourStarPath(canvasWidth - starOffset, starOffset, starR)}
            />
            <path
              d={buildFourStarPath(
                starOffset,
                canvasHeight - starOffset,
                starR,
              )}
            />
            <path
              d={buildFourStarPath(
                canvasWidth - starOffset,
                canvasHeight - starOffset,
                starR,
              )}
            />
          </g>
          <text
            x={canvasWidth / 2}
            y={topY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="rgba(242,207,126,0.92)"
            fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
            fontSize={fontSize}
            fontWeight="600"
          >
            ★ HAPPY NEW YEAR · 2027 ★
          </text>
        </svg>

        {/* Top-left radiant champagne-gold firework burst */}
        <svg
          viewBox="0 0 84 84"
          className="absolute top-[0.6%] left-[0.4%] h-[13%] w-[22%]"
          style={{ filter: 'drop-shadow(0 3px 6px rgba(6, 8, 16, 0.72))' }}
        >
          <g transform="translate(32, 32)" strokeLinecap="round">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
              (a, i) => (
                <g key={a} transform={`rotate(${a})`}>
                  <line
                    x1="0"
                    y1="-7"
                    x2="0"
                    y2={i % 2 === 0 ? '-24' : '-17'}
                    stroke={i % 2 === 0 ? '#F2CF7E' : '#F8F2E4'}
                    strokeWidth={i % 2 === 0 ? '1.6' : '1.1'}
                  />
                  <circle
                    cx="0"
                    cy={i % 2 === 0 ? '-27' : '-20'}
                    r={i % 2 === 0 ? '1.7' : '1.2'}
                    fill={i % 2 === 0 ? '#FFF3D1' : '#F2CF7E'}
                  />
                </g>
              ),
            )}
            <circle cx="0" cy="0" r="3.4" fill="#FFF3D1" />
          </g>
          <path
            d={sparkPath}
            transform="translate(64, 20) scale(0.45)"
            fill="#F2CF7E"
          />
        </svg>

        {/* Top-right champagne & pearl starburst cluster */}
        <svg
          viewBox="0 0 72 72"
          className="absolute top-[0.8%] right-[0.4%] h-[11%] w-[18%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(6, 8, 16, 0.68))' }}
        >
          <path
            d={sparkPath}
            transform="translate(46, 24) scale(1.15)"
            fill="#F2CF7E"
            stroke="#FFF4D6"
            strokeWidth="0.9"
          />
          <path
            d={sparkPath}
            transform="translate(22, 18) scale(0.55)"
            fill="#F8F2E4"
          />
          <path
            d={sparkPath}
            transform="translate(52, 50) scale(0.48)"
            fill="#F8F2E4"
          />
          <circle cx="30" cy="38" r="2" fill="#F2CF7E" />
        </svg>

        {/* Mid-right gold confetti ribbon & glint */}
        <svg
          viewBox="0 0 56 64"
          className="absolute top-[43%] right-[0.3%] h-[9%] w-[14%]"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(6, 8, 16, 0.6))' }}
        >
          <path
            d="M34 10 Q24 20 34 30 T32 52"
            fill="none"
            stroke="#F2CF7E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d={sparkPath}
            transform="translate(18, 28) scale(0.45)"
            fill="#F8F2E4"
          />
          <circle cx="42" cy="40" r="2.2" fill="#F2CF7E" />
        </svg>

        {/* Lower-left champagne gold burst & confetti */}
        <svg
          viewBox="0 0 76 76"
          className="absolute bottom-[8.5%] left-[0.4%] h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(6, 8, 16, 0.7))' }}
        >
          <g transform="translate(28, 44)" strokeLinecap="round">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => (
              <line
                key={a}
                x1="0"
                y1="-6"
                x2="0"
                y2={i % 2 === 0 ? '-19' : '-13'}
                stroke={i % 2 === 0 ? '#F2CF7E' : '#F8F2E4'}
                strokeWidth="1.5"
                transform={`rotate(${a})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.6" fill="#FFF3D1" />
          </g>
          <path
            d={sparkPath}
            transform="translate(52, 24) scale(0.5)"
            fill="#F2CF7E"
          />
          <circle cx="54" cy="54" r="2" fill="#F8F2E4" />
        </svg>

        {/* Lower-right tilted champagne-gold 2027 foil seal */}
        <svg
          viewBox="0 0 88 54"
          className="absolute right-[0.4%] bottom-[7.5%] h-[11%] w-[19%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(6, 8, 16, 0.72))' }}
        >
          <g transform="translate(44, 27) rotate(-8) translate(-44, -27)">
            <rect
              x="8"
              y="10"
              width="72"
              height="34"
              rx="4"
              fill="rgba(17,19,29,0.9)"
              stroke="#F2CF7E"
              strokeWidth="2"
            />
            <rect
              x="12"
              y="14"
              width="64"
              height="26"
              rx="2"
              fill="none"
              stroke="rgba(242,207,126,0.45)"
              strokeWidth="0.9"
            />
            <text
              x="44"
              y="26.5"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#F2CF7E"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="13.5"
              fontWeight="700"
              letterSpacing="2.2"
            >
              2027
            </text>
            <text
              x="44"
              y="36"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#F8F2E4"
              fontFamily="ui-monospace, 'IBM Plex Mono', monospace"
              fontSize="4.8"
              fontWeight="600"
              letterSpacing="0.9"
            >
              NEW YEAR
            </text>
          </g>
        </svg>
      </div>
    );
  }

  // Summer Coast — sunlit sea-glass Riviera postcard with rounded frame & dashed air-mail inner rule
  const rad = Math.round(m.baseMargin * 0.34);
  const dash = Math.max(4, Math.round(m.baseMargin * 0.16));
  const dotOffset = ix + Math.round(m.baseMargin * 0.14);
  const dotR = Math.max(1.8, m.baseMargin * 0.052);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <svg
        viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
        className="absolute inset-0 h-full w-full"
      >
        <path
          d={buildRoundedRectSvgPath(ox, ox, ow, oh, rad)}
          fill="none"
          stroke="rgba(23,52,71,0.36)"
          strokeWidth={m.strokeW}
        />
        <path
          d={buildRoundedRectSvgPath(
            ix,
            ix,
            iw,
            ih,
            Math.max(4, rad - (ix - ox) * 0.5),
          )}
          fill="none"
          stroke="rgba(54,135,113,0.38)"
          strokeWidth={m.thinStrokeW}
          strokeDasharray={`${dash} ${(dash * 0.9).toFixed(1)}`}
        />
        <g fill="rgba(224,122,56,0.78)">
          <circle cx={dotOffset} cy={dotOffset} r={dotR} />
          <circle cx={canvasWidth - dotOffset} cy={dotOffset} r={dotR} />
          <circle cx={dotOffset} cy={canvasHeight - dotOffset} r={dotR} />
          <circle
            cx={canvasWidth - dotOffset}
            cy={canvasHeight - dotOffset}
            r={dotR}
          />
        </g>
      </svg>

      {/* Top-left warm terracotta sunburst */}
      <svg
        viewBox="0 0 68 68"
        className="absolute top-[0.6%] left-[0.5%] h-[10%] w-[17%]"
        style={{ filter: 'drop-shadow(0 3px 4px rgba(20, 42, 54, 0.24))' }}
      >
        <g
          transform="translate(28, 28)"
          stroke="#E07A38"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="0" cy="0" r="8" fill="#E07A38" />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
            <line
              key={a}
              x1="0"
              y1="-11.5"
              x2="0"
              y2="-16.5"
              transform={`rotate(${a})`}
            />
          ))}
        </g>
      </svg>

      {/* Top-right 2-layer dappled coastal palm frond */}
      <svg
        viewBox="0 0 120 100"
        className="absolute top-0 right-0 h-[15%] w-[32%]"
        style={{ filter: 'drop-shadow(0 4px 6px rgba(15, 38, 48, 0.3))' }}
      >
        <g
          transform="translate(-4, 7)"
          stroke="rgba(18, 52, 46, 0.26)"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M124 10 Q78 18 36 52" strokeWidth="3.6" />
          <path
            d="M104 14 Q92 2 76 6 M90 20 Q74 8 58 18 M74 28 Q58 18 44 30 M102 18 Q106 34 92 46 M84 25 Q86 42 72 52 M66 34 Q66 50 52 58"
            strokeWidth="2.8"
          />
        </g>
        <g stroke="#246654" strokeLinecap="round" fill="none">
          <path d="M124 10 Q78 18 36 52" strokeWidth="3.4" />
          <path
            d="M104 14 Q92 2 76 6 M90 20 Q74 8 58 18 M74 28 Q58 18 44 30 M102 18 Q106 34 92 46 M84 25 Q86 42 72 52 M66 34 Q66 50 52 58"
            stroke="#368771"
            strokeWidth="2.5"
          />
        </g>
      </svg>

      {/* Lower-left arching palm frond */}
      <svg
        viewBox="0 0 110 92"
        className="absolute bottom-[8.5%] left-0 h-[13%] w-[28%]"
        style={{ filter: 'drop-shadow(0 4px 5px rgba(15, 38, 48, 0.28))' }}
      >
        <g stroke="#246654" strokeLinecap="round" fill="none">
          <path d="M-4 66 Q38 52 80 28" strokeWidth="3.2" />
          <path
            d="M16 58 Q28 38 44 34 M34 50 Q46 32 62 30 M20 60 Q38 68 52 58 M38 52 Q56 58 70 46"
            stroke="#368771"
            strokeWidth="2.4"
          />
        </g>
      </svg>
    </div>
  );
}
