import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface IndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
  ready: boolean;
  animate: boolean;
}

const INITIAL_RECT: IndicatorRect = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  ready: false,
  animate: false,
};

/**
 * Measures the active item inside a segmented pill bar or tab strip and returns
 * GPU-friendly pixel coordinates so a floating highlight can glide smoothly between items.
 *
 * Mark each selectable button with `data-pill-key={value}` inside the container ref.
 * Works cleanly even when buttons are nested inside wrappers like <HoverTip>.
 */
export function useSlidingIndicator(
  containerRef: React.RefObject<HTMLElement | null>,
  activeKey: string | number,
  recalcKey?: string | number,
): IndicatorRect {
  const [rect, setRect] = useState<IndicatorRect>(INITIAL_RECT);
  const prevKeyRef = useRef<string | number>(activeKey);
  const prevRecalcRef = useRef<string | number | undefined>(recalcKey);
  const hasMeasuredRef = useRef(false);

  const measure = useCallback(
    (shouldAnimate: boolean) => {
      const container = containerRef.current;
      if (!container) return;

      const keyStr = String(activeKey);
      const candidates = container.querySelectorAll<HTMLElement>('[data-pill-key]');
      let target: HTMLElement | null = null;
      for (const el of candidates) {
        if (el.getAttribute('data-pill-key') === keyStr) {
          target = el;
          break;
        }
      }

      if (!target) {
        setRect((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }

      const containerBox = container.getBoundingClientRect();
      const targetBox = target.getBoundingClientRect();
      if (targetBox.width === 0 && targetBox.height === 0) return;

      const nextLeft =
        targetBox.left - containerBox.left - container.clientLeft + container.scrollLeft;
      const nextTop =
        targetBox.top - containerBox.top - container.clientTop + container.scrollTop;

      const animate = shouldAnimate && hasMeasuredRef.current;
      hasMeasuredRef.current = true;

      setRect((prev) => {
        if (
          prev.ready &&
          Math.abs(prev.left - nextLeft) < 0.25 &&
          Math.abs(prev.top - nextTop) < 0.25 &&
          Math.abs(prev.width - targetBox.width) < 0.25 &&
          Math.abs(prev.height - targetBox.height) < 0.25
        ) {
          return prev;
        }
        return {
          left: nextLeft,
          top: nextTop,
          width: targetBox.width,
          height: targetBox.height,
          ready: true,
          animate,
        };
      });
    },
    [activeKey, containerRef],
  );

  useLayoutEffect(() => {
    const changed =
      prevKeyRef.current !== activeKey || prevRecalcRef.current !== recalcKey;
    prevKeyRef.current = activeKey;
    prevRecalcRef.current = recalcKey;
    measure(changed);

    const container = containerRef.current;
    if (!container) return;

    const onResize = () => measure(false);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measure(false));
      observer.observe(container);
    } else {
      window.addEventListener('resize', onResize);
    }

    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (active) measure(false);
      });
    }

    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [activeKey, containerRef, measure, recalcKey]);

  return rect;
}
