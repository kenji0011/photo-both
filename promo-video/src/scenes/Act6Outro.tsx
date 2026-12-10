import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PhotocardRender } from '../components/PhotocardRender';
import {
  ArchivalBackdrop,
  EditorialPill,
  EditorialReveal,
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  ScannableQrCard,
  TOKENS,
} from '../components/StudioPrimitives';
import { LIVE_DOMAIN, LIVE_URL } from '../timeline';

const OUTRO_PHOTOS = [
  'sample/pose-1.jpg',
  'sample/pose-2.jpg',
  'sample/pose-3.jpg',
  'sample/pose-4.jpg',
];

/**
 * Act 6 — Editorial End Card + Live Domain + Scannable QR Code (16.80s – 19.20s · 144 frames)
 * Calm archival breathing room featuring the KOMA Booth wordmark, genuine high-contrast
 * vector QR code for https://koma-booth.vercel.app, live domain pill, and flanking strips.
 */
export const Act6Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const qrSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 22, stiffness: 150 },
  });
  const qrY = interpolate(qrSpring, [0, 1], [28, 0]);
  const qrScale = interpolate(qrSpring, [0, 1], [0.95, 1.0]);

  const pillSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 22, stiffness: 150 },
  });
  const pillY = interpolate(pillSpring, [0, 1], [22, 0]);

  const decoSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 24, stiffness: 110 },
  });
  const decoY = interpolate(decoSpring, [0, 1], [70, 0]);

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="paper" />

      {/* Tasteful Flanking Miniature Collector Strips Anchoring the Lower Corners */}
      <div
        style={{
          position: 'absolute',
          left: 42,
          top: 1290,
          transform: `translate3d(0, ${decoY}px, 0) rotate(-11deg)`,
          opacity: decoSpring * 0.88,
          pointerEvents: 'none',
        }}
      >
        <PhotocardRender
          layoutId="strip-4"
          finishId="season-spring"
          photoPaths={OUTRO_PHOTOS}
          filterId="seoul-soft"
          applyFilterToAll
          width={186}
          scale={0.65}
          caption="SPRING"
        />
      </div>

      <div
        style={{
          position: 'absolute',
          right: 42,
          top: 1290,
          transform: `translate3d(0, ${decoY}px, 0) rotate(10deg)`,
          opacity: decoSpring * 0.88,
          pointerEvents: 'none',
        }}
      >
        <PhotocardRender
          layoutId="strip-4"
          finishId="obsidian"
          photoPaths={OUTRO_PHOTOS}
          filterId="ilford-bw"
          applyFilterToAll
          width={186}
          scale={0.65}
          caption="STUDIO 04"
        />
      </div>

      {/* Centered Safe-Zone Editorial Lockup */}
      <div
        style={{
          position: 'absolute',
          top: 268,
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
            STEP INSIDE THE STUDIO
          </div>
        </EditorialReveal>

        <EditorialReveal delay={3} duration={20} yOffset={54} style={{ marginTop: 14 }}>
          <h1
            style={{
              margin: 0,
              fontFamily: FONT_SERIF,
              fontSize: 124,
              fontWeight: 400,
              lineHeight: 0.94,
              letterSpacing: '-0.03em',
              color: TOKENS.ink,
            }}
          >
            KOMA <span style={{ fontStyle: 'italic' }}>Booth</span>
          </h1>
        </EditorialReveal>

        <EditorialReveal delay={10} duration={18} yOffset={22} style={{ marginTop: 18 }}>
          <p
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 30,
              fontWeight: 400,
              color: TOKENS.muted,
            }}
          >
            Free. Private. Browser-native.
          </p>
        </EditorialReveal>

        {/* Genuine High-Contrast Vector QR Code for https://koma-booth.vercel.app */}
        <div
          style={{
            marginTop: 52,
            transform: `translate3d(0, ${qrY}px, 0) scale(${qrScale})`,
            opacity: qrSpring,
          }}
        >
          <ScannableQrCard
            url={LIVE_URL}
            size={264}
            label="SCAN TO OPEN BOOTH"
          />
        </div>

        {/* Live Domain Solid Obsidian Pill */}
        <div
          style={{
            marginTop: 38,
            transform: `translate3d(0, ${pillY}px, 0)`,
            opacity: pillSpring,
          }}
        >
          <EditorialPill
            variant="dark"
            style={{
              padding: '20px 44px',
              fontSize: 30,
              fontWeight: 500,
              letterSpacing: '0.01em',
              boxShadow: '0 14px 30px -12px rgba(24,23,21,0.38)',
            }}
          >
            {/* Crisp minimal camera aperture outline icon */}
            <svg
              width={28}
              height={28}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
              <circle cx="12" cy="13" r="3" />
            </svg>
            <span>{LIVE_DOMAIN}</span>
          </EditorialPill>
        </div>

        {/* Quiet Bottom Studio Spec Line */}
        <EditorialReveal delay={24} duration={18} yOffset={14} style={{ marginTop: 32 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 500,
              letterSpacing: '0.15em',
              color: TOKENS.muted,
              textTransform: 'uppercase',
            }}
          >
            100% ON-DEVICE · NO SIGN-UP · WEBCAM &amp; MOBILE
          </div>
        </EditorialReveal>
      </div>
    </AbsoluteFill>
  );
};
