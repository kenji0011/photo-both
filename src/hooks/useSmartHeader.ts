import { useEffect, useRef, useState } from 'react';

/**
 * Tracks scroll direction to auto-hide floating navbars when scrolling down
 * and smoothly reveal them again when scrolling up or near the top of the page.
 */
export function useSmartHeader(lockedVisible = false): boolean {
  const [visible, setVisible] = useState(true);
  const lastYRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (lockedVisible) {
      setVisible(true);
    }
  }, [lockedVisible]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastYRef.current = window.scrollY;

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const currentY = Math.max(0, window.scrollY);
        const delta = currentY - lastYRef.current;

        if (lockedVisible || currentY < 48) {
          setVisible(true);
          lastYRef.current = currentY;
          return;
        }

        if (delta > 8) {
          setVisible(false);
          lastYRef.current = currentY;
        } else if (delta < -6) {
          setVisible(true);
          lastYRef.current = currentY;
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
