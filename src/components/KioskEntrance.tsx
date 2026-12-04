import { ArrowRight } from 'lucide-react';
import { HeritageShowcase } from './HeritageShowcase';
import { HoverTip } from './HoverTip';
import { Reveal } from './Reveal';
import { RitualPolaroids } from './RitualPolaroids';
import { SampleStrip } from './SampleStrip';

interface KioskEntranceProps {
  onEnter: () => void;
}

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
                className="group tactile-btn inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#181715] bg-[#181715] px-5 py-3 text-[13px] font-medium tracking-wide text-[#F4F1EA] hover:bg-[#262421] cursor-pointer sm:min-h-[50px] sm:gap-3 sm:px-7 sm:text-sm"
              >
                <span>Choose Your Photocard</span>
                <ArrowRight
                  className="h-4 w-4 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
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
        className="border-t border-[#D6D0C4] bg-[#EAE5DA]/75 py-16 sm:py-22"
      >
        <Reveal>
          <HeritageShowcase />
        </Reveal>
      </section>

      {/* The 3-Step Studio Ritual (Interactive Polaroid Prints) */}
      <section
        id="ritual"
        className="border-t border-[#D6D0C4] bg-[#F4F1EA] py-16 sm:py-24"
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

      {/* Minimalist Monolithic Wordmark Footer Aligned to Content Column */}
      <footer className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]">
        <Reveal className="mx-auto w-full max-w-5xl px-6 pt-10 pb-6 sm:pt-14 sm:pb-8 lg:px-8">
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
        </Reveal>
      </footer>
    </div>
  );
}
