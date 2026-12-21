import { useEffect, useState } from 'react';
import {
  computeNavbarState,
  type LandingNavbarState,
  type LandingSectionId,
  type SectionBand,
  type VerticalBand,
} from '../lib/landingScroll';

const TRACKED_SECTION_IDS: LandingSectionId[] = [
  'ritual',
  'light-table',
  'story',
  'duo-booth',
];

const INITIAL_STATE: LandingNavbarState = {
  scrolled: false,
  isDarkSurface: false,
  activeSectionId: null,
  pageProgress: 0,
};

/**
 * Observes scroll position, `[data-nav-theme="dark"]` bands, and tracked landing
 * sections inside a single rAF-coalesced listener so the minimal navbar adapts
 * seamlessly between Paper and Darkroom surfaces at 60fps.
 */
export function useLandingScrollState(navHeight = 60): LandingNavbarState {
  const [state, setState] = useState<LandingNavbarState>(INITIAL_STATE);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;
    let darkEls: HTMLElement[] = [];
    let trackedSections: { id: LandingSectionId; el: HTMLElement }[] = [];

    const collectElements = () => {
      darkEls = Array.from(
        document.querySelectorAll<HTMLElement>('[data-nav-theme="dark"]'),
      );
      trackedSections = [];
      for (const id of TRACKED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) trackedSections.push({ id, el });
      }
    };

    const measure = () => {
      rafId = null;

      const darkBands: VerticalBand[] = [];
      for (let i = 0; i < darkEls.length; i++) {
        const rect = darkEls[i].getBoundingClientRect();
        darkBands.push({ top: rect.top, bottom: rect.bottom });
      }

      const sectionBands: SectionBand[] = [];
      for (let i = 0; i < trackedSections.length; i++) {
        const { id, el } = trackedSections[i];
        const rect = el.getBoundingClientRect();
        sectionBands.push({ id, top: rect.top, bottom: rect.bottom });
      }

      const next = computeNavbarState({
        scrollY: window.scrollY,
        navHeight,
        viewportHeight: window.innerHeight || 800,
        documentHeight: document.documentElement.scrollHeight,
        darkBands,
        sectionBands,
      });

      setState((prev) => {
        if (
          prev.scrolled === next.scrolled &&
          prev.isDarkSurface === next.isDarkSurface &&
          prev.activeSectionId === next.activeSectionId
        ) {
          return prev;
        }
        return next;
      });
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(measure);
    };

    const refreshAndSchedule = () => {
      collectElements();
      schedule();
    };

    collectElements();
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', refreshAndSchedule, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(refreshAndSchedule);
      ro.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', refreshAndSchedule);
      ro?.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [navHeight]);

  return state;
}
