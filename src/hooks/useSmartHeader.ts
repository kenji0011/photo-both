import { useEffect, useRef, useState } from 'react';

const TOP_REVEAL_THRESHOLD_PX = 56;
const HIDE_SCROLL_DISTANCE_PX = 14;
const SHOW_SCROLL_DISTANCE_PX = 10;

/**
 * Tracks scroll direction to smoothly slide floating navbars up when scrolling down
 * and slide them back down when scrolling up or near the top of the page.
 * Guards against mobile overscroll bounce and resets cleanly after a menu closes.
 */
export function useSmartHeader(lockedVisible = false): boolean {
  const [visible, setVisible] = useState(true);
  const lastYRef = useRef(0);
  const travelRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      lastYRef.current = Math.max(0, window.scrollY);
    }
    travelRef.current = 0;
    if (lockedVisible) {
      setVisible(true);
    }
  }, [lockedVisible]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastYRef.current = Math.max(0, window.scrollY);
    travelRef.current = 0;

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const currentY = Math.max(0, window.scrollY);
        const delta = currentY - lastYRef.current;
        lastYRef.current = currentY;

        if (lockedVisible || currentY < TOP_REVEAL_THRESHOLD_PX) {
          travelRef.current = 0;
          setVisible(true);
          return;
        }

        // Ignore bottom rubber-band bounce on mobile browsers
        const maxScrollY = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        if (maxScrollY > 0 && currentY >= maxScrollY - 12 && delta < 0) {
          travelRef.current = 0;
          return;
        }

        if (delta === 0) return;

        // Accumulate continuous travel in the same direction to filter micro-jitter
        if (Math.sign(delta) !== Math.sign(travelRef.current)) {
          travelRef.current = delta;
        } else {
          travelRef.current += delta;
        }

        if (travelRef.current >= HIDE_SCROLL_DISTANCE_PX) {
          setVisible(false);
          travelRef.current = 0;
        } else if (travelRef.current <= -SHOW_SCROLL_DISTANCE_PX) {
          setVisible(true);
          travelRef.current = 0;
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [lockedVisible]);

  return lockedVisible ? true : visible;
}
