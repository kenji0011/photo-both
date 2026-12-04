import type { SeasonalMotif } from '../lib/finishes';

interface SeasonalDepthOverlayProps {
  motif: SeasonalMotif;
}

/**
 * Foreground SVG seasonal illustration layer rendered ABOVE the photo frames
 * with soft drop-shadow depth—so Christmas pine garlands & ornaments, Autumn maple leaves,
 * Spring sakura branches, and Summer palm fronds physically overlap the photo edges!
 */
export function SeasonalDepthOverlay({ motif }: SeasonalDepthOverlayProps) {
  if (motif === 'christmas') {
    return (
      <svg
        viewBox="0 0 240 560"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        style={{ filter: 'drop-shadow(0 3px 4px rgba(14,10,6,0.34))' }}
      >
        {/* Evergreen pine boughs draping over top corners of frame 1 */}
        <g strokeLinecap="round">
          <path d="M-4 14 Q44 8 88 26" stroke="#2F5D42" strokeWidth="5" fill="none" />
          <path d="M244 14 Q196 8 152 26" stroke="#2F5D42" strokeWidth="5" fill="none" />
          <path d="M10 14 L24 4 M22 15 L36 6 M36 17 L48 9 M52 20 L62 12 M16 17 L8 28 M34 19 L26 30 M50 22 L44 33" stroke="#3B7252" strokeWidth="2.4" />
          <path d="M230 14 L216 4 M218 15 L204 6 M204 17 L192 9 M188 20 L178 12 M224 17 L232 28 M206 19 L214 30 M190 22 L196 33" stroke="#3B7252" strokeWidth="2.4" />
        </g>

        {/* Gold garland thread dipping gently over top of photo 1 */}
        <path
          d="M12 22 Q120 44 228 22"
          fill="none"
          stroke="#E5C478"
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />

        {/* Dangling Christmas ornaments overlapping photo 1 top corners */}
        <g>
          <line x1="36" y1="22" x2="36" y2="42" stroke="#E5C478" strokeWidth="1.2" />
          <circle cx="36" cy="52" r="10" fill="#C92D24" stroke="#E5C478" strokeWidth="1" />
          <circle cx="32.5" cy="48.5" r="2.6" fill="rgba(255,240,230,0.65)" />

          <line x1="204" y1="22" x2="204" y2="48" stroke="#E5C478" strokeWidth="1.2" />
          <circle cx="204" cy="58" r="9.5" fill="#D9AD4E" stroke="#F4EDE0" strokeWidth="0.8" />
          <circle cx="201" cy="54.5" r="2.5" fill="rgba(255,252,240,0.75)" />
        </g>

        {/* Holly & berry clusters overlapping corners */}
        <g transform="translate(20, 22)">
          <ellipse cx="-7" cy="2" rx="9" ry="4.5" fill="#2A5E40" transform="rotate(-25)" />
          <ellipse cx="7" cy="2" rx="9" ry="4.5" fill="#2A5E40" transform="rotate(25)" />
          <circle cx="-3" cy="2" r="3.4" fill="#C92D24" />
          <circle cx="3" cy="2" r="3.4" fill="#C92D24" />
          <circle cx="0" cy="-2" r="3.4" fill="#D9381E" />
        </g>
        <g transform="translate(220, 22)">
          <ellipse cx="-7" cy="2" rx="9" ry="4.5" fill="#2A5E40" transform="rotate(-25)" />
          <ellipse cx="7" cy="2" rx="9" ry="4.5" fill="#2A5E40" transform="rotate(25)" />
          <circle cx="-3" cy="2" r="3.4" fill="#C92D24" />
          <circle cx="3" cy="2" r="3.4" fill="#C92D24" />
          <circle cx="0" cy="-2" r="3.4" fill="#D9381E" />
        </g>

        {/* Crisp overlapping snowflakes on lower frames */}
        <g transform="translate(26, 466)" stroke="#F4EDE0" strokeWidth="1.5" strokeLinecap="round" opacity="0.9">
          {[0, 60, 120].map((a) => (
            <line key={a} x1="0" y1="-11" x2="0" y2="11" transform={`rotate(${a})`} />
          ))}
        </g>
        <g transform="translate(214, 260)" stroke="#E5C478" strokeWidth="1.4" strokeLinecap="round" opacity="0.85">
          {[0, 60, 120].map((a) => (
            <line key={a} x1="0" y1="-9" x2="0" y2="9" transform={`rotate(${a})`} />
          ))}
        </g>
      </svg>
    );
  }

  if (motif === 'autumn') {
    const leafPath =
      'M0 -18 L3.5 -8 L12 -12 L8 -2.5 L17 2 L6.5 6.5 L8 13 L0 9 L-8 13 L-6.5 6.5 L-17 2 L-8 -2.5 L-12 -12 L-3.5 -8 Z';
    return (
      <svg
        viewBox="0 0 240 560"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        style={{ filter: 'drop-shadow(0 3px 4px rgba(40,18,8,0.28))' }}
      >
        <g transform="translate(24, 24) rotate(-25) scale(1.25)">
          <path d={leafPath} fill="#C44A21" stroke="#6E230E" strokeWidth="1" />
        </g>
        <g transform="translate(46, 15) rotate(22) scale(0.85)">
          <path d={leafPath} fill="#DE9C38" stroke="#7D4C12" strokeWidth="1" />
        </g>
        <g transform="translate(218, 28) rotate(32) scale(1.1)">
          <path d={leafPath} fill="#D46A2E" stroke="#6E230E" strokeWidth="1" />
        </g>
        <g transform="translate(216, 264) rotate(42) scale(1.15)">
          <path d={leafPath} fill="#B54220" stroke="#5E1E0B" strokeWidth="1" />
        </g>
        <g transform="translate(24, 466) rotate(-20) scale(1.2)">
          <path d={leafPath} fill="#C44A21" stroke="#6E230E" strokeWidth="1" />
        </g>
      </svg>
    );
  }

  if (motif === 'spring') {
    const Blossom = ({ x, y, s }: { x: number; y: number; s: number }) => (
      <g transform={`translate(${x}, ${y}) scale(${s})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            d="M0 0 C-6 -4,-6.5 -13,-1.8 -16 L0 -12.5 L1.8 -16 C6.5 -13,6 -4,0 0 Z"
            fill="#FCE1E9"
            stroke="#D47690"
            strokeWidth="0.9"
            transform={`rotate(${a})`}
          />
        ))}
        <circle cx="0" cy="0" r="2.6" fill="#E8A84A" />
      </g>
    );
    return (
      <svg
        viewBox="0 0 240 560"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        style={{ filter: 'drop-shadow(0 2px 3px rgba(60,24,36,0.22))' }}
      >
        <path
          d="M-4 32 Q36 20 84 36"
          fill="none"
          stroke="#6E4A50"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <Blossom x={24} y={24} s={1.15} />
        <Blossom x={52} y={28} s={0.85} />
        <Blossom x={78} y={35} s={0.68} />
        <Blossom x={216} y={260} s={1.05} />
        <Blossom x={26} y={468} s={1.05} />
      </svg>
    );
  }

  // summer coastal palm fronds + sun overlapping corners
  return (
    <svg
      viewBox="0 0 240 560"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      style={{ filter: 'drop-shadow(0 3px 4px rgba(15,38,48,0.24))' }}
    >
      {/* Top-right palm frond arching across frame 1 */}
      <g stroke="#2B6E5C" strokeLinecap="round" fill="none">
        <path d="M244 12 Q204 20 170 46" strokeWidth="2.8" />
        <path d="M226 16 Q216 4 202 8 M214 21 Q200 10 186 18 M200 28 Q186 18 174 28 M224 19 Q228 34 216 44 M208 25 Q210 40 198 48 M192 33 Q192 48 180 54" strokeWidth="2" stroke="#36806C" />
      </g>
      {/* Bottom-left palm frond arching across bottom photo */}
      <g stroke="#2B6E5C" strokeLinecap="round" fill="none">
        <path d="M-4 476 Q32 464 66 442" strokeWidth="2.8" />
        <path d="M14 470 Q24 452 38 448 M30 463 Q40 446 54 444 M18 472 Q34 478 46 468 M34 464 Q50 468 62 458" strokeWidth="2" stroke="#36806C" />
      </g>
      {/* Coastal terracotta sun emblem overlapping top-left corner */}
      <g transform="translate(26, 26)" stroke="#E07A38" strokeWidth="1.6">
        <circle cx="0" cy="0" r="6" fill="#E07A38" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="0" y1="-9" x2="0" y2="-13" transform={`rotate(${a})`} />
        ))}
      </g>
    </svg>
  );
}
