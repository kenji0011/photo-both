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

      {motif === 'cafe' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#F7F3E7" />
          {/* Serrated thermal receipt top/bottom teeth */}
          <path d="M0 0 L3 2.2 L6 0 L9 2.2 L12 0 L15 2.2 L18 0 L21 2.2 L24 0 L27 2.2 L30 0 L33 2.2 L36 0 Z" fill="#253528" fillOpacity="0.18" />
          <path d="M0 48 L3 45.8 L6 48 L9 45.8 L12 48 L15 45.8 L18 48 L21 45.8 L24 48 L27 45.8 L30 48 L33 45.8 L36 48 Z" fill="#253528" fillOpacity="0.18" />
          <rect x="2.5" y="3" width="31" height="42" fill="none" stroke="#5C7F54" strokeWidth="0.6" strokeOpacity="0.55" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#DCE3D5" stroke="rgba(37,53,40,0.25)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#D2DCC9" stroke="rgba(37,53,40,0.25)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#DCE3D5" stroke="rgba(37,53,40,0.25)" strokeWidth="0.6" />
          {/* Overlapping matcha cup & espresso bean */}
          <rect x="24" y="32" width="7" height="8" rx="1.4" fill="#6F9A61" stroke="#253528" strokeWidth="0.7" />
          <rect x="23.2" y="31.5" width="8.6" height="1.8" rx="0.8" fill="#FAF9F6" stroke="#253528" strokeWidth="0.6" />
          <circle cx="9" cy="8.5" r="2.6" fill="#C96A22" fillOpacity="0.85" />
          <line x1="6" y1="42.5" x2="22" y2="42.5" stroke="#253528" strokeWidth="0.8" strokeDasharray="1.5 1.2" />
        </svg>
      )}

      {motif === 'valentine' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#FAF0F1" />
          {/* Par Avion crimson & navy air-mail stripe frame */}
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#B8293D" strokeWidth="1.4" strokeDasharray="4 4" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#2C446B" strokeWidth="1.4" strokeDasharray="4 4" strokeDashoffset="4" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#EBD5D8" stroke="rgba(122,30,46,0.26)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#E3C8CC" stroke="rgba(122,30,46,0.26)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#EBD5D8" stroke="rgba(122,30,46,0.26)" strokeWidth="0.6" />
          {/* Crimson wax seal + embossed mini heart */}
          <circle cx="28" cy="37.5" r="4.2" fill="#B8293D" stroke="#7A1E2E" strokeWidth="0.6" />
          <path d="M28 39.2 C26.2 38,26.2 36.2,27.3 36.2 C27.8 36.2,28 36.8,28 36.8 C28 36.8,28.2 36.2,28.7 36.2 C29.8 36.2,29.8 38,28 39.2 Z" fill="#FAF0F1" />
          <circle cx="8" cy="8.5" r="2.2" fill="#E89AA8" />
        </svg>
      )}

      {motif === 'y2k' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#E5EAF1" />
          {/* Chrome cobalt corner viewfinder brackets */}
          <path d="M2.5 8 V2.5 H8 M28 2.5 H33.5 V8 M2.5 40 V45.5 H8 M28 45.5 H33.5 V40" fill="none" stroke="#2A5BE0" strokeWidth="1.1" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#C9D4E6" stroke="rgba(24,40,76,0.26)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#BAC8DF" stroke="rgba(24,40,76,0.26)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#C9D4E6" stroke="rgba(24,40,76,0.26)" strokeWidth="0.6" />
          {/* Chrome 4-point starburst & metallic ring */}
          <path d="M8.5 5.5 L9.5 8.5 L12.5 9.5 L9.5 10.5 L8.5 13.5 L7.5 10.5 L4.5 9.5 L7.5 8.5 Z" fill="#2A5BE0" />
          <circle cx="28.5" cy="36.5" r="3.6" fill="none" stroke="#2A5BE0" strokeWidth="1.1" />
          <circle cx="28.5" cy="36.5" r="1.1" fill="#18284C" />
        </svg>
      )}

      {motif === 'press' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#ECE7DC" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#1A1917" strokeWidth="1.1" />
          <rect x="3.8" y="3.8" width="28.4" height="40.4" fill="none" stroke="#1A1917" strokeWidth="0.45" strokeOpacity="0.45" />
          <rect x="6" y="8" width="24" height="9" fill="#D5CFC2" stroke="#1A1917" strokeWidth="0.6" />
          <rect x="6" y="19" width="24" height="9" fill="#C9C2B3" stroke="#1A1917" strokeWidth="0.6" />
          <rect x="6" y="30" width="24" height="9" fill="#D5CFC2" stroke="#1A1917" strokeWidth="0.6" />
          {/* Vermilion EXTRA ink stamp & press crosshair */}
          <rect x="20" y="34" width="12" height="5.5" rx="0.8" transform="rotate(-10 26 36.75)" fill="none" stroke="#C8321E" strokeWidth="0.9" />
          <line x1="22" y1="36.75" x2="30" y2="36.75" transform="rotate(-10 26 36.75)" stroke="#C8321E" strokeWidth="0.9" />
          <circle cx="8" cy="42.2" r="1.4" fill="none" stroke="#C8321E" strokeWidth="0.7" />
        </svg>
      )}

      {motif === 'newyear' && (
        <svg viewBox="0 0 36 48" className="h-full w-full">
          <rect width="36" height="48" fill="#11131D" />
          <rect x="2" y="2" width="32" height="44" fill="none" stroke="#F2CF7E" strokeWidth="0.75" strokeOpacity="0.7" />
          <rect x="5.5" y="7" width="25" height="9.5" fill="#23273A" stroke="rgba(242,207,126,0.42)" strokeWidth="0.6" />
          <rect x="5.5" y="18.5" width="25" height="9.5" fill="#1C2032" stroke="rgba(242,207,126,0.42)" strokeWidth="0.6" />
          <rect x="5.5" y="30" width="25" height="9.5" fill="#23273A" stroke="rgba(242,207,126,0.42)" strokeWidth="0.6" />
          {/* Champagne firework burst & 2027 gold foil glint */}
          <path d="M8 4 L8 10 M5 7 L11 7 M6 5 L10 9 M10 5 L6 9" stroke="#F2CF7E" strokeWidth="0.8" strokeLinecap="round" />
          <path d="M28 5 L29 7.2 L31.2 8.2 L29 9.2 L28 11.4 L27 9.2 L24.8 8.2 L27 7.2 Z" fill="#F8F2E4" />
          <rect x="20.5" y="36" width="11.5" height="5.2" rx="1" transform="rotate(-7 26.25 38.6)" fill="#11131D" stroke="#F2CF7E" strokeWidth="0.8" />
          <line x1="22.8" y1="38.6" x2="29.7" y2="38.6" transform="rotate(-7 26.25 38.6)" stroke="#F2CF7E" strokeWidth="0.9" />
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
