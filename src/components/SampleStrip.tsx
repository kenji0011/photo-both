import { useEffect, useState } from 'react';
import { PAPER_FINISHES } from '../lib/finishes';
import type { PaperFinishId } from '../types/booth';

const SAMPLE_FINISHES: PaperFinishId[] = [
  'seoul-white',
  'archival-cream',
  'olive-contact',
  'obsidian',
];

interface SampleFrameData {
  code: string;
  poseOffset: number;
  headTilt: number;
  handRaised: boolean;
  handWave: boolean;
  toneBg: string;
  toneFg: string;
}

const SAMPLE_FRAMES: SampleFrameData[] = [
  {
    code: '01A',
    poseOffset: 0,
    headTilt: -3,
    handRaised: false,
    handWave: false,
    toneBg: '#D8D2C5',
    toneFg: '#282521',
  },
  {
    code: '02A',
    poseOffset: -4,
    headTilt: 5,
    handRaised: true,
    handWave: false,
    toneBg: '#CFC8BA',
    toneFg: '#24211E',
  },
  {
    code: '03A',
    poseOffset: 3,
    headTilt: -6,
    handRaised: false,
    handWave: true,
    toneBg: '#D6CFC1',
    toneFg: '#26231F',
  },
  {
    code: '04A',
    poseOffset: -1,
    headTilt: 2,
    handRaised: true,
    handWave: true,
    toneBg: '#CBC4B5',
    toneFg: '#1F1D1A',
  },
];

/**
 * Tactile, slightly tilted archival 4-cut sample strip pinned with translucent matte tape.
 * Clicking cycles paper finishes and toggles subtle simulated 1.5s Live Burst micro-motion.
 */
export function SampleStrip() {
  const [finishIdx, setFinishIdx] = useState(0);
  const [livePhase, setLivePhase] = useState(0);

  const finishId = SAMPLE_FINISHES[finishIdx];
  const finish = PAPER_FINISHES[finishId];

  // Gentle simulated 1.5s Live Photo micro-motion loop on the sample silhouettes
  useEffect(() => {
    const id = window.setInterval(() => {
      setLivePhase((p) => (p + 1) % 6);
    }, 320);
    return () => window.clearInterval(id);
  }, []);

  const cycleFinish = () => {
    setFinishIdx((i) => (i + 1) % SAMPLE_FINISHES.length);
  };

  // Smooth subtle breathing sway (-1 to +1)
  const motionDelta = livePhase === 5 ? 0 : Math.sin((livePhase / 5) * Math.PI * 2);

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Translucent matte masking tape pinned across top edge */}
      <div
        aria-hidden="true"
        className="matte-tape relative z-20 -mb-3 h-6 w-24 -rotate-2"
      />

      {/* Interactive tilted archival photo strip */}
      <button
        type="button"
        onClick={cycleFinish}
        title="Click to preview paper finishes"
        className="group relative z-10 w-[212px] sm:w-[232px] -rotate-2 rounded-[2px] p-3 pb-4 text-left transition-transform duration-300 ease-out hover:-rotate-1 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181715] strip-paper-lift cursor-pointer"
        style={{
          backgroundColor: finish.paperHex,
          color: finish.inkHex,
        }}
      >
        {/* Optional Olive Contact Sheet sprocket perforation detail */}
        {finish.hasSprockets && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-3 left-1 right-1 flex justify-between"
          >
            <div className="flex flex-col justify-between py-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <span
                  key={i}
                  className="block h-3 w-1.5 rounded-[1px] bg-[#121410]"
                />
              ))}
            </div>
            <div className="flex flex-col justify-between py-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <span
                  key={i}
                  className="block h-3 w-1.5 rounded-[1px] bg-[#121410]"
                />
              ))}
            </div>
          </div>
        )}

        <div className={finish.hasSprockets ? 'space-y-2 px-2' : 'space-y-2'}>
          {SAMPLE_FRAMES.map((frame, index) => {
            const tilt = frame.headTilt + motionDelta * (index % 2 === 0 ? 1.8 : -1.8);
            const shiftX = frame.poseOffset + motionDelta * 1.4;
            return (
              <div key={frame.code} className="relative">
                <div
                  className="relative aspect-[4/3] w-full overflow-hidden border"
                  style={{
                    backgroundColor: frame.toneBg,
                    borderColor: finish.photoBorderHex,
                  }}
                >
                  {/* Editorial monochrome/warm studio backdrop + abstract self-portrait silhouette */}
                  <svg
                    viewBox="0 0 160 120"
                    className="h-full w-full"
                    aria-hidden="true"
                  >
                    {/* Subtle studio softbox backdrop */}
                    <rect width="160" height="120" fill={frame.toneBg} />
                    <circle
                      cx="80"
                      cy="48"
                      r="56"
                      fill="#F4F1EA"
                      fillOpacity="0.34"
                    />
                    {/* Minimalist editorial subject silhouette */}
                    <g
                      transform={`translate(${shiftX.toFixed(1)}, 0)`}
                      fill={frame.toneFg}
                      fillOpacity="0.88"
                    >
                      {/* Shoulders / coat */}
                      <path d="M36 122 C38 88, 56 76, 80 76 C104 76, 122 88, 124 122 Z" />
                      {/* Head */}
                      <g transform={`rotate(${tilt.toFixed(1)} 80 54)`}>
                        <ellipse cx="80" cy="50" rx="18" ry="21" />
                        {/* Subtle hair silhouette */}
                        <path d="M61 48 C61 30, 74 26, 82 27 C95 28, 100 37, 99 50 C95 40, 88 37, 79 37 C70 37, 64 41, 61 48 Z" />
                      </g>
                      {/* Playful gesture accents */}
                      {frame.handRaised && (
                        <g
                          transform={`translate(0, ${(motionDelta * -1.8).toFixed(1)})`}
                        >
                          <path
                            d="M107 95 L118 68"
                            stroke={frame.toneFg}
                            strokeWidth="8"
                            strokeLinecap="round"
                          />
                          <circle cx="120" cy="63" r="5.5" />
                        </g>
                      )}
                      {frame.handWave && (
                        <g
                          transform={`translate(0, ${(motionDelta * 1.6).toFixed(1)})`}
                        >
                          <path
                            d="M52 96 L40 70"
                            stroke={frame.toneFg}
                            strokeWidth="8"
                            strokeLinecap="round"
                          />
                          <circle cx="38" cy="65" r="5.5" />
                        </g>
                      )}
                    </g>
                    {/* Fine archival viewfinder vignette border */}
                    <rect
                      x="0.5"
                      y="0.5"
                      width="159"
                      height="119"
                      fill="none"
                      stroke="#181715"
                      strokeOpacity="0.12"
                    />
                  </svg>

                  {/* Quartz orange analog date stamp on frame 4 */}
                  {index === 3 && (
                    <span
                      className="pointer-events-none absolute right-1.5 bottom-1 font-mono text-[9px] font-semibold tracking-wider tabular-nums"
                      style={{
                        color: finish.quartzDateHex,
                        textShadow: '0 1px 2px rgba(20,10,4,0.65)',
                      }}
                    >
                      &apos;26 12 04
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex justify-end">
                  <span
                    className="font-mono text-[8px] tracking-widest tabular-nums"
                    style={{ color: finish.mutedInkHex }}
                  >
                    {frame.code}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Strip footer */}
        <div
          className="mt-2.5 border-t pt-2 text-center"
          style={{
            borderColor: finish.isDark
              ? 'rgba(244,241,234,0.16)'
              : 'rgba(24,23,21,0.14)',
          }}
        >
          <p className="font-editorial text-lg italic leading-none">
            Koma Booth
          </p>
          <div className="mt-1 flex items-center justify-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.18em]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#D9381E]" />
            <span style={{ color: finish.mutedInkHex }}>
              SEOUL · 35MM LIVE
            </span>
          </div>
        </div>
      </button>

      {/* Subtle interactive hint below sample strip */}
      <div className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63]">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#D9381E] animate-rec-pulse" />
        <span>TAP STRIP · {finish.shortLabel}</span>
      </div>
    </div>
  );
}
