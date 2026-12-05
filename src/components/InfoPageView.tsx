import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { FILM_FILTERS } from '../lib/filters';
import { PAPER_FINISHES } from '../lib/finishes';
import {
  CONTACT_REASONS,
  FILM_PAIRING_RECIPES,
  HOW_TO_STEPS,
  INFO_PAGES,
  INFO_PAGE_ORDER,
  OUR_STORY_CHAPTERS,
  PRIVACY_SECTIONS,
  STUDIO_CONTACT_EMAIL,
  STUDIO_TIPS,
  TERMS_SECTIONS,
  TROUBLESHOOTING_ITEMS,
} from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';
import { PolaroidIcon } from './PolaroidIcon';
import { SiteFooter } from './SiteFooter';
import { SlidingPill } from './SlidingIndicator';

interface InfoPageViewProps {
  pageId: InfoPageId;
  onSelectPage: (page: InfoPageId) => void;
  onGoHome: () => void;
  onEnterBooth: () => void;
}

/**
 * Dedicated editorial reader view for KOMA Booth's six footer destinations:
 * Tips, How to Guide, Our Story, Contact Us, Privacy Policy, and Terms of Service.
 */
export function InfoPageView({
  pageId,
  onSelectPage,
  onGoHome,
  onEnterBooth,
}: InfoPageViewProps) {
  const meta = INFO_PAGES[pageId];
  const tabsTrackRef = useRef<HTMLDivElement | null>(null);
  const tabPillRect = useSlidingIndicator(tabsTrackRef, pageId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Contact Us state (direct in-browser email submission via FormSubmit AJAX + mailto fallback)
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

  // Scroll cleanly to top and close mobile drawer whenever switching pages
  useEffect(() => {
    setMobileMenuOpen(false);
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

  const handleCopyEmail = async () => {
    playToggleClick(false);
    try {
      await navigator.clipboard.writeText(STUDIO_CONTACT_EMAIL);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // Fallback safely if clipboard API unavailable
    }
  };

  const buildContactMailto = () => {
    const subject = `[KOMA Booth · ${contactTopic}]`;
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
      return;
    }
    const trimmedEmail = senderEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address, or leave it blank.');
      return;
    }

    playToggleClick(false);
    setSubmitStatus('sending');
    setSubmitError(null);

    try {
      const trimmedName = senderName.trim();
      const subjectSuffix = trimmedName ? ` from ${trimmedName}` : '';
      const payload: Record<string, string> = {
        topic: contactTopic,
        name: trimmedName || 'Anonymous Visitor',
        message: trimmedMessage,
        _subject: `[KOMA Booth · ${contactTopic}] Message${subjectSuffix}`,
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

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      {/* Single-Row Sticky Studio Header (Desktop Sliding Pill · Mobile Hamburger Menu) */}
      <header className="sticky top-0 z-30 border-b border-[#D6D0C4] bg-[#F4F1EA]">
        <div className="mx-auto grid h-14 w-full max-w-5xl grid-cols-[1fr_auto] items-center gap-3 px-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          {/* Left: Back Home + Brand */}
          <div className="flex items-center gap-2.5 justify-self-start sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                playToggleClick(false);
                onGoHome();
              }}
              aria-label="Back to home"
              className="tactile-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 text-xs font-medium text-[#181715] transition-colors hover:border-[#181715] cursor-pointer sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                playToggleClick(false);
                onGoHome();
              }}
              className="whitespace-nowrap font-editorial text-xl leading-none text-[#181715] transition-opacity hover:opacity-70 cursor-pointer sm:text-2xl"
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
              className="relative inline-flex flex-shrink-0 items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-0.5"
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
                      playToggleClick(false);
                      onSelectPage(id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-10 inline-flex min-h-[30px] flex-shrink-0 items-center whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[#F4F1EA]'
                        : 'text-[#57534C] hover:text-[#181715]'
                    }`}
                  >
                    {item.shortLabel}
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Right: Open Booth + Mobile Hamburger Trigger */}
          <div className="flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                playToggleClick(false);
                onEnterBooth();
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
              aria-label={mobileMenuOpen ? 'Close pages menu' : 'Open pages menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-info-nav"
              className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-colors duration-200 cursor-pointer lg:hidden ${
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

        {/* Mobile & Tablet Smooth Animated Dropdown Overlay (< lg) */}
        <div
          id="mobile-info-nav"
          className={`drawer-collapse absolute inset-x-0 top-full z-30 border-b bg-[#F4F1EA] lg:hidden ${
            mobileMenuOpen
              ? 'is-open border-[#D6D0C4]'
              : 'pointer-events-none border-transparent'
          }`}
        >
          <div className="drawer-collapse-inner">
            <nav
              aria-label="Mobile pages navigation"
              className="mx-auto max-w-5xl divide-y divide-[#D6D0C4]/75 px-4 py-2 sm:px-8"
            >
              {INFO_PAGE_ORDER.map((id, idx) => {
                const item = INFO_PAGES[id];
                const active = id === pageId;
                return (
                  <a
                    key={id}
                    href={item.hash}
                    onClick={(e) => {
                      e.preventDefault();
                      playToggleClick(false);
                      setMobileMenuOpen(false);
                      onSelectPage(id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className="flex items-center justify-between gap-3 py-3 transition-all duration-250 ease-out active:opacity-70"
                    style={{
                      opacity: mobileMenuOpen ? 1 : 0,
                      transform: mobileMenuOpen
                        ? 'translateY(0px)'
                        : 'translateY(-6px)',
                      transitionDelay: mobileMenuOpen ? `${idx * 30}ms` : '0ms',
                    }}
                  >
                    <span
                      className={`text-sm ${
                        active
                          ? 'font-semibold text-[#181715]'
                          : 'font-medium text-[#57534C]'
                      }`}
                    >
                      {item.label}
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#D9381E]"
                      />
                    )}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Subtle Tap-Outside Scrim When Mobile Menu Is Open */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-x-0 top-14 bottom-0 z-20 bg-[#161513]/25 transition-opacity duration-250 lg:hidden ${
          mobileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Main Editorial Content Body */}
      <main
        key={pageId}
        className="animate-panel-swap mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-8 sm:py-14"
      >
        {/* Clean Editorial Page Header */}
        <div className="border-b border-[#D6D0C4] pb-7 sm:pb-9">
          <h1 className="font-editorial text-4xl leading-[1.02] text-[#181715] sm:text-6xl">
            {meta.titlePrefix}{' '}
            <span className="italic">{meta.titleItalic}</span>
          </h1>

          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#57534C] sm:text-base">
            {meta.subtitle}
          </p>
        </div>

        {/* ===================== 1. TIPS ===================== */}
        {pageId === 'tips' && (
          <div className="mt-8 space-y-12">
            <div className="divide-y divide-[#D6D0C4]">
              {STUDIO_TIPS.map((tip) => (
                <article
                  key={tip.number}
                  className="grid grid-cols-1 gap-2 py-6 first:pt-0 sm:grid-cols-12 sm:gap-6"
                >
                  <div className="sm:col-span-4">
                    <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#D9381E]">
                      TIP {tip.number}
                    </span>
                    <h2 className="mt-1 font-editorial text-2xl leading-snug text-[#181715]">
                      {tip.title}
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-[#57534C] sm:col-span-8 sm:pt-5 sm:text-[15px]">
                    {tip.body}
                  </p>
                </article>
              ))}
            </div>

            {/* Curated Film × Cardstock Pairings */}
            <section className="rounded-2xl border border-[#D6D0C4] bg-[#EAE5DA]/65 p-5 sm:p-7">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#57534C]">
                Darkroom Recipes
              </p>
              <h2 className="mt-1.5 font-editorial text-3xl text-[#181715]">
                Favorite Film &amp; <span className="italic">Cardstock Pairings</span>
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FILM_PAIRING_RECIPES.map((recipe) => {
                  const filter = FILM_FILTERS[recipe.filterId];
                  const finish = PAPER_FINISHES[recipe.finishId];
                  return (
                    <div
                      key={recipe.title}
                      className="rounded-xl border border-[#D6D0C4] bg-[#F4F1EA] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-[#181715]">
                          {recipe.title}
                        </h3>
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 flex-shrink-0 rounded-full border border-[#181715]/25"
                          style={{ backgroundColor: finish.paperHex }}
                        />
                      </div>
                      <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#57534C]">
                        {filter.label} · {finish.label}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#57534C]">
                        {recipe.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Ready CTA */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-2xl text-[#181715]">
                  Ready to put these tips to work?
                </h2>
                <p className="mt-1 text-sm text-[#57534C]">
                  Test your frame and film stock live before snapping.
                </p>
              </div>
              <button
                type="button"
                onClick={onEnterBooth}
                className="tactile-btn inline-flex min-h-[44px] flex-shrink-0 items-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
              >
                <PolaroidIcon className="h-4 w-4 flex-shrink-0" />
                <span>Choose Your Photocard</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================== 2. HOW TO GUIDE ===================== */}
        {pageId === 'how-to-guide' && (
          <div className="mt-8 space-y-10">
            <div className="space-y-4">
              {HOW_TO_STEPS.map((item) => (
                <section
                  key={item.step}
                  className="rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full border border-[#181715] bg-[#181715] px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.14em] text-[#F4F1EA]">
                      {item.step} · {item.badge}
                    </span>
                    <h2 className="font-editorial text-2xl text-[#181715] sm:text-3xl">
                      {item.title}
                    </h2>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#57534C]">
                    {item.summary}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-[#D6D0C4]/80 pt-3.5">
                    {item.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[#181715]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#D9381E]"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            {/* Camera & Browser Troubleshooting */}
            <section className="rounded-2xl border border-[#D6D0C4] bg-[#EAE5DA]/65 p-5 sm:p-7">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#57534C]">
                Troubleshooting
              </p>
              <h2 className="mt-1.5 font-editorial text-3xl text-[#181715]">
                Quick <span className="italic">Camera Fixes</span>
              </h2>
              <div className="mt-4 divide-y divide-[#D6D0C4]">
                {TROUBLESHOOTING_ITEMS.map((item) => (
                  <div key={item.question} className="py-3.5 first:pt-0 last:pb-0">
                    <h3 className="text-sm font-medium text-[#181715]">
                      {item.question}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#57534C]">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ===================== 3. OUR STORY ===================== */}
        {pageId === 'our-story' && (
          <div className="mt-8 space-y-10">
            <div className="space-y-8">
              {OUR_STORY_CHAPTERS.map((chapter) => (
                <article
                  key={chapter.index}
                  className="grid grid-cols-1 gap-3 border-b border-[#D6D0C4]/80 pb-8 last:border-b-0 sm:grid-cols-12 sm:gap-8"
                >
                  <div className="sm:col-span-4">
                    <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-[#57534C]">
                      CHAPTER {chapter.index}
                    </span>
                    <h2 className="mt-1 font-editorial text-3xl leading-tight text-[#181715]">
                      {chapter.title}
                    </h2>
                  </div>
                  <div className="space-y-4 sm:col-span-8">
                    {chapter.paragraphs.map((p) => (
                      <p
                        key={p}
                        className="text-[15px] leading-relaxed text-[#57534C]"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            {/* Editorial Pull-Quote */}
            <blockquote className="rounded-2xl border border-[#D6D0C4] bg-[#EAE5DA]/70 px-6 py-7 text-center sm:px-10 sm:py-9">
              <p className="font-editorial text-2xl italic leading-snug text-[#181715] sm:text-4xl">
                “A short countdown, four candid frames, and a tactile paper
                border—that is all it takes to turn ordinary seconds into a
                keepsake.”
              </p>
              <footer className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#57534C]">
                KOMA Booth · Independent Browser Studio
              </footer>
            </blockquote>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] p-6">
              <div>
                <h2 className="font-editorial text-2xl text-[#181715]">
                  Step behind the curtain.
                </h2>
                <p className="mt-1 text-sm text-[#57534C]">
                  Start a private session right in your browser—free, instant,
                  and zero sign-up.
                </p>
              </div>
              <button
                type="button"
                onClick={onEnterBooth}
                className="group tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
              >
                <span>Step Inside</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* ===================== 4. CONTACT US ===================== */}
        {pageId === 'contact' && (
          <div className="mt-8 space-y-8">
            {/* Direct Studio Email Card */}
            <section className="rounded-2xl border border-[#181715] bg-[#FAF9F6] p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#57534C]">
                    Direct Studio Email
                  </p>
                  <a
                    href={`mailto:${STUDIO_CONTACT_EMAIL}`}
                    className="mt-1 block break-all font-editorial text-2xl text-[#181715] underline decoration-[#D6D0C4] underline-offset-4 hover:decoration-[#181715] sm:text-3xl"
                  >
                    {STUDIO_CONTACT_EMAIL}
                  </a>
                  <p className="mt-1.5 text-xs text-[#57534C]">
                    We read every note and typically reply within 2–3 business
                    days.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    {emailCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#3E6E3B]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`mailto:${STUDIO_CONTACT_EMAIL}?subject=${encodeURIComponent(
                      '[KOMA Booth] Hello',
                    )}`}
                    className="tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#181715] bg-[#181715] px-4 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Open Mail App</span>
                  </a>
                </div>
              </div>
            </section>

            {/* What to Reach Out About */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CONTACT_REASONS.map((reason) => {
                const selected = contactTopic === reason.id;
                return (
                  <button
                    key={reason.id}
                    type="button"
                    onClick={() => {
                      playToggleClick(false);
                      setContactTopic(reason.id);
                    }}
                    className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#181715] bg-[#EAE5DA]'
                        : 'border-[#D6D0C4] bg-[#FAF9F6] hover:border-[#181715]'
                    }`}
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534C]">
                      {reason.label}
                    </span>
                    <h2 className="mt-1 text-sm font-medium text-[#181715]">
                      {reason.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534C]">
                      {reason.detail}
                    </p>
                  </button>
                );
              })}
            </section>

            {/* Direct In-Site Email Composer */}
            <section className="rounded-2xl border border-[#D6D0C4] bg-[#EAE5DA]/65 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl text-[#181715]">
                    Send a Message
                  </h2>
                  <p className="mt-0.5 text-xs text-[#57534C]">
                    Sends directly to our studio inbox — include your email if
                    you&apos;d like a reply.
                  </p>
                </div>
                <span className="rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#57534C]">
                  Topic · {contactTopic}
                </span>
              </div>

              {submitStatus === 'sent' ? (
                <div className="animate-panel-swap mt-5 rounded-2xl border border-[#181715]/15 bg-[#FAF9F6] p-5 text-center sm:p-6">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[#3E6E3B]" />
                  <h3 className="mt-2.5 font-editorial text-2xl text-[#181715]">
                    Message Sent
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#57534C]">
                    Thanks for writing to KOMA Booth! Your note is on its way to{' '}
                    <span className="font-medium text-[#181715]">
                      {STUDIO_CONTACT_EMAIL}
                    </span>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(false);
                      setSubmitStatus('idle');
                    }}
                    className="tactile-btn mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#181715] bg-[#181715] px-4 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                  >
                    <span>Send Another Message</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleSendContactForm(e)}
                  className="mt-4 space-y-3"
                >
                  {/* Hidden anti-spam honeypot field */}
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

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="koma-contact-name"
                        className="mb-1 block text-xs font-medium text-[#181715]"
                      >
                        Your Name (optional)
                      </label>
                      <input
                        id="koma-contact-name"
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        disabled={submitStatus === 'sending'}
                        placeholder="e.g. Alex"
                        className="w-full rounded-xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#57534C]/60 focus:border-[#181715] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="koma-contact-email"
                        className="mb-1 block text-xs font-medium text-[#181715]"
                      >
                        Your Email (for reply)
                      </label>
                      <input
                        id="koma-contact-email"
                        type="email"
                        value={senderEmail}
                        onChange={(e) => {
                          setSenderEmail(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        disabled={submitStatus === 'sending'}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#57534C]/60 focus:border-[#181715] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="koma-contact-message"
                      className="mb-1 block text-xs font-medium text-[#181715]"
                    >
                      Message
                    </label>
                    <textarea
                      id="koma-contact-message"
                      rows={4}
                      required
                      value={messageText}
                      onChange={(e) => {
                        setMessageText(e.target.value);
                        if (submitError) setSubmitError(null);
                      }}
                      disabled={submitStatus === 'sending'}
                      placeholder="Tell us your frame idea, device/browser details for a bug report, or collaboration details…"
                      className="w-full resize-y rounded-xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#57534C]/60 focus:border-[#181715] focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-xl border border-[#D9381E]/35 bg-[#D9381E]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#A82714]">
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={
                        submitStatus === 'sending' || !messageText.trim()
                      }
                      className="tactile-btn inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitStatus === 'sending' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Sending…</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          <span>Send Email</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildContactMailto()}
                      className="tactile-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:border-[#181715]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Open in Mail App</span>
                    </a>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

        {/* ===================== 5. PRIVACY POLICY ===================== */}
        {pageId === 'privacy' && (
          <div className="mt-8 space-y-8">
            <div className="divide-y divide-[#D6D0C4]">
              {PRIVACY_SECTIONS.map((sec) => (
                <section key={sec.number} className="py-6 first:pt-0">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-medium text-[#57534C]">
                      {sec.number}
                    </span>
                    <h2 className="font-editorial text-2xl text-[#181715]">
                      {sec.title}
                    </h2>
                  </div>
                  <p className="mt-2.5 pl-0 text-sm leading-relaxed text-[#57534C] sm:pl-7 sm:text-[15px]">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-5 py-4 text-xs text-[#57534C]">
              <span>Questions about privacy or data handling?</span>
              <button
                type="button"
                onClick={() => {
                  playToggleClick(false);
                  onSelectPage('contact');
                }}
                className="font-medium text-[#181715] underline underline-offset-4 hover:opacity-70 cursor-pointer"
              >
                Contact KOMA Booth →
              </button>
            </div>
          </div>
        )}

        {/* ===================== 6. TERMS OF SERVICE ===================== */}
        {pageId === 'terms' && (
          <div className="mt-8 space-y-8">
            <div className="divide-y divide-[#D6D0C4]">
              {TERMS_SECTIONS.map((sec) => (
                <section key={sec.number} className="py-6 first:pt-0">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-medium text-[#57534C]">
                      {sec.number}
                    </span>
                    <h2 className="font-editorial text-2xl text-[#181715]">
                      {sec.title}
                    </h2>
                  </div>
                  <p className="mt-2.5 pl-0 text-sm leading-relaxed text-[#57534C] sm:pl-7 sm:text-[15px]">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-5 py-4 text-xs text-[#57534C]">
              <span>Also review how KOMA Booth protects your media locally.</span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(false);
                    onSelectPage('privacy');
                  }}
                  className="font-medium text-[#181715] underline underline-offset-4 hover:opacity-70 cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(false);
                    onSelectPage('contact');
                  }}
                  className="font-medium text-[#181715] underline underline-offset-4 hover:opacity-70 cursor-pointer"
                >
                  Contact Us →
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Shared Darkroom Footer */}
      <SiteFooter
        activePage={pageId}
        onOpenInfoPage={onSelectPage}
        onEnterBooth={onEnterBooth}
        onGoHome={onGoHome}
      />
    </div>
  );
}
