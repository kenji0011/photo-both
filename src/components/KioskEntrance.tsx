import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { LandingSectionId } from '../lib/landingScroll';
import type { FilterId, InfoPageId, PaperFinishId } from '../types/booth';
import { SiteFooter } from './SiteFooter';
import { DarkroomLightTable } from './landing/DarkroomLightTable';
import { DuoShowcaseSection } from './landing/DuoShowcaseSection';
import { HeroSection } from './landing/HeroSection';
import { LandingNavbar } from './landing/LandingNavbar';
import { StickyRitualSection } from './landing/StickyRitualSection';

const LazyHeritageShowcase = lazy(() =>
  import('./HeritageShowcase').then((m) => ({ default: m.HeritageShowcase })),
);

export interface BoothLaunchPreset {
  finish?: PaperFinishId;
  filter?: FilterId;
}

interface KioskEntranceProps {
  onEnter: (preset?: BoothLaunchPreset) => void;
  onEnterDuo?: () => void;
  onOpenInfoPage: (page: InfoPageId) => void;
}

/**
 * State 1: Redesigned Editorial Analog Kiosk landing page pairing an adaptive
 * Paper <-> Darkroom minimal navbar, scroll-parallax hero stage, sticky
 * scroll-choreographed 3-step ritual, darkroom Collector Frame & Film Light-Table,
 * 3D 35mm Heritage drum, interactive Duo Booth preview, and Leica rangefinder footer.
 */
export function KioskEntrance({
  onEnter,
  onEnterDuo,
  onOpenInfoPage,
}: KioskEntranceProps) {
  const [shouldLoadHeritage, setShouldLoadHeritage] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash === '#story',
  );
  const storySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (shouldLoadHeritage) return;
    const el = storySectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadHeritage(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoadHeritage(true);
          io.disconnect();
        }
      },
      { rootMargin: '220px 0px', threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoadHeritage]);

  const handleScrollToSection = useCallback((sectionId: LandingSectionId) => {
    if (sectionId === 'story') {
      setShouldLoadHeritage(true);
    }
  }, []);

  const handleEnterDefault = useCallback(() => {
    onEnter();
  }, [onEnter]);

  const handleEnterDuoSafe = useCallback(() => {
    if (onEnterDuo) {
      onEnterDuo();
    } else {
      onEnter();
    }
  }, [onEnter, onEnterDuo]);

  return (
    <div className="relative flex min-h-[100svh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      <LandingNavbar
        onEnterBooth={handleEnterDefault}
        onOpenInfoPage={onOpenInfoPage}
        onScrollToSection={handleScrollToSection}
      />

      <main className="flex-1">
        {/* 1. Architectural Contact-Sheet Hero (Archival Paper #F4F1EA) */}
        <HeroSection onEnter={onEnter} />

        {/* 2. Sticky Scroll-Choreographed 3-Step Ritual (Archival Paper #F4F1EA) */}
        <StickyRitualSection onEnter={onEnter} />

        {/* 3. Collector Frames & Analog Film Light-Table (Darkroom #161513) */}
        <DarkroomLightTable onEnter={onEnter} />

        {/* 4. Full-Screen 3D 35mm Archival Folio Story (Matte Stone #EAE5DA) */}
        <section
          id="story"
          ref={storySectionRef}
          className="landing-snap-stage min-h-[100svh] scroll-mt-0 border-t border-[#181715]/10 bg-[#EAE5DA]"
        >
          {shouldLoadHeritage ? (
            <Suspense
              fallback={<div className="min-h-[100svh]" />}
            >
              <LazyHeritageShowcase />
            </Suspense>
          ) : (
            <div className="min-h-[100svh]" />
          )}
        </section>

        {/* 5. Interactive Duo Booth Showcase (Archival Paper #F4F1EA) */}
        <DuoShowcaseSection onEnterDuo={handleEnterDuoSafe} />
      </main>

      {/* 6. Elevated Darkroom Leica Rangefinder Curtain Call (#161513) */}
      <SiteFooter
        onOpenInfoPage={onOpenInfoPage}
        onEnterBooth={handleEnterDefault}
        onEnterDuo={handleEnterDuoSafe}
      />
    </div>
  );
}
