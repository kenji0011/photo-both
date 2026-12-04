import { ArrowRight } from 'lucide-react';
import { SampleStrip } from './SampleStrip';

interface KioskEntranceProps {
  onEnter: () => void;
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
export function KioskEntrance({ onEnter }: KioskEntranceProps) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715]">
      {/* Minimal Top Bar */}
      <header className="border-b border-[#D6D0C4] bg-[#F4F1EA]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
          <span className="font-editorial text-2xl leading-none text-[#181715]">
            KOMA <span className="italic">Booth</span>
          </span>
          <button
            type="button"
            onClick={onEnter}
            className="tactile-btn inline-flex min-h-[38px] items-center gap-2 rounded-[3px] border border-[#181715] bg-[#181715] px-4 text-xs font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
          >
            <span>Open Booth</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-10 px-6 py-12 sm:py-16 lg:flex-row lg:gap-16 lg:px-8 lg:py-20">
        <div className="flex max-w-lg flex-col items-center text-center lg:items-start lg:text-left">
          <div className="mb-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full bg-[#D9381E]"
            />
            <span>Analog Digital Self-Portrait Kiosk</span>
          </div>

          <h1 className="font-editorial text-[62px] leading-[0.92] font-normal tracking-tight text-[#181715] sm:text-[78px] lg:text-[88px]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p className="mt-5 text-[15px] leading-relaxed text-[#57534C] sm:text-base">
            An editorial photo booth built right inside your browser. Choose
            from classic studio cardstock or seasonal editions, preview live on
            camera, and develop crisp photo strips plus 1.5-second live motion
            prints—processed 100% locally on your device.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onEnter}
              className="tactile-btn inline-flex min-h-[50px] items-center justify-center gap-3 rounded-[3px] border border-[#181715] bg-[#181715] px-8 py-3.5 text-sm font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <span>Choose Your Photocard</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <a
              href="#story"
              className="inline-flex min-h-[50px] items-center justify-center rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA] px-6 text-sm font-medium text-[#181715] transition-colors hover:border-[#181715]"
            >
              Read Our Story
            </a>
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
      <section className="border-t border-[#D6D0C4] bg-[#F4F1EA] py-14 sm:py-20">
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

      {/* Quiet Footer Stamp */}
      <footer className="border-t border-[#D6D0C4] bg-[#EAE5DA]/50 px-5 py-5 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57534C]">
          KOMA BOOTH · Browser-native · Zero cloud uploads · Desktop &amp; Mobile
        </p>
      </footer>
    </div>
  );
}
