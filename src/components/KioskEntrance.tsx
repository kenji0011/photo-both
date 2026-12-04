import { ArrowRight } from 'lucide-react';
import { SampleStrip } from './SampleStrip';

interface KioskEntranceProps {
  onEnter: () => void;
}

/**
 * State 1: Uncluttered Editorial Kiosk Cover.
 * Pure warm archival paper, bold editorial title, single CTA, pinned sample strip,
 * and one quiet monospace privacy footer stamp.
 */
export function KioskEntrance({ onEnter }: KioskEntranceProps) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between bg-[#F4F1EA] text-[#181715]">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 px-6 py-8 sm:gap-10 lg:flex-row lg:justify-between lg:gap-16 lg:px-14">
        {/* Left / Top: Calm Editorial Brand Composition */}
        <section className="flex max-w-md flex-col items-center text-center lg:items-start lg:text-left">
          <div className="mb-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#6E6A63]">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full bg-[#D9381E]"
            />
            <span>STUDIO 04</span>
          </div>

          <h1 className="font-editorial text-[64px] leading-[0.9] font-normal tracking-tight text-[#181715] sm:text-[80px] lg:text-[92px]">
            KOMA <span className="italic">Booth</span>
          </h1>

          <p className="mt-5 max-w-sm font-mono text-xs leading-relaxed tracking-wide text-[#6E6A63] sm:text-[13px]">
            Four frames &amp; live motion strips. Processed locally on your device.
          </p>

          <button
            type="button"
            onClick={onEnter}
            className="tactile-btn mt-8 inline-flex min-h-[48px] items-center justify-center gap-3 rounded-[3px] border border-[#181715] bg-[#181715] px-8 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
          >
            <span>STEP INSIDE</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </section>

        {/* Right / Bottom: Pinned Sample 4-Cut Strip */}
        <section className="flex flex-shrink-0 items-center justify-center">
          <SampleStrip />
        </section>
      </main>

      {/* Single Quiet Footer Stamp */}
      <footer className="border-t border-[#D6D0C4] px-5 py-3.5 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#6E6A63]">
          BROWSER-NATIVE · ZERO CLOUD UPLOADS · WEBCAM &amp; MOBILE
        </p>
      </footer>
    </div>
  );
}
