import { STICKERS } from '../lib/stickers';
import type { StickerId } from '../types/booth';

interface StickerSvgProps {
  stickerId: StickerId;
  className?: string;
}

/**
 * Single-source inline SVG renderer for all 70 editorial vector stickers in `src/lib/stickers.ts`.
 * Shares identical vector artwork with Canvas PNG / GIF / Story exports.
 */
export function StickerSvg({
  stickerId,
  className = 'h-7 w-7',
}: StickerSvgProps) {
  const preset = STICKERS[stickerId];
  if (!preset) return null;

  return (
    <svg
      viewBox="-50 -50 100 100"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: preset.svgInner }}
    />
  );
}
