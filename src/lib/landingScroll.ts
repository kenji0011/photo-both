export type LandingSectionId =
  | 'ritual'
  | 'light-table'
  | 'story'
  | 'duo-booth';

export interface VerticalBand {
  top: number;
  bottom: number;
}

export interface SectionBand extends VerticalBand {
  id: LandingSectionId;
}

export interface LandingNavbarState {
  /** True once user scrolls past the top flush threshold */
  scrolled: boolean;
  /** True when the navbar centerline overlaps a darkroom section */
  isDarkSurface: boolean;
  /** Currently active landing section for minimal scrollspy */
  activeSectionId: LandingSectionId | null;
  /** Clamped vertical scroll progress across the document (0..1) */
  pageProgress: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Pure computation for the adaptive full-width landing navbar:
 * - Flush & transparent near y = 0
 * - Switches cleanly to darkroom polarity when overlapping any dark band
 * - Tracks the active landing section without jitter
 * - Computes normalized page scroll progress for the 1px film-advance rail
 */
export function computeNavbarState(params: {
  scrollY: number;
  navHeight: number;
  viewportHeight: number;
  documentHeight: number;
  darkBands: VerticalBand[];
  sectionBands: SectionBand[];
}): LandingNavbarState {
  const {
    scrollY,
    navHeight,
    viewportHeight,
    documentHeight,
    darkBands,
    sectionBands,
  } = params;

  const safeScrollY = Math.max(0, scrollY);
  const scrolled = safeScrollY > 20;

  // Sample the vertical midpoint of the fixed navbar in viewport coordinates
  const navSampleY = Math.max(1, navHeight * 0.5);
  const isDarkSurface = darkBands.some(
    (band) => band.top <= navSampleY && band.bottom >= navSampleY,
  );

  // Active section threshold: 34% down the viewport (feels natural for eye-level reading)
  const spyThresholdY = Math.max(navHeight + 24, viewportHeight * 0.34);
  let activeSectionId: LandingSectionId | null = null;
  for (const band of sectionBands) {
    if (band.top <= spyThresholdY && band.bottom > navHeight + 12) {
      activeSectionId = band.id;
    }
  }

  const maxScroll = Math.max(0, documentHeight - viewportHeight);
  const pageProgress =
    maxScroll <= 0 ? 0 : clamp(safeScrollY / maxScroll, 0, 1);

  return {
    scrolled,
    isDarkSurface,
    activeSectionId,
    pageProgress,
  };
}

/**
 * Returns the index of the chapter whose vertical center is closest to the
 * sticky preview card's live vertical center, guaranteeing 1-to-1 alignment.
 */
export function computeClosestStepIndex(
  stageCenterY: number,
  chapterCenters: number[],
): number {
  if (chapterCenters.length === 0) return 0;
  let bestIdx = 0;
  let bestDist = Math.abs(chapterCenters[0] - stageCenterY);
  for (let i = 1; i < chapterCenters.length; i++) {
    const dist = Math.abs(chapterCenters[i] - stageCenterY);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Computes a smooth clamped parallax factor in [-1, 1] relative to the viewport
 * center for GPU-only translate3d hero depth motion.
 */
export function computeNormalizedParallax(
  elementTop: number,
  elementHeight: number,
  viewportHeight: number,
): number {
  const safeViewportH = Math.max(1, viewportHeight);
  const elementCenter = elementTop + elementHeight * 0.5;
  const viewportCenter = safeViewportH * 0.5;
  const span = Math.max(1, (safeViewportH + elementHeight) * 0.5);
  return clamp((viewportCenter - elementCenter) / span, -1, 1);
}
