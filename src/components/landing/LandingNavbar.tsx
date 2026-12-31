import { Camera } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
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
  { id: 'whats-new', label: "What's New" },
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
  useBodyScrollLock(mobileMenuOpen);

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
    const wasOpen = mobileMenuOpen;
    setMobileMenuOpen(false);
    onScrollToSection?.(sectionId);
    const scrollTarget = () => {
      smoothScrollToElement(document.getElementById(sectionId));
    };
    if (wasOpen) {
      window.requestAnimationFrame(scrollTarget);
    } else {
      scrollTarget();
    }
  };

  const textColorClass = mobileMenuOpen
    ? 'text-[#181715]'
    : darkActive
      ? 'text-[#F4F1EA]'
      : 'text-[#181715]';

  const showFeatherBlur =
    (scrolled || darkActive) && !mobileMenuOpen && headerVisible;

  return (
    <>
      <header
        className={`smart-header fixed inset-x-0 top-0 z-40 bg-transparent ${
          headerVisible
            ? 'pointer-events-auto'
            : 'is-hidden pointer-events-none'
        } ${textColorClass}`}
      >
        {/* Seamless downward-feathered transparent blur layer (fades cleanly before collapse) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-0 h-[92px] backdrop-blur-md transition-opacity duration-300 ease-out ${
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

        {/* Smooth solid warm-paper top bar surface synced with the mobile menu slide */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 bg-[#F4F1EA] transition-opacity ease-out md:hidden ${
            mobileMenuOpen
              ? 'opacity-100 duration-200'
              : 'opacity-0 duration-280'
          }`}
        />

        <div className="relative z-30 mx-auto grid h-[60px] w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Editorial Wordmark */}
          <div className="justify-self-start">
            <button
              type="button"
              onClick={() => {
                const wasOpen = mobileMenuOpen;
                setMobileMenuOpen(false);
                if (wasOpen) {
                  window.requestAnimationFrame(() => smoothScrollToY(0));
                } else {
                  smoothScrollToY(0);
                }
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
              href={INFO_PAGE_NAV['whats-new'].hash}
              onClick={(e) => {
                e.preventDefault();
                onOpenInfoPage('whats-new');
              }}
              className={`py-1 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                darkActive
                  ? 'text-[#F4F1EA]/65 hover:text-[#F4F1EA]'
                  : 'text-[#57534C] hover:text-[#181715]'
              }`}
            >
              What&apos;s New
            </a>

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
              onClick={(e) => {
                if (mobileMenuOpen) {
                  e.currentTarget.blur();
                }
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
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileMenuOpen ? 'rotate-45' : '-translate-y-[3px]'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileMenuOpen ? '-rotate-45' : 'translate-y-[3px]'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Full-Width GPU-Only Mobile Slide Sheet tucked cleanly behind the 60px top bar (< md) */}
        <div
          className="pointer-events-none absolute inset-x-0 top-full z-10 overflow-hidden pb-12 md:hidden"
        >
          <div
            id="mobile-landing-nav"
            aria-hidden={!mobileMenuOpen}
            className={`mobile-nav-sheet border-t border-[#181715]/10 bg-[#F4F1EA] text-[#181715] shadow-[0_24px_48px_-18px_rgba(24,23,21,0.24)] ${
              mobileMenuOpen
                ? 'is-open pointer-events-auto'
                : 'pointer-events-none'
            }`}
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto max-w-6xl px-5 py-4"
            >
              <div className="divide-y divide-[#181715]/10">
                {SECTION_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={(e) => handleAnchorClick(e, item.id)}
                    className="flex items-center justify-between py-3.5 text-base font-medium text-[#181715] transition-opacity duration-150 active:opacity-65"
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
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onOpenInfoPage(item.id);
                    }}
                    className="py-2 text-sm font-medium text-[#57534C] transition-colors active:text-[#181715]"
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
        className={`fixed inset-0 z-30 touch-none overscroll-none bg-[#161513]/30 transition-opacity duration-280 ease-out md:hidden ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />
    </>
  );
}
