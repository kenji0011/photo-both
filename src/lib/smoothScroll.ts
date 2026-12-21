/**
 * Interruptible 60fps programmatic smooth-scroll utility for landing navigation.
 *
 * Temporarily suspends CSS `scroll-snap-type` and `scroll-behavior` on `<html>`
 * only for the duration of a button/link jump (and marks `data-programmatic-scroll`
 * so heavy intermediate pinned sections don't thrash layout/blur transitions while
 * flying past). Immediately yields control back to the user on any wheel, touch,
 * or keyboard input—never restricting manual scrolling.
 */

export const PROGRAMMATIC_SCROLL_END_EVENT = 'koma:programmatic-scroll-end';

const INTERRUPT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

let cancelActiveScroll: (() => void) | null = null;

/**
 * Computes a natural scroll duration scaled by distance: quick for short hops,
 * crisp (~700-820ms) for long jumps across multi-viewport pinned stages.
 */
export function computeSmoothScrollDuration(distancePx: number): number {
  const abs = Math.abs(distancePx);
  if (abs < 4) return 0;
  return Math.round(Math.min(820, Math.max(420, 340 + Math.sqrt(abs) * 8.2)));
}

/**
 * Smooth quartic ease-in-out curve with gentle takeoff and soft deceleration.
 */
export function easeInOutQuart(t: number): number {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  return clamped < 0.5
    ? 8 * clamped * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 4) / 2;
}

/**
 * Smoothly glides the viewport to `targetY` without fighting CSS scroll-snap.
 * Returns a cancel function.
 */
export function smoothScrollToY(
  rawTargetY: number,
  options?: { onComplete?: () => void },
): () => void {
  if (typeof window === 'undefined') return () => {};

  // Cancel any prior in-flight programmatic jump cleanly
  if (cancelActiveScroll) {
    cancelActiveScroll();
    cancelActiveScroll = null;
  }

  const html = document.documentElement;
  const maxScroll = Math.max(0, html.scrollHeight - (window.innerHeight || 0));
  const targetY = Math.max(0, Math.min(maxScroll, Math.round(rawTargetY)));
  const startY = window.scrollY;
  const deltaY = targetY - startY;

  const reducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  if (reducedMotion || Math.abs(deltaY) < 2) {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    options?.onComplete?.();
    return () => {};
  }

  const durationMs = computeSmoothScrollDuration(deltaY);
  const prevSnap = html.style.scrollSnapType;
  const prevBehavior = html.style.scrollBehavior;

  html.style.scrollSnapType = 'none';
  html.style.scrollBehavior = 'auto';
  html.dataset.programmaticScroll = 'true';

  let rafId: number | null = null;
  let cleanedUp = false;
  const startTime = performance.now();

  const cleanup = (completed: boolean) => {
    if (cleanedUp) return;
    cleanedUp = true;

    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    html.style.scrollSnapType = prevSnap;
    html.style.scrollBehavior = prevBehavior;
    delete html.dataset.programmaticScroll;

    window.removeEventListener('wheel', onUserInterrupt);
    window.removeEventListener('touchstart', onUserInterrupt);
    window.removeEventListener('keydown', onKeyInterrupt);

    if (cancelActiveScroll === cancel) {
      cancelActiveScroll = null;
    }

    window.dispatchEvent(new CustomEvent(PROGRAMMATIC_SCROLL_END_EVENT));
    if (completed) {
      options?.onComplete?.();
    }
  };

  const onUserInterrupt = () => cleanup(false);
  const onKeyInterrupt = (e: KeyboardEvent) => {
    if (INTERRUPT_KEYS.has(e.key)) {
      cleanup(false);
    }
  };

  const cancel = () => cleanup(false);
  cancelActiveScroll = cancel;

  window.addEventListener('wheel', onUserInterrupt, { passive: true });
  window.addEventListener('touchstart', onUserInterrupt, { passive: true });
  window.addEventListener('keydown', onKeyInterrupt, { passive: true });

  const step = (now: number) => {
    if (cleanedUp) return;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = easeInOutQuart(progress);
    window.scrollTo(0, startY + deltaY * eased);

    if (progress >= 1) {
      window.scrollTo(0, targetY);
      cleanup(true);
      return;
    }
    rafId = window.requestAnimationFrame(step);
  };

  rafId = window.requestAnimationFrame(step);
  return cancel;
}

/**
 * Smoothly glides to an element respecting its computed `scroll-margin-top`.
 */
export function smoothScrollToElement(
  el: HTMLElement | null,
  options?: { onComplete?: () => void },
): () => void {
  if (!el || typeof window === 'undefined') return () => {};
  const rect = el.getBoundingClientRect();
  const scrollMarginTop =
    Number.parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0;
  const targetY = rect.top + window.scrollY - scrollMarginTop;
  return smoothScrollToY(targetY, options);
}
