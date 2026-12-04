import { ArrowRight } from 'lucide-react';
import { SampleStrip } from './SampleStrip';

interface KioskEntranceProps {
  onEnter: () => void;
}

export function KioskEntrance({ onEnter }: KioskEntranceProps) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between bg-[#F4F1EA] text-[#181715]">
      {/* Subtle architectural top studio registration bar */}
      <header className="flex items-center justify-between border-b border-[#D6D0C4] px-5 py-3.5 sm:px-8">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#181715]">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full bg-[#D9381E]"
          />
          <span>NO. 04 · SELF-PORTRAIT KIOSK</span>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6E6A63] tabular-nums">
          35MM · LIVE BURST
        </span>
      </header>

      {/* Single-viewport centered editorial split stage */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-6 py-10 lg:flex-row lg:justify-between lg:gap-16 lg:px-12 lg:py-8">
        {/* Left / Top: Editorial Brand Title & Kiosk Entry */}
        <section className="flex max-w-lg flex-col items-center text-center lg:items-start lg:text-left">
          <div className="mb-4 inline-flex items-center gap-2 rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#6E6A63]">
            <span>ISO 400</span>
            <span className="text-[#D6D0C4]">/</span>
            <span>LOCAL DARKROOM</span>
          </div>

          <h1 className="font-editorial text-6xl leading-[0.94] font-normal tracking-tight text-[#181715] sm:text-7xl lg:text-[84px]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p className="mt-4 max-w-md font-mono text-xs leading-relaxed tracking-wide text-[#6E6A63] sm:text-[13px]">
            Four frames. Processed locally on your device.
          </p>

          {/* Compact tactile hardware specification strip */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-y border-[#D6D0C4] py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63] lg:justify-start">
            <span>4 LAYOUTS</span>
            <span aria-hidden="true">·</span>
            <span>5 FILM STOCKS</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#181715]">1.5S LIVE MOTION GIF &amp; STORY</span>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:items-center">
            <button
              type="button"
              onClick={onEnter}
              className="tactile-btn inline-flex items-center justify-center gap-3 rounded-[3px] border border-[#181715] bg-[#181715] px-7 py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
            >
              <span>STEP INSIDE</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </section>

        {/* Right / Bottom: Interactive pinned sample 4-cut strip */}
        <section className="flex flex-shrink-0 items-center justify-center pt-2 lg:pt-0">
          <SampleStrip />
        </section>
      </main>

      {/* Monospace privacy & device footer stamp */}
      <footer className="border-t border-[#D6D0C4] px-5 py-3.5 text-center sm:px-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#6E6A63] sm:text-[11px]">
          BROWSER-NATIVE · ZERO CLOUD UPLOADS · WEBCAM &amp; MOBILE
        </p>
      </footer>
    </div>
  );
}
