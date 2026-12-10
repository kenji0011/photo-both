import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PhotocardRender } from '../components/PhotocardRender';
import {
  ArchivalBackdrop,
  EditorialReveal,
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  MatteTape,
  TOKENS,
} from '../components/StudioPrimitives';

const HERO_PHOTOS = [
  'sample/pose-1.jpg',
  'sample/pose-2.jpg',
  'sample/pose-3.jpg',
  'sample/pose-4.jpg',
];

/**
 * Act 1 — Archival Kiosk Entrance (0.00s – 2.40s · 144 frames · Bar 1)
 * Bright archival paper #F4F1EA, Newsreader serif title, matte-taped Seoul White 4-Cut strip,
 * exiting cleanly via a crisp darkroom shutter curtain into Act 2.
 */
export const Act1Entrance: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Tactile cotton-cardstock settle spring (high damping, zero cartoonish bounce)
  const stripEnter = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 22, stiffness: 110, mass: 1 },
  });
  const bgStripEnter = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 24, stiffness: 95, mass: 1.1 },
  });

  const stripY = interpolate(stripEnter, [0, 1], [68, 0]);
  const stripRotate = interpolate(stripEnter, [0, 1], [-5.2, -2.1]);
  const stripFloat = Math.sin(frame * 0.045) * 3;

  const bgStripX = interpolate(bgStripEnter, [0, 1], [42, 138]);
  const bgStripY = interpolate(bgStripEnter, [0, 1], [85, 36]);
  const bgStripRotate = interpolate(bgStripEnter, [0, 1], [2, 6.2]);

  // Crisp darkroom shutter curtain wipe at tail of Act 1 (f132–144)
  const curtainProgress = interpolate(frame, [132, 144], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const curtainEase = 1 - Math.pow(1 - curtainProgress, 3);

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="paper" />

      {/* Header Editorial Copy (strictly within Instagram Reels safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: 218,
          left: 96,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <EditorialReveal delay={0} duration={18} yOffset={18}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 17,
              fontWeight: 500,
              letterSpacing: '0.18em',
              color: TOKENS.muted,
              textTransform: 'uppercase',
            }}
          >
            EDITORIAL ANALOG PHOTO KIOSK
          </div>
        </EditorialReveal>

        <EditorialReveal delay={4} duration={24} yOffset={62} style={{ marginTop: 18 }}>
          <h1
            style={{
              margin: 0,
              fontFamily: FONT_SERIF,
              fontSize: 122,
              fontWeight: 400,
              lineHeight: 0.94,
              letterSpacing: '-0.03em',
              color: TOKENS.ink,
            }}
          >
            KOMA <span style={{ fontStyle: 'italic' }}>Booth</span>
          </h1>
        </EditorialReveal>

        <EditorialReveal delay={12} duration={22} yOffset={28} style={{ marginTop: 22 }}>
          <p
            style={{
              margin: 0,
              maxWidth: 680,
              fontFamily: FONT_SANS,
              fontSize: 30,
              fontWeight: 400,
              lineHeight: 1.38,
              color: TOKENS.muted,
            }}
          >
            Your own photo booth, right on your screen.
          </p>
        </EditorialReveal>
      </div>

      {/* Hero Centerpiece: Matte-taped Seoul White 4-Cut + archival depth card */}
      <div
        style={{
          position: 'absolute',
          top: 565,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }}
      >
        {/* Secondary Archival Cream card tucked gently behind for editorial depth */}
        <div
          style={{
            position: 'absolute',
            transform: `translate3d(${bgStripX}px, ${bgStripY}px, 0) rotate(${bgStripRotate}deg)`,
            opacity: bgStripEnter * 0.78,
          }}
        >
          <PhotocardRender
            layoutId="strip-4"
            finishId="edition-cafe"
            photoPaths={HERO_PHOTOS}
            filterId="kodak-gold"
            applyFilterToAll
            width={254}
            scale={0.75}
            caption="TABLE 04"
          />
        </div>

        {/* Primary Hero Seoul White Strip pinned with matte masking tape */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `translate3d(-34px, ${stripY + stripFloat}px, 0) rotate(${stripRotate}deg)`,
            opacity: stripEnter,
          }}
        >
          <MatteTape
            width={136}
            height={34}
            rotateDeg={1.8}
            style={{ position: 'relative', zIndex: 5, marginBottom: -16 }}
          />
          <PhotocardRender
            layoutId="strip-4"
            finishId="seoul-white"
            photoPaths={HERO_PHOTOS}
            frameFilters={['raw', 'kodak-gold', 'seoul-soft', 'kodak-gold']}
            width={284}
            scale={1}
            caption="SEOUL · 2026"
            showDateStamp
            dateStyle="quartz"
            showFrameNumbers
          />
        </div>
      </div>

      {/* Bottom Quiet Archival Metadata (above Reels caption zone) */}
      <div
        style={{
          position: 'absolute',
          top: 1515,
          left: 96,
          right: 96,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <EditorialReveal delay={20} duration={20} yOffset={16}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 500,
              letterSpacing: '0.16em',
              color: TOKENS.muted,
              textTransform: 'uppercase',
            }}
          >
            BROWSER-NATIVE · ZERO CLOUD UPLOADS · WEBCAM &amp; MOBILE
          </div>
        </EditorialReveal>
      </div>

      {/* Crisp Darkroom Curtain Wipe Into Act 2 */}
      {curtainProgress > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: TOKENS.chassis,
            transform: `translate3d(0, ${(1 - curtainEase) * 100}%, 0)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
