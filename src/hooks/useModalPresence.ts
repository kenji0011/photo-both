import { useEffect, useState } from 'react';

export type ModalPresencePhase = 'closed' | 'entering' | 'open' | 'closing';

/**
 * Coordinates asymmetric modal open (250ms) and quiet exit (150ms) animations
 * per transitions.dev 06-modal without keeping hidden modals in the DOM.
 */
export function useModalPresence(
  open: boolean,
  closeDurationMs = 160,
): { mounted: boolean; phase: ModalPresencePhase } {
  const [mounted, setMounted] = useState(open);
  const [phase, setPhase] = useState<ModalPresencePhase>(
    open ? 'entering' : 'closed',
  );

  useEffect(() => {
    if (open) {
      setMounted(true);
      setPhase('entering');
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPhase('open');
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (!mounted) {
      setPhase('closed');
      return;
    }

    setPhase('closing');
    const timer = window.setTimeout(() => {
      setMounted(false);
      setPhase('closed');
    }, closeDurationMs);
    return () => window.clearTimeout(timer);
  }, [closeDurationMs, mounted, open]);

  return { mounted, phase };
}
