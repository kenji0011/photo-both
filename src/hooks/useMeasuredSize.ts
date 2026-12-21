import { useEffect, useState } from 'react';

export interface BoxSize {
  width: number;
  height: number;
}

/**
 * Reliably measures a container's pixel dimensions via ResizeObserver with safe non-zero
 * fallbacks. Eliminates mobile Safari/Chrome `container-type: size` flex collapse bugs.
 */
export function useMeasuredSize(
  ref: React.RefObject<HTMLElement | null>,
  fallback: BoxSize = { width: 320, height: 320 },
): BoxSize {
  const [size, setSize] = useState<BoxSize>(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          Math.abs(prev.width - rect.width) > 1 ||
          Math.abs(prev.height - rect.height) > 1
            ? { width: Math.floor(rect.width), height: Math.floor(rect.height) }
            : prev,
        );
      }
    };

    measure();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    } else {
      window.addEventListener('resize', measure);
    }

    window.addEventListener('orientationchange', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [ref]);

  return size;
}

/**
 * Computes exact integer pixel dimensions fitting an item of (contentW / contentH)
 * inside a container of (containerW, containerH) with safe padding on all sides.
 */
export function computeFittedSize(
  containerW: number,
  containerH: number,
  contentW: number,
  contentH: number,
  padding = 16,
): BoxSize {
  const availW = Math.max(80, containerW - padding * 2);
  const availH = Math.max(80, containerH - padding * 2);
  const scale = Math.min(availW / contentW, availH / contentH);
  return {
    width: Math.max(60, Math.floor(contentW * scale)),
    height: Math.max(60, Math.floor(contentH * scale)),
  };
}
