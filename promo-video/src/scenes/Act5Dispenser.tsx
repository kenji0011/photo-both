import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getEffectiveLayout } from '../../../src/lib/layouts';
import type { PlacedSticker } from '../../../src/types/booth';
import { PhotocardRender } from '../components/PhotocardRender';
import {
  ArchivalBackdrop,
  DispenserSlotHood,
  EditorialPill,
  EditorialReveal,
  FONT_SERIF,
  TOKENS,
} from '../components/StudioPrimitives';

const DISPENSE_PHOTOS = [
  'sample/pose-1.jpg',
  'sample/pose-2.jpg',
  'sample/pose-3.jpg',
  'sample/pose-4.jpg',
];

const SIGNATURE_STICKERS: PlacedSticker[] = [
  { id: 's1', stickerId: 'ribbon-bow', x: 0.84, y: 0.095, scale: 0.85, rotation: 11 },
  { id: 's2', stickerId: 'sparkle-star', x: 0.14, y: 0.48, scale: 0.72, rotation: -8 },
  { id: 's3', stickerId: 'gold-star', x: 0.86, y: 0.79, scale: 0.68, rotation: 14 },
];

const FEED_START = 14; // global f842 (matches audio dispenser start)
const FEED_END = 126; // global f954 (matches audio release tap)

/**
 * Act 5 — Mechanical Print Dispenser Slot Drop (13.80s – 16.80s · 180 frames · 5 beats)
 * KOMA Booth's matte obsidian printer slot physically feeds a finished Cinema Ticket
 * 4-Cut photocard with stickers and quartz date stamp straight onto the archival desk.
 */
export const Act5Dispenser: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const hoodSpring = spring({
    frame,
    fps,
    config: { damping: 24, stiffness: 160 },
  });
  const hoodY = interpolate(hoodSpring, [0, 1], [-40, 0]);

  // Stepped thermal-roller feed progress matching the 3-wave dispenser motor audio
  const rawProgress = interpolate(frame, [FEED_START, FEED_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Gentle mechanical stepper cadence layered onto monotonic forward advance
  const rollerWave =
    rawProgress > 0 && rawProgress < 1
      ? Math.sin(rawProgress * Math.PI * 6) * 0.012
      : 0;
  const feedProgress = Math.max(0, Math.min(1, rawProgress + rollerWave));
  const isFeeding = frame >= FEED_START && frame < FEED_END;

  // Release lift after strip exits the dispenser slot (f126+)
  const releaseSpring = spring({
    frame: Math.max(0, frame - FEED_END),
    fps,
    config: { damping: 20, stiffness: 130 },
  });
  const releaseY = interpolate(releaseSpring, [0, 1], [0, 22]);
  const releaseRotate = interpolate(releaseSpring, [0, 1], [0, -1.5]);

  // Exact Cinema Ticket effective layout geometry clamped cleanly to 840px height
  const cinemaGeom = getEffectiveLayout('strip-4', 'edition-cinema');
  const cardHeight = 840;
  const cardWidth = Math.round((cardHeight * cinemaGeom.canvasWidth) / cinemaGeom.canvasHeight);
  const cardTranslateY = interpolate(feedProgress, [0, 1], [-cardHeight - 16, 0]);

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="paper" />

      {/* Mechanical Photo Dispenser Hood (Layer z-20 in front of emerging card) */}
      <div
        style={{
          position: 'absolute',
          top: 204,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          zIndex: 20,
          transform: `translate3d(0, ${hoodY}px, 0)`,
          opacity: hoodSpring,
        }}
      >
        <DispenserSlotHood width={440} slotWidth={326} active={isFeeding} />
      </div>

      {/* Clipped Paper Emergence Bay Flush Beneath Dispenser Slot Lip */}
      <div
        style={{
          position: 'absolute',
          top: 288,
          left: 0,
          right: 0,
          height: 915,
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          paddingTop: 4,
          zIndex: 10,
        }}
      >
        <div
          style={{
            transform: `translate3d(0, ${cardTranslateY + releaseY}px, 0) rotate(${releaseRotate}deg)`,
            transformOrigin: 'top center',
          }}
        >
          <PhotocardRender
            layoutId="strip-4"
            finishId="edition-cinema"
            photoPaths={DISPENSE_PHOTOS}
            frameFilters={['raw', 'kodak-gold', 'seoul-soft', 'kodak-gold']}
            caption="WEEKEND ARCHIVE"
            showDateStamp
            dateStyle="quartz"
            showFrameNumbers
            stickers={SIGNATURE_STICKERS}
            width={cardWidth}
            maxHeight={cardHeight}
            scale={1}
          />
        </div>
      </div>

      {/* Export Capabilities Reveal Beneath Printed Strip (safely above Reels caption) */}
      <div
        style={{
          position: 'absolute',
          top: 1246,
          left: 96,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <EditorialReveal delay={110} duration={20} yOffset={34}>
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SERIF,
              fontSize: 64,
              fontWeight: 400,
              lineHeight: 1.02,
              letterSpacing: '-0.025em',
              color: TOKENS.ink,
              textAlign: 'center',
            }}
          >
            <span style={{ fontStyle: 'italic' }}>Print-ready</span> in seconds.
          </h2>
        </EditorialReveal>

        <EditorialReveal delay={122} duration={20} yOffset={24}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
            }}
          >
            <EditorialPill variant="light">High-Res PNG</EditorialPill>
            <EditorialPill variant="light">Moving GIF</EditorialPill>
            <EditorialPill variant="light">Story Video</EditorialPill>
          </div>
        </EditorialReveal>
      </div>
    </AbsoluteFill>
  );
};
