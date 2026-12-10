import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PAPER_FINISHES } from '../../../src/lib/finishes';
import type { FilterId, PaperFinishId } from '../../../src/types/booth';
import { PhotocardRender } from '../components/PhotocardRender';
import {
  ArchivalBackdrop,
  EditorialReveal,
  FONT_MONO,
  FONT_SERIF,
  TOKENS,
} from '../components/StudioPrimitives';
import { FRAMES_PER_BEAT } from '../timeline';

interface FeaturedTheme {
  finishId: PaperFinishId;
  editionIndex: string;
  filterId: FilterId;
  caption: string;
}

const FEATURED_THEMES: FeaturedTheme[] = [
  { finishId: 'seoul-white', editionIndex: '01 / 19', filterId: 'raw', caption: 'SEOUL STUDIO' },
  { finishId: 'edition-cinema', editionIndex: '10 / 19', filterId: 'kodak-gold', caption: 'LATE SHOW' },
  { finishId: 'edition-cafe', editionIndex: '12 / 19', filterId: 'seoul-soft', caption: 'TABLE 04' },
  { finishId: 'edition-valentine', editionIndex: '13 / 19', filterId: 'peach-milk', caption: 'WITH LOVE' },
  { finishId: 'edition-y2k', editionIndex: '14 / 19', filterId: 'y2k-digicam', caption: 'DSC_2004' },
  { finishId: 'season-spring', editionIndex: '18 / 19', filterId: 'seoul-soft', caption: 'KYOTO BLOOM' },
  { finishId: 'edition-midnight', editionIndex: '11 / 19', filterId: 'cinestill-800t', caption: 'MIDNIGHT 400' },
];

const SHOWCASE_PHOTOS = [
  'sample/pose-1.jpg',
  'sample/pose-2.jpg',
  'sample/pose-3.jpg',
  'sample/pose-4.jpg',
];

/**
 * Act 3 — 19 Studio & Collector Frames Showcase (7.20s – 11.40s · 252 frames · 7 beats)
 * Every beat (36 frames) flips the hero photocard on the warm stone light table
 * through KOMA Booth's iconic studio & collector editions with flanking tactile depth.
 */
export const Act3Frames: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const themeIdx = Math.min(
    FEATURED_THEMES.length - 1,
    Math.floor(frame / FRAMES_PER_BEAT),
  );
  const beatLocalFrame = frame - themeIdx * FRAMES_PER_BEAT;

  const current = FEATURED_THEMES[themeIdx];
  const prev =
    FEATURED_THEMES[(themeIdx - 1 + FEATURED_THEMES.length) % FEATURED_THEMES.length];
  const next = FEATURED_THEMES[(themeIdx + 1) % FEATURED_THEMES.length];
  const finishMeta = PAPER_FINISHES[current.finishId];

  // Crisp tactile cardstock settle on every beat flip
  const flipSpring = spring({
    frame: beatLocalFrame,
    fps,
    config: { damping: 20, stiffness: 220, mass: 0.75 },
  });

  const targetTilt = themeIdx % 2 === 0 ? -1.4 : 1.4;
  const heroScale = interpolate(flipSpring, [0, 1], [0.955, 1.0]);
  const heroY = interpolate(flipSpring, [0, 1], [18, 0]);
  const heroRotate = interpolate(flipSpring, [0, 1], [targetTilt * 2.1, targetTilt]);

  const sideDrift = interpolate(beatLocalFrame, [0, FRAMES_PER_BEAT], [0, 10]);

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="stone" />

      {/* Top Editorial Header */}
      <div
        style={{
          position: 'absolute',
          top: 204,
          left: 96,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <EditorialReveal delay={0} duration={16} yOffset={16}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 500,
              letterSpacing: '0.18em',
              color: TOKENS.muted,
              textTransform: 'uppercase',
            }}
          >
            STUDIO CLASSICS &amp; COLLECTOR EDITIONS
          </div>
        </EditorialReveal>

        <EditorialReveal delay={3} duration={20} yOffset={42} style={{ marginTop: 12 }}>
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SERIF,
              fontSize: 80,
              fontWeight: 400,
              lineHeight: 0.98,
              letterSpacing: '-0.025em',
              color: TOKENS.ink,
            }}
          >
            19 <span style={{ fontStyle: 'italic' }}>tactile</span> photocards.
          </h2>
        </EditorialReveal>
      </div>

      {/* Studio Light-Table Card Stack (Height-Normalized Hero + Flanking Depth Cards) */}
      <div
        style={{
          position: 'absolute',
          top: 396,
          left: 0,
          right: 0,
          height: 868,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Left Flanking Collector Card */}
        <div
          style={{
            position: 'absolute',
            transform: `translate3d(${-310 - sideDrift * 0.4}px, 28px, 0) rotate(-7.5deg) scale(0.84)`,
            opacity: 0.64,
          }}
        >
          <PhotocardRender
            layoutId="strip-4"
            finishId={prev.finishId}
            photoPaths={SHOWCASE_PHOTOS}
            filterId={prev.filterId}
            applyFilterToAll
            caption={prev.caption}
            width={276}
            maxHeight={760}
            scale={0.75}
          />
        </div>

        {/* Right Flanking Collector Card */}
        <div
          style={{
            position: 'absolute',
            transform: `translate3d(${310 + sideDrift * 0.4}px, 28px, 0) rotate(7.5deg) scale(0.84)`,
            opacity: 0.64,
          }}
        >
          <PhotocardRender
            layoutId="strip-4"
            finishId={next.finishId}
            photoPaths={SHOWCASE_PHOTOS}
            filterId={next.filterId}
            applyFilterToAll
            caption={next.caption}
            width={276}
            maxHeight={760}
            scale={0.75}
          />
        </div>

        {/* Center Hero Collector Card */}
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            transform: `translate3d(0, ${heroY}px, 0) rotate(${heroRotate}deg) scale(${heroScale})`,
          }}
        >
          <PhotocardRender
            layoutId="strip-4"
            finishId={current.finishId}
            photoPaths={SHOWCASE_PHOTOS}
            filterId={current.filterId}
            applyFilterToAll
            caption={current.caption}
            width={284}
            maxHeight={820}
            scale={1}
            showDateStamp
            dateStyle="quartz"
            showFrameNumbers
          />
        </div>
      </div>

      {/* Live Edition Readout Strip (clean breathing room below hero card & above Reels UI) */}
      <div
        style={{
          position: 'absolute',
          top: 1320,
          left: 96,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 18,
            borderRadius: 999,
            border: `1.5px solid ${TOKENS.hairlineStrong}`,
            backgroundColor: TOKENS.paper,
            padding: '14px 30px',
            boxShadow: '0 8px 20px -12px rgba(24,23,21,0.22)',
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              backgroundColor: finishMeta.accentHex,
              border: `1.5px solid ${TOKENS.hairlineStrong}`,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: FONT_SERIF,
              fontSize: 38,
              lineHeight: 1,
              color: TOKENS.ink,
            }}
          >
            {finishMeta.label}
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 500,
              color: TOKENS.muted,
              letterSpacing: '0.1em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {current.editionIndex}
          </span>
        </div>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '0.14em',
            color: TOKENS.muted,
            textTransform: 'uppercase',
          }}
        >
          5 LAYOUTS · 10 FILM STOCKS · 50+ STICKERS
        </div>
      </div>
    </AbsoluteFill>
  );
};
