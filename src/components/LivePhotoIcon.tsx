import { useId } from 'react';

interface LivePhotoIconProps {
  active?: boolean;
  className?: string;
}

const OUTER_DOT_COUNT = 20;
const OUTER_DOTS = Array.from({ length: OUTER_DOT_COUNT }, (_, i) => {
  const angle = (i * Math.PI * 2) / OUTER_DOT_COUNT - Math.PI / 2;
  return {
    cx: Number((12 + Math.cos(angle) * 9.6).toFixed(2)),
    cy: Number((12 + Math.sin(angle) * 9.6).toFixed(2)),
  };
});

/**
 * Iconic iPhone-style Live Photo concentric circle mark:
 * dotted outer ring + solid middle ring + bold hollow center ring,
 * with a clean diagonal cross-through slash when Live motion is off (Still mode).
 */
export function LivePhotoIcon({
  active = true,
  className = 'h-4 w-4',
}: LivePhotoIconProps) {
  const maskId = useId();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {!active && (
        <defs>
          <mask id={maskId}>
            <rect width="24" height="24" fill="white" />
            <line
              x1="3.2"
              y1="3.2"
              x2="20.8"
              y2="20.8"
              stroke="black"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </mask>
        </defs>
      )}

      <g mask={!active ? `url(#${maskId})` : undefined}>
        {OUTER_DOTS.map((pt, idx) => (
          <circle key={idx} cx={pt.cx} cy={pt.cy} r="0.88" fill="currentColor" />
        ))}
        <circle
          cx="12"
          cy="12"
          r="6.2"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="12"
          cy="12"
          r="2.8"
          stroke="currentColor"
          strokeWidth="2.1"
        />
      </g>

      {!active && (
        <line
          x1="3.5"
          y1="3.5"
          x2="20.5"
          y2="20.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
