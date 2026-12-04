import type { StickerId } from '../types/booth';

interface StickerSvgProps {
  stickerId: StickerId;
  className?: string;
}

/**
 * Crisp inline SVG mirror of every Canvas vector sticker in `src/lib/stickers.ts`,
 * used for the pill sticker bar, drag-and-drop floating ghost, and interactive handles.
 */
export function StickerSvg({ stickerId, className = 'h-7 w-7' }: StickerSvgProps) {
  switch (stickerId) {
    case 'sparkle-star':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M-6 -36 L4 -12 L28 -2 L4 8 L-6 32 L-16 8 L-40 -2 L-16 -12 Z"
            fill="#E8C05A"
          />
          <path
            d="M24 -38 L29 -27 L40 -22 L29 -17 L24 -6 L19 -17 L8 -22 L19 -27 Z"
            fill="#D9381E"
          />
          <path
            d="M22 13 L25.5 20.5 L33 24 L25.5 27.5 L22 35 L18.5 27.5 L11 24 L18.5 20.5 Z"
            fill="#FAF9F6"
            stroke="#181715"
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'heart-sketch':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M0 34 C-44 8,-46 -28,-20 -32 C-6 -34,0 -18,0 -14 C0 -18,6 -34,20 -32 C46 -28,44 8,0 34 Z"
            fill="#D9381E"
            stroke="#FAF9F6"
            strokeWidth="3"
          />
        </svg>
      );
    case 'ribbon-bow':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M-4 4 Q-18 22 -26 36 L-14 34 Q-8 20 0 8 Z"
            fill="#DA6D85"
            stroke="#7A2A3D"
            strokeWidth="2.4"
          />
          <path
            d="M4 4 Q18 22 26 36 L14 34 Q8 20 0 8 Z"
            fill="#DA6D85"
            stroke="#7A2A3D"
            strokeWidth="2.4"
          />
          <path
            d="M0 0 C-18 -32,-48 -20,-40 4 C-34 18,-14 12,0 4 Z"
            fill="#DA6D85"
            stroke="#7A2A3D"
            strokeWidth="2.4"
          />
          <path
            d="M0 0 C18 -32,48 -20,40 4 C34 18,14 12,0 4 Z"
            fill="#DA6D85"
            stroke="#7A2A3D"
            strokeWidth="2.4"
          />
          <circle
            cx="0"
            cy="2"
            r="8.5"
            fill="#E88DA1"
            stroke="#7A2A3D"
            strokeWidth="2.4"
          />
        </svg>
      );
    case 'daisy-bloom':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse
              key={i}
              cx="0"
              cy="-24"
              rx="10"
              ry="17"
              fill="#FAF9F6"
              stroke="rgba(24,23,21,0.22)"
              strokeWidth="1.6"
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle cx="0" cy="0" r="13" fill="#EAB73D" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M0 -4 C-18 -42,-52 -26,-34 4 C-24 12,-8 6,0 2 Z"
            fill="#6A8EB8"
            stroke="#1E3148"
            strokeWidth="2.2"
          />
          <path
            d="M0 -4 C18 -42,52 -26,34 4 C24 12,8 6,0 2 Z"
            fill="#6A8EB8"
            stroke="#1E3148"
            strokeWidth="2.2"
          />
          <path
            d="M0 4 C-28 6,-34 34,-12 32 C-4 30,-2 16,0 10 Z"
            fill="#9BB8D9"
            stroke="#1E3148"
            strokeWidth="2.2"
          />
          <path
            d="M0 4 C28 6,34 34,12 32 C4 30,2 16,0 10 Z"
            fill="#9BB8D9"
            stroke="#1E3148"
            strokeWidth="2.2"
          />
          <ellipse cx="0" cy="4" rx="3.2" ry="18" fill="#1E3148" />
        </svg>
      );
    case 'film-tag':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <rect
            x="-44"
            y="-22"
            width="88"
            height="44"
            rx="6"
            fill="#181715"
            stroke="#F4F1EA"
            strokeWidth="2.5"
          />
          {[-32, -16, 0, 16, 32].map((x) => (
            <g key={x} fill="#F4F1EA">
              <rect x={x - 3} y="-17" width="6" height="4" />
              <rect x={x - 3} y="13" width="6" height="4" />
            </g>
          ))}
          <text
            x="0"
            y="5"
            textAnchor="middle"
            fill="#F4F1EA"
            fontSize="16"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
          >
            35MM
          </text>
        </svg>
      );
    case 'kiss-mark':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M-36 2 Q-18 -22 0 -9 Q18 -22 36 2 Q14 -4 0 1 Q-14 -4 -36 2 Z"
            fill="#C42E3B"
          />
          <path
            d="M-32 6 Q0 2 32 6 Q16 28 0 26 Q-16 28 -32 6 Z"
            fill="#C42E3B"
          />
        </svg>
      );
    case 'matte-tape':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <polygon
            points="-46,-15 44,-17 47,15 -44,17"
            fill="rgba(225, 215, 192, 0.85)"
            stroke="rgba(24,23,21,0.22)"
            strokeWidth="1.6"
          />
        </svg>
      );
    case 'approved-ink':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <g transform="rotate(-8)">
            <rect
              x="-45"
              y="-20"
              width="90"
              height="40"
              rx="4"
              fill="none"
              stroke="#D9381E"
              strokeWidth="2.8"
            />
            <rect
              x="-41"
              y="-16"
              width="82"
              height="32"
              rx="2"
              fill="none"
              stroke="#D9381E"
              strokeWidth="1.1"
            />
            <text
              x="0"
              y="1"
              textAnchor="middle"
              fill="#D9381E"
              fontSize="12.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="700"
            >
              APPROVED
            </text>
            <text
              x="0"
              y="11"
              textAnchor="middle"
              fill="#D9381E"
              fontSize="7.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              KOMA STUDIO
            </text>
          </g>
        </svg>
      );
    case 'santa-hat':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M-36 18 C-24 -26,10 -40,36 -10 Q16 -8 12 18 Z"
            fill="#C92C23"
            stroke="#6E1410"
            strokeWidth="2.2"
          />
          <rect
            x="-42"
            y="12"
            width="64"
            height="18"
            rx="9"
            fill="#FAF8F2"
            stroke="rgba(24,23,21,0.22)"
            strokeWidth="1.8"
          />
          <circle
            cx="38"
            cy="-6"
            r="10"
            fill="#FAF8F2"
            stroke="rgba(24,23,21,0.22)"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'snowflake-gem':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <g stroke="#D9AD4E" strokeWidth="3.4" strokeLinecap="round">
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 60})`}>
                <line x1="0" y1="0" x2="0" y2="-36" />
                <line x1="0" y1="-20" x2="-10" y2="-29" />
                <line x1="0" y1="-20" x2="10" y2="-29" />
              </g>
            ))}
          </g>
          <circle cx="0" cy="0" r="6" fill="#FAF8F2" stroke="#D9AD4E" strokeWidth="1.5" />
        </svg>
      );
    case 'maple-leaf':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <path
            d="M0 -40 L8 -18 L28 -26 L18 -6 L38 4 L14 14 L18 28 L0 20 L-18 28 L-14 14 L-38 4 L-18 -6 L-28 -26 L-8 -18 Z"
            fill="#C64C23"
            stroke="#6E230E"
            strokeWidth="2"
          />
          <line x1="0" y1="18" x2="0" y2="40" stroke="#6E230E" strokeWidth="2.4" />
        </svg>
      );
    case 'sakura-bloom':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <path
              key={i}
              d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z"
              fill="#F7C7D4"
              stroke="#C96E87"
              strokeWidth="1.6"
              transform={`rotate(${i * 72})`}
            />
          ))}
          <circle cx="0" cy="0" r="7" fill="#E8A84A" />
        </svg>
      );
    case 'retro-shades':
      return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
          <rect
            x="-46"
            y="-16"
            width="40"
            height="30"
            rx="10"
            fill="#181715"
            stroke="#F4F1EA"
            strokeWidth="2.2"
          />
          <rect
            x="6"
            y="-16"
            width="40"
            height="30"
            rx="10"
            fill="#181715"
            stroke="#F4F1EA"
            strokeWidth="2.2"
          />
          <path
            d="M-6 -6 Q0 -11 6 -6"
            fill="none"
            stroke="#181715"
            strokeWidth="4"
          />
          <line x1="-36" y1="-6" x2="-26" y2="4" stroke="rgba(244,241,234,0.55)" strokeWidth="2.4" />
          <line x1="16" y1="-6" x2="26" y2="4" stroke="rgba(244,241,234,0.55)" strokeWidth="2.4" />
        </svg>
      );
  }
}
