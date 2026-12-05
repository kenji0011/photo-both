import { ArrowRight, Camera, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { INFO_PAGES } from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';
import { HeritageShowcase } from './HeritageShowcase';
import { HoverTip } from './HoverTip';
import { PolaroidIcon } from './PolaroidIcon';
import { Reveal } from './Reveal';
import { RitualPolaroids } from './RitualPolaroids';
import { SampleStrip } from './SampleStrip';
import { SiteFooter } from './SiteFooter';

interface KioskEntranceProps {
  onEnter: () => void;
  onEnterDuo?: () => void;
  onOpenInfoPage: (page: InfoPageId) => void;
}

const HEADER_NAV_ITEMS: {
  id: InfoPageId;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'tips',
    label: 'Tips',
    subtitle: 'Lighting, poses & film pairings',
  },
  {
    id: 'how-to-guide',
    label: 'How to Guide',
    subtitle: 'Step-by-step from card to print',
  },
  {
    id: 'our-story',
    label: 'Our Story',
    subtitle: 'The analog craft behind KOMA',
  },
  {
    id: 'contact',
    label: 'Contact Us',
    subtitle: 'Frame ideas, feedback & collabs',
  },
];

/**
 * State 1: Editorial Kiosk Landing Page featuring the interactive sample strip,
 * the analog heritage behind KOMA Booth, and a calm readable guide to the 3-step ritual.
 */
export function KioskEntrance({
  onEnter,
  onEnterDuo,
  onOpenInfoPage,
}: KioskEntranceProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      {/* Sticky Editorial Masthead + Desktop Categories + Mobile Smooth Hamburger Dropdown */}
      <header className="sticky top-0 z-30 border-b border-[#D6D0C4] bg-[#F4F1EA]">
        <div className="mx-auto grid h-13 w-full max-w-5xl grid-cols-[1fr_auto] items-center gap-3 px-4 sm:h-14 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Brand Wordmark (scrolls smoothly to top) */}
          <div className="justify-self-start">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="whitespace-nowrap font-editorial text-2xl leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer"
            >
              KOMA <span className="italic">Booth</span>
            </button>
          </div>

          {/* Center (Desktop md+): Curated Editorial Categories */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center gap-6 md:inline-flex"
          >
            {HEADER_NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={INFO_PAGES[item.id].hash}
                onClick={(e) => {
                  e.preventDefault();
                  playToggleClick(false);
                  onOpenInfoPage(item.id);
                }}
                className="whitespace-nowrap text-xs font-medium text-[#57534C] transition-colors hover:text-[#181715] cursor-pointer lg:text-[13px]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right: Direct Booth Launch + Mobile Hamburger Trigger */}
          <div className="flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                playToggleClick(false);
                onEnter();
              }}
              className="tactile-btn inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-3.5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[36px] sm:px-4"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Open Booth</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playToggleClick(false);
                setMobileMenuOpen((open) => !open);
              }}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-landing-nav"
              className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-colors duration-200 cursor-pointer md:hidden ${
                mobileMenuOpen
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#181715]'
              }`}
            >
              <span
                aria-hidden="true"
                className="relative flex h-3.5 w-4 flex-col items-center justify-center"
              >
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-250 ease-out ${
                    mobileMenuOpen ? 'rotate-45' : '-translate-y-[4.5px]'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-opacity duration-200 ${
                    mobileMenuOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-250 ease-out ${
                    mobileMenuOpen ? '-rotate-45' : 'translate-y-[4.5px]'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Smooth Animated Dropdown Overlay (< md) */}
        <div
          id="mobile-landing-nav"
          className={`drawer-collapse absolute inset-x-0 top-full z-30 border-b bg-[#F4F1EA] md:hidden ${
            mobileMenuOpen
              ? 'is-open border-[#D6D0C4]'
              : 'pointer-events-none border-transparent'
          }`}
        >
          <div className="drawer-collapse-inner">
            <nav
              aria-label="Mobile navigation"
              className="mx-auto max-w-5xl divide-y divide-[#D6D0C4]/75 px-4 py-2"
            >
              {HEADER_NAV_ITEMS.map((item, idx) => (
                <a
                  key={item.id}
                  href={INFO_PAGES[item.id].hash}
                  onClick={(e) => {
                    e.preventDefault();
                    playToggleClick(false);
                    setMobileMenuOpen(false);
                    onOpenInfoPage(item.id);
                  }}
                  className="block py-3 transition-all duration-250 ease-out active:opacity-70"
                  style={{
                    opacity: mobileMenuOpen ? 1 : 0,
                    transform: mobileMenuOpen
                      ? 'translateY(0px)'
                      : 'translateY(-6px)',
                    transitionDelay: mobileMenuOpen ? `${idx * 35}ms` : '0ms',
                  }}
                >
                  <div className="text-sm font-medium text-[#181715]">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[#57534C]">
                    {item.subtitle}
                  </div>
                </a>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Subtle Tap-Outside Scrim When Mobile Menu Is Open */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-x-0 top-13 bottom-0 z-20 bg-[#161513]/25 transition-opacity duration-250 md:hidden ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Hero Section */}
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-10 px-5 py-10 sm:px-6 sm:py-16 lg:flex-row lg:gap-16 lg:px-8 lg:py-20">
        <div className="flex max-w-lg flex-col items-center text-center lg:items-start lg:text-left">
          <h1 className="animate-hero-rise font-editorial text-[62px] leading-[0.92] font-normal tracking-tight text-[#181715] sm:text-[78px] lg:text-[88px]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p
            className="animate-hero-rise mt-5 text-[15px] leading-relaxed text-[#57534C] sm:text-base"
            style={{ animationDelay: '90ms' }}
          >
            Your own photo booth, right on your screen. Choose a classic or
            seasonal frame, snap your best poses, and save your strip or moving
            clip privately on your device.
          </p>

          <div
            className="animate-hero-rise mt-7 flex w-full flex-row items-center justify-center gap-2.5 sm:mt-8 sm:w-auto sm:gap-3 lg:justify-start"
            style={{ animationDelay: '160ms' }}
          >
            <HoverTip text="Pick your photocard design and test it live with your camera">
              <button
                type="button"
                onClick={onEnter}
                className="group tactile-btn inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-5 py-3 text-[13px] font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[50px] sm:gap-2.5 sm:px-7 sm:text-sm"
              >
                <PolaroidIcon className="h-4 w-4 flex-shrink-0" />
                <span>Choose Your Photocard</span>
              </button>
            </HoverTip>

            <HoverTip text="Learn about KOMA Booth's analog inspiration and how it works">
              <a
                href="#story"
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-5 text-[13px] font-medium text-[#181715] transition-all duration-150 hover:border-[#181715] active:scale-[0.98] sm:min-h-[50px] sm:px-6 sm:text-sm"
              >
                Read Our Story
              </a>
            </HoverTip>
          </div>
        </div>

        <div
          className="animate-hero-rise flex flex-shrink-0 flex-col items-center"
          style={{ animationDelay: '130ms' }}
        >
          <SampleStrip />
        </div>
      </section>

      {/* Visual 35mm Filmstrip Story & Photo Booth History */}
      <section
        id="story"
        className="scroll-mt-14 border-t border-[#D6D0C4] bg-[#EAE5DA]/75 py-16 sm:py-22"
      >
        <Reveal>
          <HeritageShowcase />
        </Reveal>
      </section>

      {/* The 3-Step Studio Ritual (Interactive Polaroid Prints) */}
      <section
        id="ritual"
        className="scroll-mt-14 border-t border-[#D6D0C4] bg-[#F4F1EA] py-16 sm:py-24"
      >
        <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
                  Inside the Kiosk
                </p>
                <h2 className="mt-1.5 font-editorial text-4xl leading-tight text-[#181715] sm:text-5xl">
                  Three calm steps from <span className="italic">card to print.</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={onEnter}
                className="group tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:self-auto"
              >
                <span>Step Inside</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </button>
            </div>
          </Reveal>

          <RitualPolaroids />
        </div>
      </section>

      {/* Duo Booth — Cross-Device Turn-Based Photobooth Showcase */}
      <section
        id="duo-booth"
        className="scroll-mt-14 border-t border-[#D6D0C4] bg-[#EAE5DA]/75 py-16 sm:py-24"
      >
        <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
                  Duo Booth · Two Devices
                </p>
                <h2 className="mt-1.5 font-editorial text-4xl leading-tight text-[#181715] sm:text-5xl">
                  Shoot together, even <span className="italic">miles apart.</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playToggleClick(false);
                  if (onEnterDuo) {
                    onEnterDuo();
                  } else {
                    onEnter();
                  }
                }}
                className="group tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:self-auto"
              >
                <Users className="h-4 w-4" strokeWidth={1.75} />
                <span>Try Duo Booth</span>
              </button>
            </div>
          </Reveal>

          <Reveal delayMs={90}>
            <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Left: 3 Clear Duo Booth Highlights */}
              <div className="space-y-3.5 lg:col-span-7">
                {[
                  {
                    step: '01',
                    tag: 'PAIR',
                    title: 'Share a 6-character code or link',
                    body: 'Choose Duo Booth when stepping inside to generate an instant invite code. Your friend joins from any phone or laptop directly over encrypted peer-to-peer WebRTC.',
                  },
                  {
                    step: '02',
                    tag: 'TAKE TURNS',
                    title: 'Pick your card placement & pose on cue',
                    body: 'Arrange who appears in each frame—Alternate, Halves, Columns, Rows, Checker, or Polaroid Together. A live "Your Turn" slate pops up when it is your shot, so each person sets their own timer, Face AR filter, and shutter.',
                  },
                  {
                    step: '03',
                    tag: 'BOTH KEEP IT',
                    title: 'Reorder frames & save the full Live strip',
                    body: 'Every shot transfers in full resolution with its 1.5-second Live Photo burst. Drag or swap individual frames anytime, add stickers, and export PNG, Live GIF, or 9:16 Story on both devices.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center rounded-full border border-[#181715] bg-[#181715] px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.14em] text-[#F4F1EA]">
                        {item.step} · {item.tag}
                      </span>
                      <h3 className="font-editorial text-2xl leading-tight text-[#181715]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534C]">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>

              {/* Right: Tactile Duo Photostrip & Room Code Visual */}
              <div className="flex justify-center lg:col-span-5">
                <div className="relative w-full max-w-[270px]">
                  {/* Floating Room Code Ticket */}
                  <div className="mb-3 flex items-center justify-between rounded-full border border-[#181715] bg-[#161513] px-4 py-2 text-[#F4F1EA]">
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span>Room Connected</span>
                    </span>
                    <span className="font-mono text-xs font-semibold tracking-[0.16em] text-[#F4F1EA] tabular-nums">
                      7X4-K9M
                    </span>
                  </div>

                  {/* Alternating 4-Cut Duo Strip Mockup */}
                  <div className="strip-paper-lift relative rounded-[3px] border border-[#D6D0C4] bg-[#FAF9F6] p-3.5 pb-5">
                    <div
                      aria-hidden="true"
                      className="matte-tape pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { src: '/sample/pose-1.jpg', slot: '01', who: 'You', dot: 'bg-[#D9381E]' },
                        { src: '/sample/pose-2.jpg', slot: '02', who: 'Friend', dot: 'bg-emerald-400' },
                        { src: '/sample/pose-3.jpg', slot: '03', who: 'You', dot: 'bg-[#D9381E]' },
                        { src: '/sample/pose-4.jpg', slot: '04', who: 'Friend', dot: 'bg-emerald-400' },
                      ].map((frame) => (
                        <div
                          key={frame.slot}
                          className="relative aspect-[4/5] overflow-hidden rounded-[2px] border border-[#181715]/12 bg-[#EAE5DA]"
                        >
                          <img
                            src={frame.src}
                            alt={`Duo Booth frame ${frame.slot}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-[#161513]/80 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[#F4F1EA]">
                            <span className={`h-1.5 w-1.5 rounded-full ${frame.dot}`} />
                            <span>
                              {frame.slot} · {frame.who}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#181715]/12 pt-2.5">
                      <span className="font-editorial text-lg italic leading-none text-[#181715]">
                        Koma Duo
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#57534C]">
                        Alternate · 2×2
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Monolithic Darkroom Footer with 6-Page Editorial Directory */}
      <SiteFooter
        onOpenInfoPage={onOpenInfoPage}
        onEnterBooth={onEnter}
      />
    </div>
  );
}
