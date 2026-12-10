import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { PhotocardRender } from '../components/PhotocardRender';
import {
  ArchivalBackdrop,
  EditorialReveal,
  FONT_MONO,
  FONT_SERIF,
  TOKENS,
} from '../components/StudioPrimitives';
import { resolveSampleSrc } from '../sampleAssets';

const DUO_PHOTOS = [
  'sample/duo-you-1.jpg',
  'sample/duo-friend-1.jpg',
  'sample/duo-you-2.jpg',
  'sample/duo-friend-2.jpg',
];

const SNAP_LOCAL_FRAME = 72; // global f756 (exact stereo SLR pair cue)

/**
 * Act 4 — Duo Booth Split (11.40s – 13.80s · 144 frames · 4 beats)
 * Dual darkroom live frames (YOU & FRIEND) flash together in stereo and resolve
 * into an authentic KOMA Booth 2×2 35mm Contact Sheet grid card.
 */
export const Act4Duo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isPostSnap = frame >= SNAP_LOCAL_FRAME;
  const splitZoom = interpolate(frame, [0, SNAP_LOCAL_FRAME], [1.01, 1.055], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Crisp stereo strobe flash on exact snap frame
  const flashDt = frame - SNAP_LOCAL_FRAME;
  const flashOpacity =
    flashDt >= 0 && flashDt < 14
      ? Math.pow(1 - flashDt / 14, 2.2) * 0.96
      : 0;

  // 2×2 Contact Sheet reveal spring
  const cardSpring = spring({
    frame: Math.max(0, frame - SNAP_LOCAL_FRAME),
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });
  const cardScale = interpolate(cardSpring, [0, 1], [0.92, 1.0]);
  const cardRotate = interpolate(cardSpring, [0, 1], [-3.2, -1.2]);

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="darkroom" />

      {/* Top Editorial Header (strictly in safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: 212,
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
              color: TOKENS.lightMuted,
              textTransform: 'uppercase',
            }}
          >
            DUO BOOTH · LIVE PEER-TO-PEER
          </div>
        </EditorialReveal>

        <EditorialReveal delay={4} duration={20} yOffset={42} style={{ marginTop: 12 }}>
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SERIF,
              fontSize: 78,
              fontWeight: 400,
              lineHeight: 0.98,
              letterSpacing: '-0.025em',
              color: TOKENS.lightInk,
            }}
          >
            Shoot together, <span style={{ fontStyle: 'italic' }}>miles apart.</span>
          </h2>
        </EditorialReveal>
      </div>

      {/* Stage Area (Split Viewfinder -> Developed 2×2 Contact Sheet Grid) */}
      <div
        style={{
          position: 'absolute',
          top: 432,
          left: 96,
          width: 888,
          height: 920,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {!isPostSnap ? (
          <div
            style={{
              width: '100%',
              height: 820,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 18,
            }}
          >
            {[
              { label: 'YOU · CAM 01', src: 'sample/duo-you-2.jpg', pos: '50% 42%' },
              { label: 'FRIEND · CAM 02', src: 'sample/duo-friend-1.jpg', pos: '50% 28%' },
            ].map((pane, idx) => {
              const enter = spring({
                frame: Math.max(0, frame - idx * 5),
                fps,
                config: { damping: 22, stiffness: 150 },
              });
              const yOff = interpolate(enter, [0, 1], [34, 0]);
              return (
                <div
                  key={pane.label}
                  style={{
                    position: 'relative',
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: '1.5px solid rgba(244,241,234,0.2)',
                    backgroundColor: '#0E0D0C',
                    transform: `translate3d(0, ${yOff}px, 0)`,
                    opacity: enter,
                    boxShadow: '0 22px 44px -16px rgba(0,0,0,0.75)',
                  }}
                >
                  <img
                    src={resolveSampleSrc(pane.src)}
                    alt={pane.label}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: pane.pos,
                      transform: `scale(${splitZoom})`,
                      filter: 'contrast(1.06) saturate(1.08) sepia(0.1)',
                    }}
                  />
                  {/* Corner focus ticks */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 20,
                      left: 20,
                      width: 24,
                      height: 24,
                      borderTop: '2px solid rgba(244,241,234,0.65)',
                      borderLeft: '2px solid rgba(244,241,234,0.65)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 20,
                      right: 20,
                      width: 24,
                      height: 24,
                      borderBottom: '2px solid rgba(244,241,234,0.65)',
                      borderRight: '2px solid rgba(244,241,234,0.65)',
                    }}
                  />
                  {/* Minimal archival badge */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 24,
                      left: 22,
                      borderRadius: 999,
                      backgroundColor: 'rgba(22,21,19,0.78)',
                      border: '1px solid rgba(244,241,234,0.22)',
                      padding: '8px 18px',
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 500,
                      letterSpacing: '0.12em',
                      color: TOKENS.lightInk,
                    }}
                  >
                    {pane.label}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              transform: `scale(${cardScale}) rotate(${cardRotate}deg)`,
              opacity: cardSpring,
            }}
          >
            <PhotocardRender
              layoutId="grid-2x2"
              finishId="olive-contact"
              photoPaths={DUO_PHOTOS}
              photoFocusY={[0.04, 0.28, 0.44, 0.34]}
              filterId="kodak-gold"
              applyFilterToAll
              caption="SEOUL ↔ TOKYO"
              showDateStamp
              dateStyle="quartz"
              showFrameNumbers
              width={690}
              scale={0.85}
            />
          </div>
        )}
      </div>

      {/* Bottom Quiet Metadata */}
      <div
        style={{
          position: 'absolute',
          top: 1446,
          left: 96,
          right: 96,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '0.16em',
            color: TOKENS.lightMuted,
            textTransform: 'uppercase',
          }}
        >
          {isPostSnap
            ? '2×2 CONTACT SHEET · SYNCED IN REAL TIME'
            : 'SHARE A ROOM CODE · SNAP TOGETHER ON ONE CARD'}
        </div>
      </div>

      {/* Synchronized Stereo Strobe Flash */}
      {flashOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: '#FAF9F6',
            opacity: flashOpacity,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
