import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Mail,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { useSmartHeader } from '../hooks/useSmartHeader';
import { FILM_FILTERS } from '../lib/filters';
import { PAPER_FINISHES } from '../lib/finishes';
import {
  CONTACT_REASONS,
  FILM_PAIRING_RECIPES,
  HOW_TO_STEPS,
  INFO_PAGES,
  INFO_PAGE_ORDER,
  LEGAL_EFFECTIVE_DATE,
  OUR_STORY_CHAPTERS,
  PRIVACY_SECTIONS,
  STUDIO_CONTACT_EMAIL,
  STUDIO_TIPS,
  TERMS_SECTIONS,
  TROUBLESHOOTING_ITEMS,
} from '../lib/infoPages';
import { smoothScrollToElement } from '../lib/smoothScroll';
import type { InfoPageId } from '../types/booth';
import { ChangelogView } from './ChangelogView';
import { GuideStepVisual, StoryChapterVisual } from './InfoSectionVisuals';
import type { BoothLaunchPreset } from './KioskEntrance';
import { PolaroidIcon } from './PolaroidIcon';
import { SiteFooter } from './SiteFooter';
import { SlidingPill } from './SlidingIndicator';
import { StudioTipVisual } from './StudioTipVisual';

interface InfoPageViewProps {
  pageId: InfoPageId;
  onSelectPage: (page: InfoPageId) => void;
  onGoHome: () => void;
  onEnterBooth: (preset?: BoothLaunchPreset) => void;
  onReplayHints?: () => void;
}

const RECIPE_SAMPLES = [
  '/sample/pose-1.jpg',
  '/sample/pose-2.jpg',
  '/sample/pose-3.jpg',
  '/sample/pose-4.jpg',
];

/**
 * Modern editorial reader for KOMA Booth's six studio pages:
 * Tips, Guide, Our Story, Contact, Privacy, and Terms — crafted with KOMA's
 * archival paper & darkroom surfaces, live film previews, sticky navigation,
 * interactive accordions, and zero mundane UI click sounds.
 */
export function InfoPageView({
  pageId,
  onSelectPage,
  onGoHome,
  onEnterBooth,
  onReplayHints,
}: InfoPageViewProps) {
  const meta = INFO_PAGES[pageId];
  const tabsTrackRef = useRef<HTMLDivElement | null>(null);
  const tabPillRect = useSlidingIndicator(tabsTrackRef, pageId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerVisible = useSmartHeader(mobileMenuOpen);
  useBodyScrollLock(mobileMenuOpen);
  const [scrolled, setScrolled] = useState(false);

  // Interactive FAQ accordion on Guide page
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Contact Us state (direct FormSubmit AJAX + mailto fallback)
  const [contactTopic, setContactTopic] = useState<string>(
    CONTACT_REASONS[0].id,
  );
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [messageText, setMessageText] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitStatus, setSubmitStatus] = useState<
    'idle' | 'sending' | 'sent' | 'error'
  >('idle');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [hintsResetNotice, setHintsResetNotice] = useState(false);
  const contactEmailInputRef = useRef<HTMLInputElement | null>(null);
  const contactMessageInputRef = useRef<HTMLTextAreaElement | null>(null);

  const triggerInputShake = (el: HTMLElement | null) => {
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
    window.setTimeout(() => el.classList.remove('is-shaking'), 300);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Reset scroll cleanly when switching pages
  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenFaqIdx(0);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pageId]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  const currentIdx = INFO_PAGE_ORDER.indexOf(pageId);
  const prevPage =
    currentIdx > 0 ? INFO_PAGES[INFO_PAGE_ORDER[currentIdx - 1]] : null;
  const nextPage =
    currentIdx >= 0 && currentIdx < INFO_PAGE_ORDER.length - 1
      ? INFO_PAGES[INFO_PAGE_ORDER[currentIdx + 1]]
      : null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_CONTACT_EMAIL);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const buildContactMailto = () => {
    const subject = `[KOMA Booth — ${contactTopic}]`;
    const bodyLines = [
      senderName.trim() ? `From: ${senderName.trim()}` : null,
      senderEmail.trim() ? `Reply-To: ${senderEmail.trim()}` : null,
      `Topic: ${contactTopic}`,
      '',
      messageText.trim() || 'Hi KOMA Booth,',
    ].filter((line): line is string => line !== null);
    return `mailto:${STUDIO_CONTACT_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  };

  const handleSendContactForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) {
      setSubmitError('Please write a short message before sending.');
      triggerInputShake(contactMessageInputRef.current);
      return;
    }
    const trimmedEmail = senderEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address, or leave it blank.');
      triggerInputShake(contactEmailInputRef.current);
      return;
    }

    setSubmitStatus('sending');
    setSubmitError(null);

    try {
      const trimmedName = senderName.trim();
      const subjectSuffix = trimmedName ? ` from ${trimmedName}` : '';
      const payload: Record<string, string> = {
        topic: contactTopic,
        name: trimmedName || 'Anonymous Visitor',
        message: trimmedMessage,
        _subject: `[KOMA Booth — ${contactTopic}] Message${subjectSuffix}`,
        _template: 'table',
        _captcha: 'false',
        _honey: honeypot,
      };
      if (trimmedEmail) {
        payload.email = trimmedEmail;
        payload._replyto = trimmedEmail;
      }

      const response = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(STUDIO_CONTACT_EMAIL)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );

      const data = (await response.json().catch(() => null)) as
        | { success?: string | boolean; message?: string }
        | null;

      if (!response.ok || (data && data.success === 'false')) {
        throw new Error(
          data?.message || 'Unable to send right now. Please try again.',
        );
      }

      setSubmitStatus('sent');
      setSenderName('');
      setSenderEmail('');
      setMessageText('');
      setHoneypot('');
    } catch {
      setSubmitStatus('error');
      setSubmitError(
        'Could not deliver directly right now (an ad-blocker or offline connection may have blocked it). You can retry or send via your mail app below.',
      );
    }
  };

  const jumpToId = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      smoothScrollToElement(el);
    }
  };

  return (
    <div className="relative flex min-h-[100svh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      {/* Subtle architectural contact-sheet backdrop wash along page crown */}
      <div
        aria-hidden="true"
        className="contact-sheet-grid pointer-events-none absolute inset-x-0 top-0 h-[440px] opacity-85"
        style={{
          maskImage:
            'linear-gradient(to bottom, black 0%, rgba(0,0,0,0.5) 55%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 0%, rgba(0,0,0,0.5) 55%, transparent 100%)',
        }}
      />

      {/* Seamless Feathered Transparent Smart-Scroll Header */}
      <header
        className={`smart-header sticky top-0 z-40 bg-transparent ${
          headerVisible
            ? 'pointer-events-auto'
            : 'is-hidden pointer-events-none'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-0 h-[88px] backdrop-blur-md transition-opacity duration-300 ease-out ${
            scrolled && !mobileMenuOpen && headerVisible
              ? 'opacity-100'
              : 'opacity-0'
          }`}
          style={{
            maskImage:
              'linear-gradient(to bottom, black 0%, black 44%, rgba(0,0,0,0.45) 72%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 0%, black 44%, rgba(0,0,0,0.45) 72%, transparent 100%)',
            background:
              'linear-gradient(to bottom, rgba(244,241,234,0.68) 0%, rgba(244,241,234,0.3) 55%, rgba(244,241,234,0) 100%)',
          }}
        />

        {/* Smooth solid warm-paper top bar surface synced with mobile slide sheet */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 bg-[#F4F1EA] transition-opacity ease-out lg:hidden ${
            mobileMenuOpen
              ? 'opacity-100 duration-200'
              : 'opacity-0 duration-280'
          }`}
        />

        <div className="relative z-30 mx-auto grid h-[60px] w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          {/* Left: Brand Home Link */}
          <div className="flex items-center justify-self-start">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onGoHome();
              }}
              className="whitespace-nowrap font-editorial text-[22px] leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer sm:text-2xl"
            >
              KOMA <span className="italic">Booth</span>
            </button>
          </div>

          {/* Center (Desktop lg+): Sliding Pill Category Switcher */}
          <nav
            aria-label="Studio pages"
            className="hidden justify-self-center lg:inline-flex"
          >
            <div
              ref={tabsTrackRef}
              className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#181715]/10 bg-[#EAE5DA]/85 p-1"
            >
              <SlidingPill rect={tabPillRect} className="bg-[#181715]" />
              {INFO_PAGE_ORDER.map((id) => {
                const item = INFO_PAGES[id];
                const active = id === pageId;
                return (
                  <a
                    key={id}
                    href={item.hash}
                    data-pill-key={id}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectPage(id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-10 inline-flex h-[30px] flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 text-xs leading-none font-medium transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[#F4F1EA]'
                        : 'text-[#57534C] hover:text-[#181715]'
                    }`}
                  >
                    <span className="trim-cap">{item.shortLabel}</span>
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Right: Open Booth + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterBooth();
              }}
              className="tactile-btn relative inline-flex h-9.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-4 text-xs font-medium text-[#F4F1EA] after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] hover:bg-[#262421] cursor-pointer sm:px-4.5"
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
              aria-label={
                mobileMenuOpen ? 'Close pages menu' : 'Open pages menu'
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-info-nav"
              className={`relative inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,colors] duration-150 after:absolute after:-inset-1.5 after:content-[''] active:scale-[0.97] cursor-pointer lg:hidden ${
                mobileMenuOpen
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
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

        {/* Full-Width GPU-Only Mobile & Tablet Slide Sheet (< lg) — zero page reflow */}
        <div
          className="pointer-events-none absolute inset-x-0 top-full z-10 overflow-hidden pb-12 lg:hidden"
        >
          <div
            id="mobile-info-nav"
            aria-hidden={!mobileMenuOpen}
            className={`mobile-nav-sheet border-t border-[#181715]/10 bg-[#F4F1EA] shadow-[0_24px_48px_-18px_rgba(24,23,21,0.24)] ${
              mobileMenuOpen
                ? 'is-open pointer-events-auto'
                : 'pointer-events-none'
            }`}
          >
            <nav
              aria-label="Mobile pages navigation"
              className="mx-auto max-w-6xl divide-y divide-[#181715]/10 px-5 py-2 sm:px-8"
            >
              {INFO_PAGE_ORDER.map((id) => {
                const item = INFO_PAGES[id];
                const active = id === pageId;
                return (
                  <a
                    key={id}
                    href={item.hash}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onSelectPage(id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className="flex items-center justify-between gap-3 py-3.5 transition-opacity duration-150 active:opacity-65"
                  >
                    <span
                      className={`text-sm font-medium ${
                        active ? 'text-[#181715]' : 'text-[#57534C]'
                      }`}
                    >
                      {item.label}
                    </span>
                    {active && (
                      <Check
                        className="h-3.5 w-3.5 text-[#181715]"
                        strokeWidth={1.75}
                      />
                    )}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Menu Scrim */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 z-30 touch-none overscroll-none bg-[#161513]/25 transition-opacity duration-280 ease-out lg:hidden ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Main Editorial Content Canvas */}
      <main
        key={pageId}
        className="animate-panel-swap relative z-10 mx-auto w-full max-w-5xl flex-1 px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-18"
      >
        {/* Asymmetric Editorial Masthead */}
        <div className="grid grid-cols-1 items-end gap-4 border-b border-[#181715]/10 pb-8 lg:grid-cols-12 lg:gap-8 lg:pb-10">
          <div className="lg:col-span-7">
            <h1 className="font-editorial text-[clamp(2.35rem,5.4vw,4.15rem)] leading-[0.98] tracking-[-0.025em] text-[#181715]">
              {meta.titlePrefix} {meta.titleItalic}
            </h1>
          </div>
          <div className="lg:col-span-5 lg:pb-1">
            <p className="max-w-md text-[15px] leading-[1.6] text-[#57534C]">
              {meta.subtitle}
            </p>
          </div>
        </div>

        {/* ===================== 1. TIPS ===================== */}
        {pageId === 'tips' && (
          <div className="mt-10 space-y-12">
            {/* Uniform 2-Column Visual Studio Tips Grid */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 md:auto-rows-fr">
              {STUDIO_TIPS.map((tip) => (
                <article
                  key={tip.number}
                  className="flex h-full flex-col rounded-[22px] border border-[#181715]/10 bg-[#FAF9F6] p-4 transition-[border-color] duration-200 hover:border-[#181715]/26 sm:p-5"
                >
                  <StudioTipVisual tipNumber={tip.number} />
                  <div className="px-1.5 pt-4 pb-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[11px] tracking-[0.1em] text-[#8E8980] tabular-nums">
                        {tip.number}
                      </span>
                      <h2 className="font-editorial text-[23px] leading-snug text-[#181715]">
                        {tip.title}
                      </h2>
                    </div>
                    <p className="mt-2 text-sm leading-[1.6] text-[#57534C]">
                      {tip.body}
                    </p>
                  </div>
                </article>
              ))}
            </section>

            {/* Darkroom Interactive Film × Cardstock Recipes */}
            <section className="relative overflow-hidden rounded-[26px] border border-[#181715]/15 bg-[#161513] p-6 text-[#F4F1EA] sm:p-8">
              <div
                aria-hidden="true"
                className="contact-sheet-grid-dark pointer-events-none absolute inset-0 opacity-70"
              />
              <div className="relative z-10">
                <h2 className="font-editorial text-[30px] leading-tight text-[#FAF9F6] sm:text-[36px]">
                  Film &amp; cardstock pairings
                </h2>

                <div className="mt-6 grid auto-rows-fr grid-cols-1 gap-3.5 md:grid-cols-2">
                  {FILM_PAIRING_RECIPES.map((recipe, idx) => {
                    const filter = FILM_FILTERS[recipe.filterId];
                    const finish = PAPER_FINISHES[recipe.finishId];
                    const sampleSrc = RECIPE_SAMPLES[idx % RECIPE_SAMPLES.length];
                    return (
                      <button
                        key={recipe.title}
                        type="button"
                        aria-label={`Try ${recipe.title} (${filter.label} on ${finish.shortLabel})`}
                        onClick={() =>
                          onEnterBooth({
                            filter: recipe.filterId,
                            finish: recipe.finishId,
                          })
                        }
                        className="group flex h-full min-h-[116px] items-center gap-4 rounded-[18px] border border-[#F4F1EA]/12 bg-[#1E1C19] p-4 text-left transition-[border-color,background-color] duration-200 hover:border-[#F4F1EA]/34 hover:bg-[#24221E] active:scale-[0.985] cursor-pointer"
                      >
                        {/* Live Miniature Graded Card Preview */}
                        <div
                          className="flex h-[76px] w-[60px] flex-shrink-0 flex-col justify-between rounded-[4px] border border-black/15 p-1.5 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.65)]"
                          style={{ backgroundColor: finish.paperHex }}
                        >
                          <div className="relative flex-1 overflow-hidden rounded-[2px] bg-[#161513]">
                            <img
                              src={sampleSrc}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
                              style={{ filter: filter.cssFilter }}
                            />
                            {filter.previewTint && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                style={{ backgroundColor: filter.previewTint }}
                              />
                            )}
                          </div>
                          <span
                            className="mt-1 block text-center font-editorial text-[6.5px] italic leading-none opacity-75"
                            style={{ color: finish.inkHex }}
                          >
                            Koma
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-editorial text-[21px] leading-snug text-[#FAF9F6]">
                            {recipe.title}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {/* Rectangular cardstock chip (zero circular dots) */}
                            <span
                              aria-hidden="true"
                              className="h-3.5 w-2.5 flex-shrink-0 rounded-[2px] border border-[#F4F1EA]/25"
                              style={{ backgroundColor: finish.paperHex }}
                            />
                            <span className="font-mono text-[11px] tracking-[0.06em] text-[#C4BEB4]">
                              {filter.label} / {finish.shortLabel}
                            </span>
                          </div>
                        </div>

                        <span
                          aria-hidden="true"
                          className="relative inline-flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F4F1EA]/16 bg-[#161513] text-[#F4F1EA] transition-colors duration-250 group-hover:border-[#F4F1EA] group-hover:text-[#181715]"
                        >
                          <span className="pointer-events-none absolute inset-0 scale-0 rounded-full bg-[#F4F1EA] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100" />
                          <ArrowUpRight
                            className="relative z-10 h-4 w-4 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.15]"
                            strokeWidth={1.75}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Launch CTA */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#181715]/10 bg-[#FAF9F6] p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <h2 className="font-editorial text-[26px] leading-snug text-[#181715]">
                  Ready to put these tips to work?
                </h2>
                <p className="mt-1 text-sm text-[#57534C]">
                  Preview your frame, lighting, and film stock live before
                  snapping.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterBooth()}
                className="tactile-btn inline-flex h-11 flex-shrink-0 items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-6 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
              >
                <PolaroidIcon className="h-4 w-4 flex-shrink-0" />
                <span>Choose your photocard</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================== 2. HOW TO GUIDE ===================== */}
        {pageId === 'how-to-guide' && (
          <div className="mt-10 space-y-10">
            {/* 5 Visual Studio Step Cards */}
            <div className="space-y-4">
              {HOW_TO_STEPS.map((item) => (
                <section
                  key={item.step}
                  id={`guide-step-${item.step}`}
                  className="scroll-mt-24 grid grid-cols-1 gap-5 rounded-[22px] border border-[#181715]/10 bg-[#FAF9F6] p-5 sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-7"
                >
                  <div className="lg:col-span-5">
                    <GuideStepVisual step={item.step} />
                  </div>

                  <div className="space-y-3 lg:col-span-7">
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-[11px] tracking-[0.12em] text-[#D9381E] uppercase">
                          {item.step} · {item.badge}
                        </span>
                      </div>
                      <h2 className="mt-1 font-editorial text-[26px] leading-snug text-[#181715]">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-sm leading-[1.6] text-[#57534C]">
                        {item.summary}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {item.bullets.map((detail) => (
                        <div
                          key={detail}
                          className="rounded-[12px] border border-[#181715]/8 bg-[#F4F1EA]/85 px-3.5 py-2.5 text-[13.5px] leading-[1.55] text-[#181715]"
                        >
                          {detail}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              ))}
            </div>

            {/* Interactive Troubleshooting Accordion */}
            <section className="rounded-[24px] border border-[#181715]/10 bg-[#EAE5DA]/65 p-6 sm:p-7">
              <h2 className="font-editorial text-[30px] leading-tight text-[#181715]">
                Quick camera fixes
              </h2>

              <div className="mt-5 space-y-2.5">
                {TROUBLESHOOTING_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={item.question}
                      className="overflow-hidden rounded-[16px] border border-[#181715]/10 bg-[#FAF9F6] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFaqIdx((cur) => (cur === idx ? null : idx))
                        }
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                      >
                        <span className="text-sm font-medium text-[#181715]">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 flex-shrink-0 text-[#57534C] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isOpen ? '-scale-y-100 text-[#181715]' : ''
                          }`}
                          strokeWidth={1.75}
                        />
                      </button>
                      <div
                        className={`drawer-collapse ${isOpen ? 'is-open' : ''}`}
                      >
                        <div className="drawer-collapse-inner">
                          <p className="border-t border-[#181715]/8 px-5 pt-3 pb-4 text-sm leading-[1.65] text-[#57534C]">
                            {item.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* First-Timer Studio Tips Replay Bar */}
            {onReplayHints && (
              <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#181715]/10 bg-[#FAF9F6] p-6 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-editorial text-[24px] leading-snug text-[#181715]">
                    First-timer studio tips
                  </h3>
                  <p className="mt-1 text-sm text-[#57534C]">
                    {hintsResetNotice
                      ? 'Studio tips are ready — step inside the booth to see them again.'
                      : 'Want a quick in-booth refresher on screen lighting, retakes, or stickers?'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReplayHints();
                      setHintsResetNotice(true);
                    }}
                    className="tactile-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    {hintsResetNotice ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>
                      {hintsResetNotice
                        ? 'Tips re-enabled'
                        : 'Replay studio tips'}
                    </span>
                  </button>
                  {hintsResetNotice && (
                    <button
                      type="button"
                      onClick={() => onEnterBooth()}
                      className="tactile-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Open booth</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================== 2.5 WHAT'S NEW ===================== */}
        {pageId === 'whats-new' && (
          <ChangelogView onEnterBooth={onEnterBooth} />
        )}

        {/* ===================== 3. OUR STORY ===================== */}
        {pageId === 'our-story' && (
          <div className="mt-10 space-y-10">
            {/* Signature Darkroom Pull-Quote Feature */}
            <blockquote className="relative overflow-hidden rounded-[26px] border border-[#181715]/15 bg-[#161513] px-6 py-9 text-center text-[#FAF9F6] sm:px-12 sm:py-12">
              <div
                aria-hidden="true"
                className="contact-sheet-grid-dark pointer-events-none absolute inset-0 opacity-65"
              />
              <div className="relative z-10 mx-auto max-w-3xl">
                <p className="font-editorial text-[26px] italic leading-[1.28] text-[#FAF9F6] sm:text-[38px]">
                  “A short countdown, four candid frames, and a tactile paper
                  border—that is all it takes to turn ordinary seconds into a
                  keepsake.”
                </p>
                <footer className="mt-5 font-mono text-[11px] tracking-[0.16em] text-[#E5C478] uppercase">
                  KOMA Booth — Independent browser studio
                </footer>
              </div>
            </blockquote>

            {/* 3 Visual Editorial Chapters */}
            <div className="divide-y divide-[#181715]/10 rounded-[24px] border border-[#181715]/10 bg-[#FAF9F6] px-5 py-2 sm:px-8">
              {OUR_STORY_CHAPTERS.map((chapter) => (
                <article
                  key={chapter.index}
                  className="grid grid-cols-1 gap-5 py-7 lg:grid-cols-12 lg:items-center lg:gap-8"
                >
                  <div className="lg:col-span-5">
                    <span className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
                      CHAPTER {chapter.index}
                    </span>
                    <h2 className="mt-1 font-editorial text-[26px] leading-[1.15] text-[#181715] sm:text-[28px]">
                      {chapter.title}
                    </h2>
                    <div className="mt-3 space-y-3">
                      {chapter.paragraphs.map((p) => (
                        <p
                          key={p}
                          className="text-sm leading-[1.65] text-[#57534C]"
                        >
                          {p}
                        </p>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-7">
                    <StoryChapterVisual index={chapter.index} />
                  </div>
                </article>
              ))}
            </div>

            {/* Step Inside CTA */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#181715]/10 bg-[#EAE5DA]/70 p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <h2 className="font-editorial text-[26px] leading-snug text-[#181715]">
                  Step behind the curtain.
                </h2>
                <p className="mt-1 text-sm text-[#57534C]">
                  Start a private session right in your browser—free, instant,
                  and zero sign-up.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterBooth()}
                className="tactile-btn inline-flex h-11 flex-shrink-0 items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-6 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
              >
                <PolaroidIcon className="h-4 w-4 flex-shrink-0" />
                <span>Step inside</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================== 4. CONTACT US ===================== */}
        {pageId === 'contact' && (() => {
          const activeReason =
            CONTACT_REASONS.find((r) => r.id === contactTopic) ??
            CONTACT_REASONS[0];
          return (
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Left Rail: Direct Studio Inbox + Compact 2×2 Topic Selector */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Darkroom Direct Email Card */}
              <section className="flex-shrink-0 rounded-[22px] border border-[#181715]/15 bg-[#161513] p-6 text-[#F4F1EA]">
                <a
                  href={`mailto:${STUDIO_CONTACT_EMAIL}`}
                  className="block break-all font-editorial text-[24px] leading-tight text-[#FAF9F6] underline decoration-[#F4F1EA]/25 underline-offset-[0.2em] hover:decoration-[#F4F1EA]"
                >
                  {STUDIO_CONTACT_EMAIL}
                </a>
                <p className="mt-2 text-xs leading-relaxed text-[#A8A298]">
                  We read every note personally and usually reply within 2–3
                  business days.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="tactile-btn inline-flex h-10 items-center justify-center rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:bg-white cursor-pointer sm:h-9.5"
                  >
                    <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                      <span
                        className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                          emailCopied ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        <Check
                          className="h-3.5 w-3.5 text-[#3E6E3B]"
                          strokeWidth={1.75}
                        />
                        <span>Copied</span>
                      </span>
                      <span
                        className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                          !emailCopied ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Copy email</span>
                      </span>
                    </span>
                  </button>

                  <a
                    href={buildContactMailto()}
                    className="tactile-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#F4F1EA]/20 bg-[#22201D] px-4 text-xs font-medium text-[#F4F1EA] hover:border-[#F4F1EA]/50 sm:h-9.5"
                  >
                    <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Mail app</span>
                  </a>
                </div>
              </section>

              {/* Compact Uniform 2×2 Topic Picker */}
              <section
                aria-label="Message topic"
                className="flex flex-1 flex-col justify-between gap-4 rounded-[22px] border border-[#181715]/10 bg-[#EAE5DA]/60 p-5"
              >
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#181715]">
                    Choose a topic
                  </div>
                  <div className="grid grid-cols-2 auto-rows-fr gap-2">
                    {CONTACT_REASONS.map((reason) => {
                      const selected = contactTopic === reason.id;
                      return (
                        <button
                          key={reason.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setContactTopic(reason.id)}
                          className={`tactile-btn flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[14px] border px-3.5 text-left text-xs font-medium cursor-pointer ${
                            selected
                              ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                              : 'border-[#181715]/12 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
                          }`}
                        >
                          <span className="truncate">{reason.label}</span>
                          <Check
                            className={`h-3.5 w-3.5 flex-shrink-0 transition-opacity duration-150 ${
                              selected ? 'opacity-100' : 'opacity-0'
                            }`}
                            strokeWidth={1.75}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="min-h-[38px] border-t border-[#181715]/10 pt-3 text-xs leading-relaxed text-[#57534C]">
                  {activeReason.detail}
                </p>
              </section>
            </div>

            {/* Right Rail: Elevated Studio Composer */}
            <section className="flex flex-col rounded-[24px] border border-[#181715]/12 bg-[#FAF9F6] p-6 sm:p-7 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181715]/10 pb-4">
                <h2 className="font-editorial text-[28px] leading-none text-[#181715]">
                  Send a message
                </h2>
                <span className="inline-flex h-7 items-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] px-3 font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#181715]">
                  <span className="trim-cap">{contactTopic}</span>
                </span>
              </div>

              {submitStatus === 'sent' ? (
                <div className="animate-panel-swap flex flex-1 flex-col items-center justify-center py-10 text-center">
                  <CheckCircle2
                    className="mx-auto h-9 w-9 text-[#3E6E3B]"
                    strokeWidth={1.75}
                  />
                  <h3 className="mt-3 font-editorial text-3xl text-[#181715]">
                    Message sent
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#57534C]">
                    Thanks for writing to KOMA Booth. Your note is on its way to{' '}
                    <span className="font-medium text-[#181715]">
                      {STUDIO_CONTACT_EMAIL}
                    </span>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitStatus('idle')}
                    className="tactile-btn mt-6 inline-flex h-10 items-center justify-center rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                  >
                    <span>Send another message</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleSendContactForm(e)}
                  className="mt-5 flex flex-1 flex-col gap-4"
                >
                  <input
                    type="text"
                    name="_honey"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="koma-contact-name"
                        className="mb-1.5 block text-xs font-medium text-[#181715]"
                      >
                        Your name (optional)
                      </label>
                      <input
                        id="koma-contact-name"
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        disabled={submitStatus === 'sending'}
                        placeholder="e.g. Alex"
                        className="h-11 w-full rounded-[12px] border border-[#181715]/14 bg-[#F4F1EA]/55 px-3.5 text-sm text-[#181715] placeholder:text-[#57534C]/55 transition-colors focus:border-[#181715] focus:bg-[#FAF9F6] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="koma-contact-email"
                        className="mb-1.5 block text-xs font-medium text-[#181715]"
                      >
                        Your email (for reply)
                      </label>
                      <input
                        ref={contactEmailInputRef}
                        id="koma-contact-email"
                        type="email"
                        value={senderEmail}
                        onChange={(e) => {
                          setSenderEmail(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        disabled={submitStatus === 'sending'}
                        placeholder="you@example.com"
                        className="t-shake-input h-11 w-full rounded-[12px] border border-[#181715]/14 bg-[#F4F1EA]/55 px-3.5 text-sm text-[#181715] placeholder:text-[#57534C]/55 transition-colors focus:border-[#181715] focus:bg-[#FAF9F6] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col">
                    <label
                      htmlFor="koma-contact-message"
                      className="mb-1.5 block text-xs font-medium text-[#181715]"
                    >
                      Message
                    </label>
                    <textarea
                      ref={contactMessageInputRef}
                      id="koma-contact-message"
                      rows={5}
                      required
                      value={messageText}
                      onChange={(e) => {
                        setMessageText(e.target.value);
                        if (submitError) setSubmitError(null);
                      }}
                      disabled={submitStatus === 'sending'}
                      placeholder="Tell us your frame idea, device/browser details for a bug report, or collaboration details…"
                      className="t-shake-input min-h-[140px] w-full flex-1 resize-y rounded-[12px] border border-[#181715]/14 bg-[#F4F1EA]/55 px-3.5 py-3 text-sm text-[#181715] placeholder:text-[#57534C]/55 transition-colors focus:border-[#181715] focus:bg-[#FAF9F6] focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-[12px] border border-[#D9381E]/30 bg-[#D9381E]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#B52D18]">
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={
                        submitStatus === 'sending' || !messageText.trim()
                      }
                      aria-busy={submitStatus === 'sending'}
                      className="tactile-btn inline-flex h-11 items-center justify-center rounded-full border border-[#181715] bg-[#181715] px-6 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                        <span
                          className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                            submitStatus === 'sending' ? 'is-inactive' : 'is-active'
                          }`}
                        >
                          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Send message</span>
                        </span>
                        <span
                          className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                            submitStatus === 'sending' ? 'is-active' : 'is-inactive'
                          }`}
                        >
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.75}
                          />
                          <span>Sending…</span>
                        </span>
                      </span>
                    </button>

                    {submitStatus === 'error' && (
                      <a
                        href={buildContactMailto()}
                        className="tactile-btn inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-5 text-xs font-medium text-[#181715] hover:border-[#181715]"
                      >
                        <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Open mail app</span>
                      </a>
                    )}
                  </div>
                </form>
              )}
            </section>
          </div>
          );
        })()}

        {/* ===================== 5. PRIVACY POLICY ===================== */}
        {pageId === 'privacy' && (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-[20px] border border-[#181715]/10 bg-[#EAE5DA]/60 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#181715]/10 pb-3">
                  <span className="text-xs font-medium text-[#181715]">
                    Contents
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.08em] text-[#57534C] uppercase">
                    {LEGAL_EFFECTIVE_DATE}
                  </span>
                </div>
                <nav
                  aria-label="Privacy policy sections"
                  className="mt-3 space-y-1"
                >
                  {PRIVACY_SECTIONS.map((sec) => (
                    <button
                      key={sec.number}
                      type="button"
                      onClick={() => jumpToId(`privacy-${sec.number}`)}
                      className="block w-full rounded-[10px] px-2.5 py-2 text-left text-xs font-medium text-[#57534C] transition-colors hover:bg-[#FAF9F6]/80 hover:text-[#181715] cursor-pointer"
                    >
                      {sec.title}
                    </button>
                  ))}
                </nav>
              </div>
            </aside>

            <div className="space-y-4 lg:col-span-8">
              <div className="divide-y divide-[#181715]/10 rounded-[24px] border border-[#181715]/10 bg-[#FAF9F6] px-6 py-2 sm:px-8">
                {PRIVACY_SECTIONS.map((sec) => (
                  <section
                    key={sec.number}
                    id={`privacy-${sec.number}`}
                    className="scroll-mt-24 py-7"
                  >
                    <h2 className="font-editorial text-[24px] leading-snug text-[#181715]">
                      {sec.title}
                    </h2>
                    <p className="mt-3 text-sm leading-[1.72] text-[#57534C] sm:text-[15px]">
                      {sec.body}
                    </p>
                  </section>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#181715]/10 bg-[#FAF9F6] px-5 py-4 text-xs text-[#57534C]">
                <span>Questions about privacy or data handling?</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('contact')}
                  className="tactile-btn inline-flex h-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                >
                  <span>Contact KOMA Booth</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================== 6. TERMS OF SERVICE ===================== */}
        {pageId === 'terms' && (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-[20px] border border-[#181715]/10 bg-[#EAE5DA]/60 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#181715]/10 pb-3">
                  <span className="text-xs font-medium text-[#181715]">
                    Contents
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.08em] text-[#57534C] uppercase">
                    {LEGAL_EFFECTIVE_DATE}
                  </span>
                </div>
                <nav
                  aria-label="Terms of service sections"
                  className="mt-3 space-y-1"
                >
                  {TERMS_SECTIONS.map((sec) => (
                    <button
                      key={sec.number}
                      type="button"
                      onClick={() => jumpToId(`terms-${sec.number}`)}
                      className="block w-full rounded-[10px] px-2.5 py-2 text-left text-xs font-medium text-[#57534C] transition-colors hover:bg-[#FAF9F6]/80 hover:text-[#181715] cursor-pointer"
                    >
                      {sec.title}
                    </button>
                  ))}
                </nav>
              </div>
            </aside>

            <div className="space-y-4 lg:col-span-8">
              <div className="divide-y divide-[#181715]/10 rounded-[24px] border border-[#181715]/10 bg-[#FAF9F6] px-6 py-2 sm:px-8">
                {TERMS_SECTIONS.map((sec) => (
                  <section
                    key={sec.number}
                    id={`terms-${sec.number}`}
                    className="scroll-mt-24 py-7"
                  >
                    <h2 className="font-editorial text-[24px] leading-snug text-[#181715]">
                      {sec.title}
                    </h2>
                    <p className="mt-3 text-sm leading-[1.72] text-[#57534C] sm:text-[15px]">
                      {sec.body}
                    </p>
                  </section>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#181715]/10 bg-[#FAF9F6] px-5 py-4 text-xs text-[#57534C]">
                <span>
                  Also review how KOMA Booth protects your media locally.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPage('privacy')}
                    className="tactile-btn inline-flex h-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    <span>Privacy Policy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPage('contact')}
                    className="tactile-btn inline-flex h-9 items-center justify-center rounded-full border border-[#181715]/14 bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    <span>Contact us</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Seamless Page-to-Page Editorial Pagination */}
        <nav
          aria-label="Adjacent pages"
          className="mt-14 grid grid-cols-1 gap-3 border-t border-[#181715]/10 pt-8 sm:grid-cols-2"
        >
          {prevPage ? (
            <button
              type="button"
              onClick={() => onSelectPage(prevPage.id)}
              className="group flex items-center justify-between gap-4 rounded-[18px] border border-[#181715]/10 bg-[#FAF9F6] px-5 py-4 text-left transition-[border-color,background-color] duration-150 hover:border-[#181715]/40 cursor-pointer"
            >
              <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#181715] transition-transform duration-200 group-hover:scale-105">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[10px] tracking-[0.12em] text-[#57534C] uppercase">
                  Previous
                </span>
                <span className="mt-0.5 block truncate font-editorial text-xl text-[#181715]">
                  {prevPage.label}
                </span>
              </span>
            </button>
          ) : (
            <div className="hidden sm:block" />
          )}

          {nextPage && (
            <button
              type="button"
              onClick={() => onSelectPage(nextPage.id)}
              className="group flex items-center justify-between gap-4 rounded-[18px] border border-[#181715]/10 bg-[#FAF9F6] px-5 py-4 text-right transition-[border-color,background-color] duration-150 hover:border-[#181715]/40 cursor-pointer"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[10px] tracking-[0.12em] text-[#57534C] uppercase">
                  Next
                </span>
                <span className="mt-0.5 block truncate font-editorial text-xl text-[#181715]">
                  {nextPage.label}
                </span>
              </span>
              <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#F4F1EA] text-[#181715] transition-transform duration-200 group-hover:scale-105">
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
          )}
        </nav>
      </main>

      {/* Shared Darkroom Footer */}
      <SiteFooter
        activePage={pageId}
        onOpenInfoPage={onSelectPage}
        onEnterBooth={() => onEnterBooth()}
        onGoHome={onGoHome}
      />
    </div>
  );
}
