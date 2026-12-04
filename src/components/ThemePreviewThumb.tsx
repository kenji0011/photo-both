import type { ThemeMotif } from '../lib/finishes';

interface ThemePreviewThumbProps {
  motif: ThemeMotif;
  active?: boolean;
  compact?: boolean;
}

/**
 * Miniature physical photocard preview rendered inside Theme selector cards
 * so users immediately see each theme's layered cardstock & foreground depth artwork.
 */
export function ThemePreviewThumb({
  motif,
  active = false,
  compact = false,
}: ThemePreviewThumbProps) {
  const sizeClass = compact ? 'h-9 w-7' : 'h-12 w-9';

  return (
    <span
      aria-hidden="true"
      className={`relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-[#181715]/20 transition-transform duration-250 ease-[cubic-bezier(0.22,1.12,0.36,1)] ${sizeClass} ${
        active ? '-rotate-3 scale-[1.06]' : 'group-hover:-rotate-2'
      }`}
    >
      {motif === 'cinema' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#5E1216" />
          <rect x="3" y="2.5" width="30" height="43" rx="1.5" fill="#FAF4E8" />
          {[9, 17, 25, 33, 41].map((y) => (
            <g key={y} fill="#5E1216">
              <circle cx="3" cy={y} r="1.4" />
              <circle cx="33" cy={y} r="1.4" />
            </g>
          ))}
          <rect x="6" y="5" width="24" height="4.5" fill="none" stroke="#631418" strokeWidth="0.7" />
          <line x1="8" y1="7.2" x2="28" y2="7.2" stroke="#631418" strokeWidth="0.9" />
          <rect x="7" y="11.5" width="22" height="8" fill="#D5C8B8" stroke="#631418" strokeWidth="0.6" />
          <rect x="7" y="21" width="22" height="8" fill="#CABBA9" stroke="#631418" strokeWidth="0.6" />
          <rect x="7" y="30.5" width="22" height="8" fill="#D5C8B8" stroke="#631418" strokeWidth="0.6" />
          <circle cx="6.5" cy="42" r="0.8" fill="#C99846" />
          <circle cx="29.5" cy="42" r="0.8" fill="#C99846" />
          <line x1="12" y1="42" x2="24" y2="42" stroke="#631418" strokeWidth="1" />
        </svg>
      )}

      {motif === 'midnight' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#100F0F" />
          <line x1="11" y1="3.5" x2="25" y2="3.5" stroke="#D8B46C" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#2A2826" stroke="rgba(244,241,234,0.22)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#322F2C" stroke="rgba(244,241,234,0.22)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#2A2826" stroke="rgba(244,241,234,0.22)" strokeWidth="0.6" />
          {/* Overlapping silver-ink Y2K sparkle & heart */}
          <path d="M8 5 L9 8 L12 9 L9 10 L8 13 L7 10 L4 9 L7 8 Z" fill="#F4F1EA" />
          <circle cx="29" cy="8.5" r="2.2" fill="none" stroke="#F4F1EA" strokeWidth="0.9" />
          <path d="M29 37 C26 35,26 32.5,28 32.5 C28.8 32.5,29 33.4,29 33.4 C29 33.4,29.2 32.5,30 32.5 C32 32.5,32 35,29 37 Z" fill="none" stroke="#F4F1EA" strokeWidth="0.9" />
          <circle cx="8" cy="43" r="1" fill="#D8B46C" />
        </svg>
      )}

      {motif === 'christmas' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#1D3327" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#E5C478" strokeWidth="0.7" strokeOpacity="0.65" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#324B3D" stroke="rgba(229,196,120,0.45)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#2B4235" stroke="rgba(229,196,120,0.45)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#324B3D" stroke="rgba(229,196,120,0.45)" strokeWidth="0.6" />
          {/* Pine sprig & hanging ruby/gold ornaments */}
          <path d="M2 5 Q18 8 34 5" stroke="#36704F" strokeWidth="2.4" fill="none" />
          <line x1="11" y1="5" x2="11" y2="10" stroke="#E5C478" strokeWidth="0.7" />
          <circle cx="11" cy="12" r="2.6" fill="#C92D24" stroke="#E5C478" strokeWidth="0.5" />
          <line x1="25" y1="5" x2="25" y2="11" stroke="#E5C478" strokeWidth="0.7" />
          <circle cx="25" cy="13" r="2.3" fill="#D9AD4E" />
          <circle cx="8.5" cy="39" r="1.4" fill="#F4EDE0" opacity="0.85" />
        </svg>
      )}

      {motif === 'autumn' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#ECDAC2" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#B24322" strokeWidth="0.7" strokeOpacity="0.45" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#D5BFA2" stroke="rgba(140,56,28,0.3)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#CCB393" stroke="rgba(140,56,28,0.3)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#D5BFA2" stroke="rgba(140,56,28,0.3)" strokeWidth="0.6" />
          {/* Layered maple & ginkgo leaves overlapping photo corners */}
          <circle cx="13" cy="6" r="2.6" fill="#E2A43C" />
          <path d="M8 4 L9.5 7 L12.5 6.5 L10.5 9 L12 11.5 L8 10.5 L4 11.5 L5.5 9 L3.5 6.5 L6.5 7 Z" fill="#C44820" />
          <path d="M29 24 L30.2 26.5 L32.8 26.2 L31 28.2 L32 30.2 L29 29.4 L26 30.2 L27 28.2 L25.2 26.2 L27.8 26.5 Z" fill="#B33E1D" />
          <path d="M8 35 L9.4 37.6 L12 37.3 L10.3 39.2 L11.4 41.2 L8 40.3 L4.6 41.2 L5.7 39.2 L4 37.3 L6.6 37.6 Z" fill="#D4682A" />
        </svg>
      )}

      {motif === 'spring' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#F6E7EA" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#D16C84" strokeWidth="0.7" strokeOpacity="0.4" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#E6D0D5" stroke="rgba(173,96,116,0.28)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#DEC4CA" stroke="rgba(173,96,116,0.28)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#E6D0D5" stroke="rgba(173,96,116,0.28)" strokeWidth="0.6" />
          {/* Arching cherry blossom branch & sakura blooms */}
          <path d="M1 10 Q11 6 20 10" stroke="#6C464D" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <circle cx="8" cy="8.5" r="3.2" fill="#F7C2D3" stroke="#CF718B" strokeWidth="0.5" />
          <circle cx="8" cy="8.5" r="1" fill="#E8A446" />
          <circle cx="15" cy="9.5" r="2.3" fill="#FCE1EA" stroke="#CF718B" strokeWidth="0.5" />
          <circle cx="29" cy="26" r="2.7" fill="#F7C2D3" stroke="#CF718B" strokeWidth="0.5" />
          <circle cx="29" cy="26" r="0.8" fill="#E8A446" />
          <circle cx="8.5" cy="38.5" r="2.6" fill="#FCE1EA" stroke="#CF718B" strokeWidth="0.5" />
        </svg>
      )}

      {motif === 'summer' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#E2EFEA" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#173447" strokeWidth="0.7" strokeOpacity="0.28" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#C5DDD5" stroke="rgba(23,52,71,0.22)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#B9D5CC" stroke="rgba(23,52,71,0.22)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#C5DDD5" stroke="rgba(23,52,71,0.22)" strokeWidth="0.6" />
          {/* Terracotta sun + sweeping emerald palm fronds */}
          <circle cx="8.5" cy="8.5" r="2.8" fill="#E07A38" />
          <path d="M35 4 Q26 7 20 14 M31 6 L24 4 M27 9 L21 8 M29 9 L27 14" stroke="#2B6E5C" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <path d="M1 40 Q10 37 16 32 M6 38 L10 33 M10 37 L15 38" stroke="#2B6E5C" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
