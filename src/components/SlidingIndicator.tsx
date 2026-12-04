import type { IndicatorRect } from '../hooks/useSlidingIndicator';

interface SlidingPillProps {
  rect: IndicatorRect;
  className?: string;
}

/**
 * Floating pill highlight rendered behind buttons inside a `relative` segmented pill track.
 * Glides smoothly using transform/width/height with a tactile analog detent curve.
 */
export function SlidingPill({
  rect,
  className = 'bg-[#181715]',
}: SlidingPillProps) {
  if (!rect.ready) return null;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 z-0 rounded-full will-change-transform ${
        rect.animate ? 'sliding-indicator-active' : ''
      } ${className}`}
      style={{
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
      }}
    />
  );
}

interface SlidingTabUnderlineProps {
  rect: IndicatorRect;
  className?: string;
}

/**
 * Crisp 2px sliding underline bar rendered along the bottom edge of a `relative` tab bar.
 */
export function SlidingTabUnderline({
  rect,
  className = 'bg-[#181715]',
}: SlidingTabUnderlineProps) {
  if (!rect.ready) return null;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0 left-0 z-10 h-[2px] will-change-transform ${
        rect.animate ? 'sliding-indicator-active' : ''
      } ${className}`}
      style={{
        width: `${rect.width}px`,
        transform: `translate3d(${rect.left}px, 0, 0)`,
      }}
    />
  );
}
