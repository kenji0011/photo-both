import QRCode from 'qrcode';
import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FONT_MONO, FONT_SANS, FONT_SERIF } from '../fonts';

export const TOKENS = {
  paper: '#F4F1EA',
  stone: '#EAE5DA',
  cotton: '#FAF9F6',
  hairline: 'rgba(24, 23, 21, 0.12)',
  hairlineStrong: 'rgba(24, 23, 21, 0.22)',
  chassis: '#161513',
  chassisMid: '#211F1C',
  chassisBorder: 'rgba(244, 241, 234, 0.14)',
  ink: '#181715',
  muted: '#57534C',
  lightInk: '#F4F1EA',
  lightMuted: '#A8A298',
  shutter: '#D9381E',
} as const;

/**
 * Warm archival paper, stone desk, or darkroom backdrop with subtle 15fps
 * organic 35mm film grain & crisp studio registration marks.
 */
export const ArchivalBackdrop: React.FC<{
  variant?: 'paper' | 'stone' | 'darkroom';
  showMarks?: boolean;
}> = ({ variant = 'paper', showMarks = true }) => {
  const frame = useCurrentFrame();
  // Shift grain gently at 15fps (every 4 frames) so it breathes like real 35mm stock
  const grainStep = Math.floor(frame / 4);
  const grainOffsetX = (grainStep * 47) % 240;
  const grainOffsetY = (grainStep * 73) % 240;

  const bg =
    variant === 'darkroom'
      ? TOKENS.chassis
      : variant === 'stone'
        ? TOKENS.stone
        : TOKENS.paper;
  const markColor =
    variant === 'darkroom'
      ? 'rgba(244, 241, 234, 0.18)'
      : 'rgba(24, 23, 21, 0.16)';

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {/* Soft natural studio paper vignette (never harsh or neon) */}
      <AbsoluteFill
        style={{
          background:
            variant === 'darkroom'
              ? 'radial-gradient(ellipse at 50% 42%, rgba(244,241,234,0.03) 0%, rgba(10,9,8,0.45) 100%)'
              : 'radial-gradient(ellipse at 50% 38%, rgba(255,253,248,0.5) 0%, rgba(212,204,189,0.22) 100%)',
        }}
      />

      {/* Organic 35mm paper / silver-halide grain */}
      <AbsoluteFill
        style={{
          opacity: variant === 'darkroom' ? 0.065 : 0.045,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '240px 240px',
          backgroundPosition: `${grainOffsetX}px ${grainOffsetY}px`,
        }}
      />

      {/* Crisp minimal optical corner ticks inside safe visual frame */}
      {showMarks && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {[
            { top: 72, left: 64, bt: true, bl: true },
            { top: 72, right: 64, bt: true, br: true },
            { bottom: 72, left: 64, bb: true, bl: true },
            { bottom: 72, right: 64, bb: true, br: true },
          ].map((pos, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                width: 24,
                height: 24,
                top: pos.top,
                bottom: pos.bottom,
                left: pos.left,
                right: pos.right,
                borderTop: pos.bt ? `1.5px solid ${markColor}` : undefined,
                borderBottom: pos.bb ? `1.5px solid ${markColor}` : undefined,
                borderLeft: pos.bl ? `1.5px solid ${markColor}` : undefined,
                borderRight: pos.br ? `1.5px solid ${markColor}` : undefined,
              }}
            />
          ))}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * Editorial clipped-baseline text rise (exponential ease-out, zero bouncy slop).
 */
export const EditorialReveal: React.FC<{
  delay?: number;
  duration?: number;
  yOffset?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, duration = 22, yOffset = 38, children, style }) => {
  const frame = useCurrentFrame();
  const raw = interpolate(frame, [delay, delay + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Smooth cubic-bezier(0.22, 1, 0.36, 1)-like ease-out curve
  const eased = 1 - Math.pow(1 - raw, 3.2);
  const y = (1 - eased) * yOffset;

  return (
    <div style={{ overflow: 'hidden', ...style }}>
      <div
        style={{
          transform: `translate3d(0, ${y}px, 0)`,
          opacity: Math.min(1, eased * 1.15),
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Translucent archival matte masking tape pinned across top edge of a strip */
export const MatteTape: React.FC<{
  width?: number;
  height?: number;
  rotateDeg?: number;
  style?: React.CSSProperties;
}> = ({ width = 128, height = 34, rotateDeg = -1.5, style }) => (
  <div
    style={{
      width,
      height,
      transform: `rotate(${rotateDeg}deg)`,
      background:
        'linear-gradient(180deg, rgba(242,235,219,0.82) 0%, rgba(231,222,202,0.72) 100%)',
      borderLeft: '1px solid rgba(24,23,21,0.06)',
      borderRight: '1px solid rgba(24,23,21,0.06)',
      boxShadow: '0 2px 6px rgba(24,23,21,0.1)',
      backdropFilter: 'blur(1px)',
      ...style,
    }}
  />
);

/**
 * Scaled-up faithful replica of KOMA Booth's 3D anodized concave Leica shutter button.
 * `press` ranges 0 (resting) -> 1 (fully depressed on shutter snap).
 */
export const LeicaShutterButton: React.FC<{
  size?: number;
  press?: number;
}> = ({ size = 124, press = 0 }) => {
  const plungerScale = 1 - press * 0.085;
  const dishBrightness = 1 - press * 0.1;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '9999px',
        padding: 4,
        background: 'linear-gradient(180deg, #524E49 0%, #34322E 48%, #211F1D 100%)',
        border: '1.5px solid #121110',
        boxShadow:
          '0 8px 20px -4px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,252,246,0.22)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '9999px',
          padding: 7,
          background:
            'radial-gradient(circle at 50% 45%, #0C0B0A 0%, #141311 72%, #1D1B19 100%)',
          boxShadow:
            'inset 0 4px 8px rgba(0,0,0,0.88), inset 0 -1.5px 2px rgba(255,252,246,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '9999px',
            padding: 5,
            transform: `scale(${plungerScale})`,
            background:
              'linear-gradient(180deg, #EA4A36 0%, #CE2E1D 36%, #A21E12 74%, #84150B 100%)',
            boxShadow:
              '0 4px 9px rgba(0,0,0,0.7), inset 0 2px 2px rgba(255,196,184,0.42), inset 0 -2px 3px rgba(72,10,4,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '9999px',
              filter: `brightness(${dishBrightness})`,
              background:
                'radial-gradient(circle at 50% 66%, #EF4B38 0%, #C82B1B 48%, #9A1B10 85%, #7C130A 100%)',
              boxShadow:
                'inset 0 4px 7px rgba(68,8,4,0.6), inset 0 -3px 5px rgba(255,180,165,0.28)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Faithful high-resolution replica of KOMA Booth's matte black mechanical photo dispenser hood.
 */
export const DispenserSlotHood: React.FC<{
  width: number;
  slotWidth: number;
  active?: boolean;
}> = ({ width, slotWidth, active = false }) => (
  <div
    style={{
      width,
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}
  >
    {/* Matte obsidian chamfered metal dispenser bezel */}
    <div
      style={{
        width: '100%',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        borderBottomLeftRadius: 6,
        borderBottomRightRadius: 6,
        background: 'linear-gradient(180deg, #272522 0%, #161513 62%, #0F0E0D 100%)',
        border: '1.5px solid #181715',
        padding: '20px 26px 14px',
        boxShadow:
          '0 12px 28px -8px rgba(24,23,21,0.38), inset 0 1px 0 rgba(255,252,246,0.12)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {/* Top brushed label & tri-stripe analog detail */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 13,
            letterSpacing: '0.16em',
            color: 'rgba(244,241,234,0.58)',
            textTransform: 'uppercase',
          }}
        >
          KOMA · PRINT SLOT
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 24,
              height: 4,
              borderRadius: 99,
              backgroundColor: '#C93A22',
            }}
          />
          <span
            style={{
              width: 24,
              height: 4,
              borderRadius: 99,
              backgroundColor: '#D9A441',
            }}
          />
          <span
            style={{
              width: 24,
              height: 4,
              borderRadius: 99,
              backgroundColor: '#2F5E44',
            }}
          />
        </div>
      </div>

      {/* Recessed output lip & active indicator */}
      <div
        style={{
          width: slotWidth,
          height: 12,
          borderRadius: 99,
          backgroundColor: '#070706',
          boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: slotWidth - 28,
            height: 2,
            borderRadius: 99,
            backgroundColor: active
              ? 'rgba(229, 196, 120, 0.65)'
              : 'rgba(244, 241, 234, 0.14)',
          }}
        />
      </div>
    </div>

    {/* Upper-lip drop shadow falling directly onto emerging photocard */}
    <div
      style={{
        width: slotWidth,
        height: 24,
        background:
          'linear-gradient(180deg, rgba(14,13,12,0.56) 0%, rgba(14,13,12,0) 100%)',
        pointerEvents: 'none',
      }}
    />
  </div>
);

/**
 * Genuine scannable editorial QR Code framed like an archival KOMA studio print.
 * Uses `qrcode` synchronously to emit crisp vector SVG modules with a full 4-module
 * quiet zone so phone cameras scan immediately even after Instagram compression.
 */
export const ScannableQrCard: React.FC<{
  url: string;
  size?: number;
  label?: string;
}> = ({ url, size = 252, label = 'SCAN TO STEP INSIDE' }) => {
  const { moduleCount, rects } = useMemo(() => {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (qr.modules.get(x, y)) {
          cells.push({ x, y });
        }
      }
    }
    return { moduleCount: count, rects: cells };
  }, [url]);

  const quiet = 3;
  const viewBoxSize = moduleCount + quiet * 2;

  return (
    <div
      style={{
        backgroundColor: TOKENS.cotton,
        border: `1.5px solid ${TOKENS.hairlineStrong}`,
        borderRadius: 16,
        padding: '22px 24px 18px',
        boxShadow:
          '0 1px 2px rgba(24,23,21,0.06), 0 18px 34px -16px rgba(24,23,21,0.2)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        position: 'relative',
      }}
    >
      {/* Crisp micro corner registration hairlines */}
      {[
        { top: 10, left: 10, bt: true, bl: true },
        { top: 10, right: 10, bt: true, br: true },
        { bottom: 10, left: 10, bb: true, bl: true },
        { bottom: 10, right: 10, bb: true, br: true },
      ].map((c, idx) => (
        <span
          key={idx}
          style={{
            position: 'absolute',
            width: 10,
            height: 10,
            top: c.top,
            bottom: c.bottom,
            left: c.left,
            right: c.right,
            borderTop: c.bt ? '1.5px solid rgba(24,23,21,0.26)' : undefined,
            borderBottom: c.bb ? '1.5px solid rgba(24,23,21,0.26)' : undefined,
            borderLeft: c.bl ? '1.5px solid rgba(24,23,21,0.26)' : undefined,
            borderRight: c.br ? '1.5px solid rgba(24,23,21,0.26)' : undefined,
          }}
        />
      ))}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        shapeRendering="crispEdges"
        style={{ display: 'block', borderRadius: 4 }}
      >
        <rect
          x={0}
          y={0}
          width={viewBoxSize}
          height={viewBoxSize}
          fill={TOKENS.cotton}
        />
        {rects.map((cell, idx) => (
          <rect
            key={idx}
            x={cell.x + quiet}
            y={cell.y + quiet}
            width={1}
            height={1}
            fill={TOKENS.ink}
          />
        ))}
      </svg>

      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 15,
          fontWeight: 500,
          letterSpacing: '0.16em',
          color: TOKENS.muted,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const EditorialPill: React.FC<{
  children: React.ReactNode;
  variant?: 'dark' | 'light' | 'ghostDark';
  style?: React.CSSProperties;
}> = ({ children, variant = 'light', style }) => {
  const palette =
    variant === 'dark'
      ? {
          bg: TOKENS.ink,
          color: TOKENS.paper,
          border: TOKENS.ink,
        }
      : variant === 'ghostDark'
        ? {
            bg: 'rgba(244, 241, 234, 0.08)',
            color: TOKENS.lightInk,
            border: 'rgba(244, 241, 234, 0.2)',
          }
        : {
            bg: TOKENS.stone,
            color: TOKENS.ink,
            border: TOKENS.hairlineStrong,
          };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        borderRadius: 9999,
        padding: '12px 24px',
        backgroundColor: palette.bg,
        color: palette.color,
        border: `1.5px solid ${palette.border}`,
        fontFamily: FONT_SANS,
        fontSize: 22,
        fontWeight: 500,
        letterSpacing: '0.01em',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export { FONT_MONO, FONT_SANS, FONT_SERIF };
