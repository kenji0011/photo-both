import { ArrowRight, ArrowUp } from 'lucide-react';
import { PAPER_FINISHES, SEASONAL_FINISH_ORDER } from '../lib/finishes';
import type { PaperFinishId } from '../types/booth';
import { HoverTip } from './HoverTip';
import { SampleStrip } from './SampleStrip';

interface KioskEntranceProps {
  onEnter: () => void;
  onEnterWithFinish?: (finish: PaperFinishId) => void;
}

const RITUAL_STEPS = [
  {
    num: '01',
    title: 'Pick Your Photocard',
    body: 'Browse classic matte stocks and seasonal editions—from Christmas Noel to Spring Sakura—while testing them live with your camera.',
  },
  {
    num: '02',
    title: 'Pose & Capture',
    body: 'Snap 1 to 4 frames with studio countdowns, real-time film looks, and an automatic 1.5-second live motion burst right before each shutter click.',
  },
  {
    num: '03',
    title: 'Print & Share',
    body: 'Add custom captions, quartz date stamps, grain, and stamps, then save crisp high-res PNG strips, animated GIFs, or 9:16 Story clips.',
  },
];

const HERITAGE_NOTES = [
  {
    era: '1925 — NEW YORK',
    detail: 'Anatol Josepho patents the Photomaton, turning studio portraiture into a curtain-drawn public ritual.',
  },
  {
    era: '1990s — TOKYO',
    detail: 'Compact print-club booths turn quick vertical strips into collectible keepsakes traded among friends.',
  },
  {
    era: '2020s — SEOUL',
    detail: 'Minimalist 4-cut self-portrait studios pair clean paper margins with warm archival color science.',
  },
  {
    era: 'TODAY — KOMA BOOTH',
    detail: 'That same tactile darkroom ritual brought directly into your browser—zero apps, zero accounts, zero cloud uploads.',
  },
];

/**
 * State 1: Editorial Kiosk Landing Page featuring the interactive sample strip,
 * the analog heritage behind KOMA Booth, and a calm readable guide to the 3-step ritual.
 */
export function KioskEntrance({
  onEnter,
  onEnterWithFinish,
}: KioskEntranceProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFinish = (finishId: PaperFinishId) => {
    if (onEnterWithFinish) {
      onEnterWithFinish(finishId);
    } else {
      onEnter();
    }
  };
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      {/* Minimal Brand Header */}
      <header className="border-b border-[#D6D0C4] bg-[#F4F1EA]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-center px-5 sm:justify-start sm:px-8">
          <span className="font-editorial text-2xl leading-none text-[#181715]">
            KOMA <span className="italic">Booth</span>
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-10 px-5 py-10 sm:px-6 sm:py-16 lg:flex-row lg:gap-16 lg:px-8 lg:py-20">
        <div className="flex max-w-lg flex-col items-center text-center lg:items-start lg:text-left">
          <h1 className="font-editorial text-[62px] leading-[0.92] font-normal tracking-tight text-[#181715] sm:text-[78px] lg:text-[88px]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p className="mt-5 text-[15px] leading-relaxed text-[#57534C] sm:text-base">
            An editorial photo booth built right inside your browser. Choose
            from classic studio cardstock or seasonal editions, preview live on
            camera, and develop crisp photo strips plus 1.5-second live motion
            prints—processed 100% locally on your device.
          </p>

          <div className="mt-7 flex w-full flex-row items-center justify-center gap-2.5 sm:mt-8 sm:w-auto sm:gap-3 lg:justify-start">
            <HoverTip text="Pick your photocard design and test it live with your camera">
              <button
                type="button"
                onClick={onEnter}
                className="tactile-btn inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-[3px] border border-[#181715] bg-[#181715] px-4 py-3 text-[13px] font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[50px] sm:gap-3 sm:px-7 sm:text-sm"
              >
                <span>Choose Your Photocard</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
              </button>
            </HoverTip>

            <HoverTip text="Learn about KOMA Booth's analog inspiration and how it works">
              <a
                href="#story"
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA] px-4 text-[13px] font-medium text-[#181715] transition-colors hover:border-[#181715] sm:min-h-[50px] sm:px-6 sm:text-sm"
              >
                Read Our Story
              </a>
            </HoverTip>
          </div>
        </div>

        <div className="flex flex-shrink-0 flex-col items-center">
          <SampleStrip />
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534C]">
            Tap strip to preview seasonal &amp; studio paper
          </p>
        </div>
      </section>

      {/* Editorial Story & Photo Booth History */}
      <section
        id="story"
        className="border-t border-[#D6D0C4] bg-[#EAE5DA]/75 py-14 sm:py-20"
      >
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-10 px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
              Origin &amp; Craft
            </p>
            <h2 className="mt-2 font-editorial text-4xl leading-tight text-[#181715] sm:text-5xl">
              Named after a single <span className="italic">35mm frame.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#57534C]">
              In Japanese, <strong className="font-medium text-[#181715]">koma (コマ)</strong>{' '}
              refers to an individual frame on a roll of film. We built KOMA
              Booth to preserve the unhurried joy of stepping behind a darkroom
              curtain—where four quick seconds turn into a tangible keepsake
              worth keeping on your desk or sharing with friends.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-[#57534C]">
              Everything runs natively through your browser&apos;s camera and
              HTML5 Canvas. Your portraits never touch an external server.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-[#D6D0C4] border-y border-[#D6D0C4]">
              {HERITAGE_NOTES.map((item) => (
                <div
                  key={item.era}
                  className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-12 sm:gap-4"
                >
                  <span className="font-mono text-xs font-medium tracking-[0.12em] text-[#181715] sm:col-span-4">
                    {item.era}
                  </span>
                  <p className="text-sm leading-relaxed text-[#57534C] sm:col-span-8">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* The 3-Step Studio Ritual */}
      <section
        id="ritual"
        className="border-t border-[#D6D0C4] bg-[#F4F1EA] py-14 sm:py-20"
      >
        <div className="mx-auto w-full max-w-5xl px-6 lg:px-8">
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
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-[3px] border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:self-auto"
            >
              <span>Step Inside</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {RITUAL_STEPS.map((step) => (
              <div
                key={step.num}
                className="flex flex-col justify-between rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA]/65 p-5"
              >
                <div>
                  <span className="font-mono text-xs font-medium tracking-[0.16em] text-[#D9381E]">
                    {step.num}
                  </span>
                  <h3 className="mt-2 font-editorial text-2xl text-[#181715]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534C]">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modern Editorial Darkroom Footer (footer.design-inspired) */}
      <footer className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]">
        <div className="mx-auto w-full max-w-5xl px-6 pt-14 pb-8 sm:pt-16 lg:px-8">
          {/* Upper Asymmetrical Editorial Grid */}
          <div className="grid grid-cols-1 gap-10 pb-12 lg:grid-cols-12 lg:gap-12 lg:pb-14">
            {/* Left Statement & Direct Entry */}
            <div className="flex flex-col items-start justify-between gap-6 lg:col-span-5">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EA]/15 bg-[#F4F1EA]/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#C4BEB4]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E] animate-rec-pulse" />
                  <span>Local Darkroom Ready</span>
                </div>
                <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#C4BEB4]">
                  Step behind the curtain—no apps, no sign-ins, and zero cloud
                  uploads. Every portrait and 1.5s live strip stays private on
                  your device.
                </p>
              </div>

              <button
                type="button"
                onClick={onEnter}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-6 text-sm font-medium text-[#181715] transition-colors hover:bg-[#EAE5DA] cursor-pointer"
              >
                <span>Enter the Booth</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Right Structured Navigation & Specs */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8980]">
                  Explore
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[#D6D0C4]">
                  <li>
                    <button
                      type="button"
                      onClick={onEnter}
                      className="transition-colors hover:text-[#F4F1EA] cursor-pointer"
                    >
                      Choose Photocard
                    </button>
                  </li>
                  <li>
                    <a
                      href="#story"
                      className="transition-colors hover:text-[#F4F1EA]"
                    >
                      Origin &amp; History
                    </a>
                  </li>
                  <li>
                    <a
                      href="#ritual"
                      className="transition-colors hover:text-[#F4F1EA]"
                    >
                      How It Works
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8980]">
                  Seasonal Cards
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[#D6D0C4]">
                  {SEASONAL_FINISH_ORDER.map((id) => {
                    const preset = PAPER_FINISHES[id];
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => handleOpenFinish(id)}
                          className="inline-flex items-center gap-2 transition-colors hover:text-[#F4F1EA] cursor-pointer"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: preset.accentHex }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8980]">
                  Craft &amp; Privacy
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[#A6A096]">
                  <li>100% Client-Side Canvas</li>
                  <li>Zero Server Uploads</li>
                  <li>Webcam &amp; Mobile Ready</li>
                  <li>PNG · Live GIF · 9:16 Story</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Monolithic Oversized Editorial Wordmark */}
          <div className="border-t border-[#F4F1EA]/12 pt-8 pb-6 sm:pt-10 sm:pb-8">
            <div className="flex items-baseline justify-between gap-2 select-none">
              <p
                aria-hidden="true"
                className="font-editorial w-full text-center font-normal leading-[0.86] tracking-[-0.03em] text-[#F4F1EA]"
                style={{ fontSize: 'clamp(3.75rem, 13.2vw, 9.75rem)' }}
              >
                KOMA <span className="italic">Booth</span>
                <span className="ml-1 inline-block h-[0.12em] w-[0.12em] rounded-full bg-[#D9381E] align-baseline" />
              </p>
            </div>
          </div>

          {/* Sub-Footer Colophon Row */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#F4F1EA]/12 pt-5 text-xs text-[#8E8980] sm:flex-row">
            <p className="font-mono text-[11px] tracking-[0.1em]">
              © {new Date().getFullYear()} KOMA BOOTH · PROCESSED LOCALLY ON YOUR DEVICE
            </p>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F4F1EA]/15 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#D6D0C4] transition-colors hover:border-[#F4F1EA]/45 hover:text-[#F4F1EA] cursor-pointer"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
