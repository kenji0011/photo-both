import type { ThemeMotif } from '../lib/finishes';

interface SeasonalDepthOverlayProps {
  motif: ThemeMotif;
}

/**
 * Multi-plane foreground SVG depth layer rendered ABOVE photo frames.
 * Uses aspect-preserved corner & edge clusters so ornaments, blossoms, leaves,
 * palm fronds, and Y2K doodles stay crisp and un-squashed across 4-CUT, 3-CUT,
 * 6-CUT (2×3), 2×2 GRID, and POLAROID formats while casting realistic soft shadows
 * directly onto the photos beneath.
 */
export function SeasonalDepthOverlay({ motif }: SeasonalDepthOverlayProps) {
  if (motif === 'cinema') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Outer burgundy scalloped die-cut frame with realistic inner paper shadow */}
        <svg
          viewBox="0 0 240 560"
          preserveAspectRatio="none"
          className="h-full w-full"
          style={{ filter: 'drop-shadow(0 1px 3px rgba(42, 6, 8, 0.24))' }}
        >
          {/* Burgundy outer bleed */}
          <path
            fill="#5E1216"
            fillRule="evenodd"
            d="M0 0 H240 V560 H0 Z M10 8 H230 V552 H10 Z"
          />
          {/* Semicircular side ticket perforations */}
          {Array.from({ length: 18 }).map((_, i) => {
            const cy = 24 + i * 30;
            return (
              <g key={i} fill="#5E1216">
                <circle cx="10" cy={cy} r="4.8" />
                <circle cx="230" cy={cy} r="4.8" />
              </g>
            );
          })}
          {/* Concave notched vintage double rule */}
          <path
            d="M23 14 H217 A7 7 0 0 0 224 21 V539 A7 7 0 0 0 217 546 H23 A7 7 0 0 0 16 539 V21 A7 7 0 0 0 23 14 Z"
            fill="none"
            stroke="#631418"
            strokeWidth="1.35"
          />
          <path
            d="M25 18 H215 A6 6 0 0 0 220 24 V536 A6 6 0 0 0 215 542 H25 A6 6 0 0 0 20 536 V24 A6 6 0 0 0 25 18 Z"
            fill="none"
            stroke="#631418"
            strokeOpacity="0.32"
            strokeWidth="0.7"
          />
          {/* Corner antique brass pin rivets */}
          <g fill="#C99846">
            <circle cx="22" cy="22" r="1.6" />
            <circle cx="218" cy="22" r="1.6" />
            <circle cx="22" cy="538" r="1.6" />
            <circle cx="218" cy="538" r="1.6" />
          </g>
        </svg>

        {/* Soft recessed paper-edge inner vignette */}
        <div
          className="absolute inset-[3%] rounded-[2px]"
          style={{
            boxShadow: 'inset 0 0 10px rgba(94, 18, 22, 0.16)',
          }}
        />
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

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Top authentic 35mm darkroom amber markings */}
        <div className="absolute inset-x-3 top-1 flex items-center justify-between font-mono text-[6px] font-semibold tracking-[0.14em] text-[#D8B46C]/90 sm:text-[7px]">
          <span>KOMA 400</span>
          <span>PHOTOBOOTH</span>
          <span>DX</span>
        </div>

        {/* Top-left Y2K chrome sparkle + hand-drawn star cluster */}
        <svg
          viewBox="0 0 80 80"
          className="absolute top-1 left-0.5 h-[22%] w-[34%]"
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
          className="absolute top-2 right-0.5 h-[20%] w-[32%]"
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
            <path d="M0 -8 L0 10 M0 -8 Q-4 -14 -7 -15 M0 -8 Q4 -14 7 -15" fill="none" strokeWidth="1.2" />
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
          className="absolute top-[42%] right-0 h-[16%] w-[26%]"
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
          className="absolute bottom-[13%] left-0.5 h-[20%] w-[32%]"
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
          className="absolute right-0.5 bottom-[13%] h-[15%] w-[26%]"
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
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Delicate gold foil inner frame double border */}
        <div className="absolute inset-[2.8%] border border-[#E5C478]/45" />
        <div className="absolute inset-[4.2%] border border-[#E5C478]/20" />

        {/* Top-left layered evergreen pine garland + glossy ruby ornament */}
        <svg
          viewBox="0 0 120 110"
          className="absolute top-0 left-0 h-[28%] w-[52%]"
          style={{ filter: 'drop-shadow(0 4px 6px rgba(8, 16, 10, 0.48))' }}
        >
          <defs>
            <radialGradient id="koma-ruby-orn" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#F06458" />
              <stop offset="48%" stopColor="#C82820" />
              <stop offset="100%" stopColor="#6D100C" />
            </radialGradient>
          </defs>
          {/* Shadow cedar pine layer */}
          <g stroke="#193B28" strokeLinecap="round" fill="none">
            <path d="M-6 12 Q46 8 98 28" strokeWidth="7" />
            <path d="M8 14 L22 2 M24 14 L38 4 M42 16 L56 7 M62 20 L74 12 M18 18 L10 34 M38 20 L30 35 M58 24 L50 38" strokeWidth="3.2" />
          </g>
          {/* Bright foreground spruce needle layer */}
          <g stroke="#36704F" strokeLinecap="round" fill="none">
            <path d="M-4 10 Q42 6 88 22" strokeWidth="3.6" />
            <path d="M12 11 L24 1 M28 12 L42 3 M46 15 L58 6 M64 19 L76 11 M16 14 L6 27 M36 16 L28 29 M54 20 L46 32" strokeWidth="2.1" />
          </g>
          {/* Hanging ruby bauble overlapping Frame 01 */}
          <line x1="42" y1="16" x2="42" y2="44" stroke="#E5C478" strokeWidth="1.5" />
          <rect x="37" y="42" width="10" height="5" rx="1" fill="#E5C478" />
          <circle cx="42" cy="59" r="14" fill="url(#koma-ruby-orn)" stroke="#E5C478" strokeWidth="1" />
          <ellipse cx="37" cy="54" rx="3.8" ry="2.6" transform="rotate(-25 37 54)" fill="rgba(255,244,235,0.68)" />
          {/* Holly cluster & glossy berries */}
          <g transform="translate(18, 22)">
            <ellipse cx="-8" cy="2" rx="11" ry="5" fill="#2A6141" stroke="#132F1E" strokeWidth="0.9" transform="rotate(-25)" />
            <ellipse cx="9" cy="2" rx="11" ry="5" fill="#2A6141" stroke="#132F1E" strokeWidth="0.9" transform="rotate(22)" />
            <circle cx="-3.5" cy="3" r="4" fill="#D42F25" />
            <circle cx="3.5" cy="3" r="4" fill="#C4241B" />
            <circle cx="0" cy="-2" r="4" fill="#E03B2F" />
            <circle cx="-1" cy="-3.2" r="1.2" fill="rgba(255,248,240,0.75)" />
          </g>
        </svg>

        {/* Top-right evergreen pine garland + champagne gold ornament */}
        <svg
          viewBox="0 0 120 110"
          className="absolute top-0 right-0 h-[28%] w-[52%]"
          style={{ filter: 'drop-shadow(0 4px 6px rgba(8, 16, 10, 0.48))' }}
        >
          <defs>
            <radialGradient id="koma-gold-orn" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FFF0C2" />
              <stop offset="50%" stopColor="#D9AD4E" />
              <stop offset="100%" stopColor="#8A6118" />
            </radialGradient>
          </defs>
          <g stroke="#193B28" strokeLinecap="round" fill="none">
            <path d="M126 12 Q74 8 22 28" strokeWidth="7" />
            <path d="M112 14 L98 2 M96 14 L82 4 M78 16 L64 7 M58 20 L46 12 M102 18 L110 34 M82 20 L90 35 M62 24 L70 38" strokeWidth="3.2" />
          </g>
          <g stroke="#36704F" strokeLinecap="round" fill="none">
            <path d="M124 10 Q78 6 32 22" strokeWidth="3.6" />
            <path d="M108 11 L96 1 M92 12 L78 3 M74 15 L62 6 M56 19 L44 11 M104 14 L114 27 M84 16 L92 29 M66 20 L74 32" strokeWidth="2.1" />
          </g>
          <line x1="78" y1="16" x2="78" y2="52" stroke="#E5C478" strokeWidth="1.5" />
          <rect x="73.5" y="50" width="9" height="5" rx="1" fill="#F4EDE0" />
          <circle cx="78" cy="66" r="12.5" fill="url(#koma-gold-orn)" stroke="#F4EDE0" strokeWidth="0.9" />
          <ellipse cx="73.5" cy="61.5" rx="3.4" ry="2.2" transform="rotate(-25 73.5 61.5)" fill="rgba(255,254,244,0.8)" />
        </svg>

        {/* Crisp ice-crystal snowflake + holly corner overlapping lower frames */}
        <svg
          viewBox="0 0 64 64"
          className="absolute right-1 top-[44%] h-[14%] w-[24%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(8,14,10,0.45))' }}
        >
          <g transform="translate(36, 32)" stroke="#E5C478" strokeWidth="1.7" strokeLinecap="round">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-15" x2="0" y2="15" />
                <path d="M-4 -9 L0 -12 L4 -9 M-4 9 L0 12 L4 9" fill="none" strokeWidth="1.3" />
              </g>
            ))}
          </g>
        </svg>

        <svg
          viewBox="0 0 72 72"
          className="absolute bottom-[12%] left-1 h-[16%] w-[28%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(8,14,10,0.48))' }}
        >
          <g transform="translate(28, 38)" stroke="#F4EDE0" strokeWidth="1.8" strokeLinecap="round" opacity="0.92">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-16" x2="0" y2="16" />
                <path d="M-4 -9 L0 -12.5 L4 -9 M-4 9 L0 12.5 L4 9" fill="none" strokeWidth="1.3" />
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

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {/* Warm double terracotta letterpress border */}
        <div className="absolute inset-[2.8%] border border-[#B24322]/32" />
        <div className="absolute inset-[4.2%] border border-[#D1842E]/22" />

        {/* Top-left pressed maple + golden ginkgo cluster casting paper shadows */}
        <svg
          viewBox="0 0 110 96"
          className="absolute top-0 left-0 h-[25%] w-[46%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.32))' }}
        >
          <g transform="translate(56, 22) rotate(28) scale(0.95)">
            <path d={ginkgoPath} fill="#E2A43C" stroke="#855212" strokeWidth="1.1" />
          </g>
          <g transform="translate(28, 30) rotate(-24) scale(1.25)">
            <path d={maplePath} fill="#C44820" stroke="#6B200B" strokeWidth="1.1" />
            <path d="M0 -14 L0 18 M0 -2 L10 -8 M0 -2 L-10 -8" stroke="#6B200B" strokeWidth="0.9" fill="none" />
          </g>
        </svg>

        {/* Top-right sienna maple overlapping photo corner */}
        <svg
          viewBox="0 0 84 84"
          className="absolute top-0 right-0 h-[20%] w-[36%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.3))' }}
        >
          <g transform="translate(56, 28) rotate(34) scale(1.12)">
            <path d={maplePath} fill="#D4682A" stroke="#6E240E" strokeWidth="1.1" />
            <path d="M0 -14 L0 18" stroke="#6E240E" strokeWidth="0.9" fill="none" />
          </g>
        </svg>

        {/* Mid-right layered maple overlapping frame gutter */}
        <svg
          viewBox="0 0 84 84"
          className="absolute top-[42%] right-0 h-[18%] w-[34%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.3))' }}
        >
          <g transform="translate(54, 42) rotate(44) scale(1.15)">
            <path d={maplePath} fill="#B33E1D" stroke="#5A1A09" strokeWidth="1.1" />
            <path d="M0 -14 L0 18" stroke="#5A1A09" strokeWidth="0.9" fill="none" />
          </g>
        </svg>

        {/* Lower-left layered crimson maple + ginkgo fan */}
        <svg
          viewBox="0 0 100 90"
          className="absolute bottom-[12%] left-0 h-[22%] w-[42%]"
          style={{ filter: 'drop-shadow(0 4px 5px rgba(48, 20, 8, 0.32))' }}
        >
          <g transform="translate(52, 60) rotate(36) scale(0.88)">
            <path d={ginkgoPath} fill="#DF9C36" stroke="#7D4A10" strokeWidth="1.1" />
          </g>
          <g transform="translate(28, 48) rotate(-20) scale(1.22)">
            <path d={maplePath} fill="#C44820" stroke="#6B200B" strokeWidth="1.1" />
            <path d="M0 -14 L0 18" stroke="#6B200B" strokeWidth="0.9" fill="none" />
          </g>
        </svg>
      </div>
    );
  }

  if (motif === 'spring') {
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
            fill="url(#koma-sakura-petal)"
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
        <div className="absolute inset-[2.8%] border border-[#D16C84]/28" />

        {/* Arching top-left cherry blossom branch with layered depth blossoms */}
        <svg
          viewBox="0 0 130 90"
          className="absolute top-0 left-0 h-[25%] w-[56%]"
          style={{ filter: 'drop-shadow(0 3px 5px rgba(68, 26, 40, 0.26))' }}
        >
          <defs>
            <radialGradient id="koma-sakura-petal" cx="50%" cy="85%" r="85%">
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
          className="absolute top-3 right-1 h-[14%] w-[24%]"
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
          className="absolute top-[42%] right-0.5 h-[16%] w-[26%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(68,26,40,0.24))' }}
        >
          <defs>
            <radialGradient id="koma-sakura-mid" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#F2A4BC" />
              <stop offset="100%" stopColor="#FFF7F9" />
            </radialGradient>
          </defs>
          <g transform="translate(36, 32) rotate(-14) scale(1.1)">
            {[0, 72, 144, 216, 288].map((a) => (
              <path
                key={a}
                d="M0 0 C-6.5 -4,-7 -14,-2 -17 L0 -13 L2 -17 C7 -14,6.5 -4,0 0 Z"
                fill="url(#koma-sakura-mid)"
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
          className="absolute bottom-[12%] left-0 h-[18%] w-[34%]"
          style={{ filter: 'drop-shadow(0 3px 4px rgba(68,26,40,0.25))' }}
        >
          <defs>
            <radialGradient id="koma-sakura-low" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#F2A4BC" />
              <stop offset="100%" stopColor="#FFF7F9" />
            </radialGradient>
          </defs>
          <path d="M-4 54 Q26 42 54 46" fill="none" stroke="#6C464D" strokeWidth="2.4" strokeLinecap="round" />
          <g transform="translate(26, 44) rotate(22) scale(1.12)">
            {[0, 72, 144, 216, 288].map((a) => (
              <path
                key={a}
                d="M0 0 C-6.5 -4,-7 -14,-2 -17 L0 -13 L2 -17 C7 -14,6.5 -4,0 0 Z"
                fill="url(#koma-sakura-low)"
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

  // Summer Coast — sunlit sea-glass postcard with dappled 2-layer palm fronds + terracotta sun
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute inset-[2.8%] border border-[#173447]/22" />

      {/* Top-left warm terracotta sunburst */}
      <svg
        viewBox="0 0 68 68"
        className="absolute top-1 left-1 h-[16%] w-[28%]"
        style={{ filter: 'drop-shadow(0 3px 4px rgba(20, 42, 54, 0.24))' }}
      >
        <g transform="translate(28, 28)" stroke="#E07A38" strokeWidth="2" strokeLinecap="round">
          <circle cx="0" cy="0" r="8" fill="#E07A38" />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
            <line key={a} x1="0" y1="-11.5" x2="0" y2="-16.5" transform={`rotate(${a})`} />
          ))}
        </g>
      </svg>

      {/* Top-right 2-layer dappled coastal palm frond arching dramatically over Frame 01 */}
      <svg
        viewBox="0 0 120 100"
        className="absolute top-0 right-0 h-[26%] w-[52%]"
        style={{ filter: 'drop-shadow(0 4px 6px rgba(15, 38, 48, 0.3))' }}
      >
        {/* Translucent sunlit leaf shadow layer offset slightly beneath */}
        <g
          transform="translate(-4, 7)"
          stroke="rgba(18, 52, 46, 0.26)"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M124 10 Q78 18 36 52" strokeWidth="3.6" />
          <path d="M104 14 Q92 2 76 6 M90 20 Q74 8 58 18 M74 28 Q58 18 44 30 M102 18 Q106 34 92 46 M84 25 Q86 42 72 52 M66 34 Q66 50 52 58" strokeWidth="2.8" />
        </g>
        {/* Crisp foreground emerald palm frond */}
        <g stroke="#246654" strokeLinecap="round" fill="none">
          <path d="M124 10 Q78 18 36 52" strokeWidth="3.4" />
          <path
            d="M104 14 Q92 2 76 6 M90 20 Q74 8 58 18 M74 28 Q58 18 44 30 M102 18 Q106 34 92 46 M84 25 Q86 42 72 52 M66 34 Q66 50 52 58"
            stroke="#368771"
            strokeWidth="2.5"
          />
        </g>
      </svg>

      {/* Lower-left arching palm frond overlapping bottom frame */}
      <svg
        viewBox="0 0 110 92"
        className="absolute bottom-[11%] left-0 h-[22%] w-[46%]"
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
