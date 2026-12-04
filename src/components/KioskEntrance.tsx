import { ArrowRight } from 'lucide-react';
import { HoverTip } from './HoverTip';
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
                className="tactile-btn inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-5 py-3 text-[13px] font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[50px] sm:gap-3 sm:px-7 sm:text-sm"
              >
                <span>Choose Your Photocard</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
              </button>
            </HoverTip>

            <HoverTip text="Learn about KOMA Booth's analog inspiration and how it works">
              <a
                href="#story"
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-5 text-[13px] font-medium text-[#181715] transition-colors hover:border-[#181715] sm:min-h-[50px] sm:px-6 sm:text-sm"
              >
                Read Our Story
              </a>
            </HoverTip>
          </div>
        </div>

        <div className="flex flex-shrink-0 flex-col items-center">
          <SampleStrip />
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
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full border border-[#181715] bg-[#181715] px-6 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:self-auto"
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

      {/* Minimalist Monolithic Wordmark Footer Aligned to Content Column */}
      <footer className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]">
        <div className="mx-auto w-full max-w-5xl px-6 pt-10 pb-6 sm:pt-14 sm:pb-8 lg:px-8">
          <svg
            viewBox="0 0 980 204"
            role="img"
            aria-label="KOMA Booth"
            className="block h-auto w-full select-none"
          >
            <text
              x="490"
              y="170"
              textAnchor="middle"
              fill="#F4F1EA"
              fontFamily="'Instrument Serif', Georgia, serif"
              fontSize="200"
              letterSpacing="1"
            >
              KOMA <tspan fontStyle="italic">Booth</tspan>
            </text>
          </svg>

          <div className="mt-6 border-t border-[#F4F1EA]/12 pt-4 sm:mt-8">
            <p className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
              © {new Date().getFullYear()} KOMA BOOTH
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
