import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FILM_FILTERS } from '../../../src/lib/filters';
import type { FilterId } from '../../../src/types/booth';
import { resolveSampleSrc } from '../sampleAssets';
import {
  ArchivalBackdrop,
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  LeicaShutterButton,
  TOKENS,
} from '../components/StudioPrimitives';

interface ShotCue {
  localSnapFrame: number;
  photo: string;
  filterId: FilterId;
  code: string;
  cue: string;
}

const SHOT_CUES: ShotCue[] = [
  {
    localSnapFrame: 108, // global f252
    photo: 'sample/pose-1.jpg',
    filterId: 'raw',
    code: '01A',
    cue: 'Strike your first pose',
  },
  {
    localSnapFrame: 144, // global f288
    photo: 'sample/pose-2.jpg',
    filterId: 'kodak-gold',
    code: '02A',
    cue: 'Give a peace sign',
  },
  {
    localSnapFrame: 180, // global f324
    photo: 'sample/pose-3.jpg',
    filterId: 'seoul-soft',
    code: '03A',
    cue: 'Candid laugh',
  },
  {
    localSnapFrame: 216, // global f360
    photo: 'sample/pose-4.jpg',
    filterId: 'ilford-bw',
    code: '04A',
    cue: 'Final frame',
  },
];

const FILM_BAR: FilterId[] = ['raw', 'kodak-gold', 'seoul-soft', 'ilford-bw'];

/**
 * Act 2 — Darkroom Viewfinder & 4 Beat-Locked SLR Snaps (2.40s – 7.20s · 288 frames · Bars 2–3)
 * 3 · 2 · 1 wooden countdown -> 4 crisp snaps with real per-shot film stocks, strobe flash,
 * mechanical Leica shutter depression, and live contact-sheet thumbnails populating 01 -> 04.
 */
export const Act2Capture: React.FC = () => {
  const frame = useCurrentFrame();

  // Determine how many shots have been captured so far
  let capturedCount = 0;
  for (const s of SHOT_CUES) {
    if (frame >= s.localSnapFrame) capturedCount++;
  }

  // Active live camera frame & film stock currently previewed in the viewfinder
  const activeIdx = Math.min(SHOT_CUES.length - 1, capturedCount);
  // Hold the just-captured photo cleanly for 18 frames before moving to next pose
  let displayIdx = activeIdx;
  if (capturedCount > 0 && capturedCount < SHOT_CUES.length) {
    const prevSnap = SHOT_CUES[capturedCount - 1].localSnapFrame;
    if (frame - prevSnap < 16) {
      displayIdx = capturedCount - 1;
    }
  }
  const activeCue = SHOT_CUES[displayIdx];
  const activeFilter = FILM_FILTERS[activeCue.filterId];

  // Countdown digit during local frames 0..107 (beats 0, 1, 2)
  let countdownNum: number | null = null;
  let countdownBeatLocal = 0;
  if (frame < 36) {
    countdownNum = 3;
    countdownBeatLocal = frame;
  } else if (frame < 72) {
    countdownNum = 2;
    countdownBeatLocal = frame - 36;
  } else if (frame < 108) {
    countdownNum = 1;
    countdownBeatLocal = frame - 72;
  }

  // Studio strobe flash + Leica shutter plunger depression on each snap
  let flashOpacity = 0;
  let shutterPress = 0;
  for (const s of SHOT_CUES) {
    const dt = frame - s.localSnapFrame;
    if (dt >= 0 && dt < 15) {
      flashOpacity = Math.max(flashOpacity, Math.pow(1 - dt / 15, 2.2) * 0.96);
    }
    if (dt >= -3 && dt < 12) {
      const p = dt < 0 ? (dt + 3) / 3 : 1 - dt / 12;
      shutterPress = Math.max(shutterPress, Math.max(0, Math.min(1, p)));
    }
  }

  // Subtle living optical breathing in viewfinder
  const liveScale = 1.02 + Math.sin(frame * 0.035) * 0.012;

  // Countdown digit micro-scale entrance
  const cdScale = interpolate(countdownBeatLocal, [0, 8], [1.14, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cdOpacity = interpolate(countdownBeatLocal, [0, 4, 28, 35], [0, 1, 1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <ArchivalBackdrop variant="darkroom" showMarks={false} />

      {/* Top Darkroom Header Bar (inside Reels safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: 210,
          left: 96,
          right: 96,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontSize: 38,
            color: TOKENS.lightInk,
            letterSpacing: '-0.02em',
          }}
        >
          KOMA <span style={{ fontStyle: 'italic' }}>Booth</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              borderRadius: 999,
              border: '1.5px solid rgba(244,241,234,0.22)',
              backgroundColor: 'rgba(244,241,234,0.08)',
              padding: '8px 18px',
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 500,
              letterSpacing: '0.12em',
              color: TOKENS.lightInk,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {activeFilter.label}
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 19,
              fontWeight: 500,
              letterSpacing: '0.08em',
              color: TOKENS.lightMuted,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            0{capturedCount} / 04
          </div>
        </div>
      </div>

      {/* Main 4:3 Matte Darkroom Viewfinder */}
      <div
        style={{
          position: 'absolute',
          top: 294,
          left: 96,
          width: 888,
          height: 666,
          borderRadius: 8,
          overflow: 'hidden',
          border: '1.5px solid rgba(244,241,234,0.18)',
          backgroundColor: '#0E0D0C',
          boxShadow: '0 24px 48px -18px rgba(0,0,0,0.75)',
        }}
      >
        <img
          src={resolveSampleSrc(activeCue.photo)}
          alt={activeCue.cue}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${liveScale})`,
            filter: activeFilter.cssFilter,
          }}
        />

        {/* Optional authentic film color wash */}
        {activeFilter.previewTint && (
          <AbsoluteFill
            style={{
              backgroundColor: activeFilter.previewTint,
              mixBlendMode: 'soft-light',
            }}
          />
        )}

        {/* Crisp Optical Corner L-Brackets */}
        {[
          { top: 26, left: 26, bt: true, bl: true },
          { top: 26, right: 26, bt: true, br: true },
          { bottom: 26, left: 26, bb: true, bl: true },
          { bottom: 26, right: 26, bb: true, br: true },
        ].map((c, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              width: 34,
              height: 34,
              top: c.top,
              bottom: c.bottom,
              left: c.left,
              right: c.right,
              borderTop: c.bt ? '2px solid rgba(244,241,234,0.68)' : undefined,
              borderBottom: c.bb ? '2px solid rgba(244,241,234,0.68)' : undefined,
              borderLeft: c.bl ? '2px solid rgba(244,241,234,0.68)' : undefined,
              borderRight: c.br ? '2px solid rgba(244,241,234,0.68)' : undefined,
            }}
          />
        ))}

        {/* Top-left viewfinder frame stamp */}
        <div
          style={{
            position: 'absolute',
            top: 30,
            left: 72,
            fontFamily: FONT_MONO,
            fontSize: 15,
            fontWeight: 500,
            letterSpacing: '0.16em',
            color: 'rgba(244,241,234,0.88)',
            textShadow: '0 1px 6px rgba(0,0,0,0.65)',
          }}
        >
          FRAME {activeCue.code} · {activeFilter.label}
        </div>

        {/* Bottom-left live pose cue */}
        <div
          style={{
            position: 'absolute',
            bottom: 30,
            left: 72,
            borderRadius: 999,
            backgroundColor: 'rgba(22,21,19,0.72)',
            border: '1px solid rgba(244,241,234,0.18)',
            padding: '8px 18px',
            fontFamily: FONT_SANS,
            fontSize: 18,
            fontWeight: 500,
            color: TOKENS.lightInk,
          }}
        >
          {capturedCount === 4 ? 'All 4 frames captured' : activeCue.cue}
        </div>

        {/* Crisp Editorial Countdown Overlay (3 · 2 · 1) */}
        {countdownNum !== null && (
          <AbsoluteFill
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(18, 17, 15, 0.24)',
            }}
          >
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontStyle: 'italic',
                fontSize: 210,
                lineHeight: 1,
                color: '#FAF9F6',
                textShadow: '0 10px 34px rgba(0,0,0,0.5)',
                transform: `scale(${cdScale})`,
                opacity: cdOpacity,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {countdownNum}
            </div>
          </AbsoluteFill>
        )}

        {/* Studio Strobe White Flash on Exact Snap Frames */}
        {flashOpacity > 0 && (
          <AbsoluteFill
            style={{
              backgroundColor: '#FAF9F6',
              opacity: flashOpacity,
            }}
          />
        )}
      </div>

      {/* Live Miniature Contact Sheet Populating 01 -> 04 */}
      <div
        style={{
          position: 'absolute',
          top: 996,
          left: 96,
          width: 888,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: '#FAF9F6',
            borderRadius: 6,
            padding: '14px 16px',
            boxShadow: '0 12px 28px -10px rgba(0,0,0,0.65)',
          }}
        >
          {SHOT_CUES.map((slot, idx) => {
            const filled = frame >= slot.localSnapFrame;
            const developT = filled
              ? interpolate(frame - slot.localSnapFrame, [0, 12], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              : 0;
            const isTarget = !filled && idx === capturedCount;

            return (
              <div
                key={slot.code}
                style={{
                  width: 194,
                  height: 145,
                  borderRadius: 3,
                  overflow: 'hidden',
                  position: 'relative',
                  backgroundColor: '#DFD9CB',
                  border: isTarget
                    ? `2px solid ${TOKENS.shutter}`
                    : '1.5px solid rgba(24,23,21,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {filled ? (
                  <img
                    src={resolveSampleSrc(slot.photo)}
                    alt={`Captured ${slot.code}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: `${FILM_FILTERS[slot.filterId].cssFilter} brightness(${1 + (1 - developT) * 0.45})`,
                      opacity: Math.min(1, developT * 1.4),
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontFamily: FONT_SERIF,
                      fontSize: 34,
                      color: 'rgba(24,23,21,0.34)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    0{idx + 1}
                  </span>
                )}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 6,
                    right: 8,
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    color: filled ? 'rgba(250,249,246,0.92)' : 'rgba(24,23,21,0.42)',
                    textShadow: filled ? '0 1px 4px rgba(0,0,0,0.75)' : undefined,
                  }}
                >
                  {slot.code}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Shot Film Stock Bar */}
      <div
        style={{
          position: 'absolute',
          top: 1218,
          left: 96,
          width: 888,
          display: 'flex',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        {FILM_BAR.map((id) => {
          const active = id === activeCue.filterId;
          return (
            <div
              key={id}
              style={{
                borderRadius: 999,
                padding: '10px 22px',
                fontFamily: FONT_MONO,
                fontSize: 16,
                fontWeight: 500,
                letterSpacing: '0.1em',
                backgroundColor: active ? TOKENS.lightInk : 'rgba(244,241,234,0.06)',
                color: active ? TOKENS.ink : TOKENS.lightMuted,
                border: active
                  ? `1.5px solid ${TOKENS.lightInk}`
                  : '1.5px solid rgba(244,241,234,0.14)',
              }}
            >
              {FILM_FILTERS[id].label}
            </div>
          );
        })}
      </div>

      {/* Physical 3D Anodized Leica Shutter Release Button */}
      <div
        style={{
          position: 'absolute',
          top: 1326,
          left: 96,
          width: 888,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <LeicaShutterButton size={132} press={shutterPress} />
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 15,
            letterSpacing: '0.16em',
            color: TOKENS.lightMuted,
            textTransform: 'uppercase',
          }}
        >
          PER-SHOT FILM STOCKS · 35MM SHUTTER
        </div>
      </div>
    </AbsoluteFill>
  );
};
