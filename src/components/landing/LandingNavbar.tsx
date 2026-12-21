import { Camera } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLandingScrollState } from '../../hooks/useLandingScrollState';
import { useSmartHeader } from '../../hooks/useSmartHeader';
import { INFO_PAGE_NAV } from '../../lib/infoPageRoutes';
import type {
  LandingNavbarState,
  LandingSectionId,
} from '../../lib/landingScroll';
import {
  smoothScrollToElement,
  smoothScrollToY,
} from '../../lib/smoothScroll';
import type { InfoPageId } from '../../types/booth';

interface LandingNavbarProps {
  navState?: LandingNavbarState;
  onEnterBooth: () => void;
  onOpenInfoPage: (page: InfoPageId) => void;
  onScrollToSection?: (sectionId: LandingSectionId) => void;
}

const SECTION_LINKS: { id: LandingSectionId; label: string }[] = [
  { id: 'ritual', label: 'How it works' },
  { id: 'light-table', label: 'Light table' },
  { id: 'story', label: 'Heritage' },
  { id: 'duo-booth', label: 'Duo' },
];

const MOBILE_INFO_LINKS: { id: InfoPageId; label: string }[] = [
  { id: 'tips', label: 'Tips' },
  { id: 'how-to-guide', label: 'How to Guide' },
  { id: 'our-story', label: 'Our Story' },
  { id: 'contact', label: 'Contact Us' },
];

/**
 * Minimal full-width adaptive studio navbar inspired by Atmos, Tactile UI, and Flim:
 * - Flush & borderless at the top of the page
 * - Gains a crisp 1px alpha hairline + frosted warm paper surface once scrolled
 * - Smoothly flips ink and surface polarity across darkroom charcoal bands
 * - Highlights active sections with a razor-thin underline (zero dot motifs)
 */
export function LandingNavbar({
  navState: externalNavState,
  onEnterBooth,
  onOpenInfoPage,
  onScrollToSection,
}: LandingNavbarProps) {
  const internalNavState = useLandingScrollState(60);
  const navState = externalNavState ?? internalNavState;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerVisible = useSmartHeader(mobileMenuOpen);

  const { scrolled, isDarkSurface, activeSectionId } = navState;
  const darkActive = isDarkSurface && !mobileMenuOpen;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: LandingSectionId,
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onScrollToSection?.(sectionId);
    smoothScrollToElement(document.getElementById(sectionId));
  };

  const textColorClass = mobileMenuOpen
    ? 'text-[#181715]'
    : darkActive
      ? 'text-[#F4F1EA]'
      : 'text-[#181715]';

  const showFeatherBlur = (scrolled || darkActive) && !mobileMenuOpen;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform focus-within:translate-y-0 ${
          headerVisible
            ? 'translate-y-0 pointer-events-auto'
            : '-translate-y-full pointer-events-none'
        } ${mobileMenuOpen ? 'bg-[#F4F1EA]/95 backdrop-blur-md' : 'bg-transparent'} ${textColorClass}`}
      >
        {/* Seamless downward-feathered transparent blur layer (zero hard bottom edge) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[92px] backdrop-blur-md transition-opacity duration-350 ease-out ${
            showFeatherBlur ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            maskImage:
              'linear-gradient(to bottom, black 0%, black 44%, rgba(0,0,0,0.45) 72%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 0%, black 44%, rgba(0,0,0,0.45) 72%, transparent 100%)',
            background: darkActive
              ? 'linear-gradient(to bottom, rgba(22,21,19,0.58) 0%, rgba(22,21,19,0.26) 55%, rgba(22,21,19,0) 100%)'
              : 'linear-gradient(to bottom, rgba(244,241,234,0.62) 0%, rgba(244,241,234,0.28) 55%, rgba(244,241,234,0) 100%)',
          }}
        />

        <div className="relative mx-auto grid h-[60px] w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Editorial Wordmark */}
          <div className="justify-self-start">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                smoothScrollToY(0);
              }}
              className="whitespace-nowrap font-editorial text-[22px] leading-none transition-opacity duration-150 hover:opacity-70 cursor-pointer sm:text-2xl"
            >
              KOMA <span className="italic">Booth</span>
            </button>
          </div>

          {/* Center (Desktop md+): Minimal Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center gap-7 md:inline-flex"
          >
            {SECTION_LINKS.map((item) => {
              const active = activeSectionId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleAnchorClick(e, item.id)}
                  aria-current={active ? 'location' : undefined}
                  className={`relative py-1 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active
                      ? darkActive
                        ? 'text-[#F4F1EA]'
                        : 'text-[#181715]'
                      : darkActive
                        ? 'text-[#F4F1EA]/65 hover:text-[#F4F1EA]'
                        : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-px origin-left transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      darkActive ? 'bg-[#F4F1EA]' : 'bg-[#181715]'
                    } ${active ? 'scale-x-100' : 'scale-x-0'}`}
                  />
                </a>
              );
            })}

            <a
              href={INFO_PAGE_NAV['how-to-guide'].hash}
              onClick={(e) => {
                e.preventDefault();
                onOpenInfoPage('how-to-guide');
              }}
              className={`py-1 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                darkActive
                  ? 'text-[#F4F1EA]/65 hover:text-[#F4F1EA]'
                  : 'text-[#57534C] hover:text-[#181715]'
              }`}
            >
              Guide
            </a>
          </nav>

          {/* Right: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterBooth();
              }}
              className={`tactile-btn inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-medium cursor-pointer transition-colors duration-200 sm:min-h-[38px] sm:px-4.5 ${
                darkActive
                  ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715] hover:bg-[#EAE5DA]'
                  : 'border-[#181715] bg-[#181715] text-[#F4F1EA] hover:bg-[#262421]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Open booth</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((open) => !open);
              }}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-landing-nav"
              className={`relative inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-colors duration-200 after:absolute after:-inset-1.5 after:content-[''] active:scale-[0.97] cursor-pointer md:hidden ${
                mobileMenuOpen
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : darkActive
                    ? 'border-[#F4F1EA]/22 bg-transparent text-[#F4F1EA]'
                    : 'border-[#181715]/16 bg-transparent text-[#181715]'
              }`}
            >
              <span
                aria-hidden="true"
                className="relative flex h-3 w-4 flex-col items-center justify-center"
              >
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-200 ease-out ${
                    mobileMenuOpen ? 'rotate-45' : '-translate-y-[3px]'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-200 ease-out ${
                    mobileMenuOpen ? '-rotate-45' : 'translate-y-[3px]'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Full-Width Mobile Slide-Down Sheet (< md) */}
        <div
          id="mobile-landing-nav"
          className={`drawer-collapse border-t bg-[#F4F1EA]/98 text-[#181715] backdrop-blur-md md:hidden ${
            mobileMenuOpen
              ? 'is-open border-[#181715]/10 shadow-[0_20px_40px_-16px_rgba(24,23,21,0.22)]'
              : 'pointer-events-none border-transparent shadow-none'
          }`}
        >
          <div className="drawer-collapse-inner">
            <nav
              aria-label="Mobile navigation"
              className="mx-auto max-w-6xl px-5 py-4"
            >
              <div className="divide-y divide-[#181715]/10">
                {SECTION_LINKS.map((item, idx) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleAnchorClick(e, item.id)}
                    className="flex items-center justify-between py-3.5 text-base font-medium text-[#181715] transition-[opacity,transform] duration-200 ease-out active:opacity-70"
                    style={{
                      opacity: mobileMenuOpen ? 1 : 0,
                      transform: mobileMenuOpen
                        ? 'translate3d(0, 0, 0)'
                        : 'translate3d(0, -6px, 0)',
                      transitionDelay: mobileMenuOpen ? `${idx * 30}ms` : '0ms',
                    }}
                  >
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#181715]/12 pt-4">
                {MOBILE_INFO_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={INFO_PAGE_NAV[item.id].hash}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onOpenInfoPage(item.id);
                    }}
                    className="py-1.5 text-sm font-medium text-[#57534C] transition-colors active:text-[#181715]"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Tap-Outside Scrim when mobile drawer is open */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 z-30 bg-[#161513]/30 transition-opacity duration-200 md:hidden ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />
    </>
  );
}
