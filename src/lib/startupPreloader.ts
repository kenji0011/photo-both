/**
 * Startup asset preloader and deterministic progress calculator driving
 * KOMA Booth's physical photocard printer boot screen.
 */

export interface HeroPreloadFrame {
  code: string;
  src: string;
  alt: string;
}

export const HERO_PRELOAD_IMAGES: readonly HeroPreloadFrame[] = [
  { code: '01A', src: '/sample/pose-1.jpg', alt: 'Warm analog photobooth smile' },
  { code: '02A', src: '/sample/pose-2.jpg', alt: 'Playful peace sign pose' },
  { code: '03A', src: '/sample/pose-3.jpg', alt: 'Candid laughing frame' },
  { code: '04A', src: '/sample/pose-4.jpg', alt: 'Celebratory pose frame' },
] as const;

export interface StartupProgressInput {
  domReady: boolean;
  fontsReady: boolean;
  imagesLoaded: number;
  totalImages: number;
  /** True once all milestones (or hard timeout) have settled */
  allReady: boolean;
}

/**
 * Maps real startup readiness milestones deterministically into [0, 1].
 * - DOM ready: 18%
 * - Web fonts ready: +32% (50%)
 * - Above-the-fold hero frames decoded: +42% (92%)
 * - Final cutter clear / ready: +8% (100%)
 */
export function computeTargetStartupProgress(input: StartupProgressInput): number {
  let progress = input.domReady ? 0.18 : 0.08;
  if (input.fontsReady) {
    progress += 0.32;
  }

  const safeTotal = Math.max(0, Math.floor(input.totalImages));
  if (safeTotal === 0) {
    progress += 0.42;
  } else {
    const safeLoaded = Math.max(0, Math.min(safeTotal, input.imagesLoaded));
    progress += 0.42 * (safeLoaded / safeTotal);
  }

  if (input.allReady) {
    progress = 1;
  }

  return Math.max(0, Math.min(1, progress));
}

/**
 * Concise editorial darkroom status readout paired with the live percentage.
 */
export function getStartupStageLabel(progress: number): string {
  const p = Math.max(0, Math.min(1, progress));
  if (p < 0.22) return 'WARMING PRINTER';
  if (p < 0.5) return 'LOADING TYPEFACE';
  if (p < 0.78) return 'FEEDING 35MM STOCK';
  if (p < 0.98) return 'DEVELOPING PRINT';
  return 'PRINT READY';
}

/**
 * Waits for `document.fonts.ready` with a hard ceiling so blocked font CDNs
 * never stall the startup printer.
 */
export function waitForFontsWithTimeout(timeoutMs = 1800): Promise<void> {
  if (
    typeof document === 'undefined' ||
    !document.fonts ||
    typeof document.fonts.ready?.then !== 'function'
  ) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, timeoutMs);
    document.fonts.ready.then(done, done);
  });
}

/**
 * Preloads and decodes a single image URL with a hard safety timeout.
 * Always resolves (true if decoded cleanly, false if timed out or errored).
 */
export function preloadImageWithTimeout(
  src: string,
  timeoutMs = 2200,
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => finish(true),
          () => finish(true),
        );
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      finish(true);
    }
  });
}
