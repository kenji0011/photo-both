import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import './fonts';
import { Act1Entrance } from './scenes/Act1Entrance';
import { Act2Capture } from './scenes/Act2Capture';
import { Act3Frames } from './scenes/Act3Frames';
import { Act4Duo } from './scenes/Act4Duo';
import { Act5Dispenser } from './scenes/Act5Dispenser';
import { Act6Outro } from './scenes/Act6Outro';
import { ACTS } from './timeline';

/**
 * KOMA Booth — 9:16 Instagram Reels Promotional Film (1080×1920 · 60fps · 19.20s)
 * Beat-locked to 100 BPM (8 bars exact) with synchronized KOMA analog foley & warm lo-fi Rhodes bed.
 */
export const KomaPromo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#F4F1EA' }}>
      <Audio src={staticFile('audio/koma-promo-master.wav')} volume={1} />

      <Sequence from={ACTS.entrance.from} durationInFrames={ACTS.entrance.duration} name="Act 1: Entrance">
        <Act1Entrance />
      </Sequence>

      <Sequence from={ACTS.capture.from} durationInFrames={ACTS.capture.duration} name="Act 2: Capture">
        <Act2Capture />
      </Sequence>

      <Sequence from={ACTS.frames.from} durationInFrames={ACTS.frames.duration} name="Act 3: 19 Frames">
        <Act3Frames />
      </Sequence>

      <Sequence from={ACTS.duo.from} durationInFrames={ACTS.duo.duration} name="Act 4: Duo Booth">
        <Act4Duo />
      </Sequence>

      <Sequence from={ACTS.dispenser.from} durationInFrames={ACTS.dispenser.duration} name="Act 5: Dispenser">
        <Act5Dispenser />
      </Sequence>

      <Sequence from={ACTS.outro.from} durationInFrames={ACTS.outro.duration} name="Act 6: Outro & QR">
        <Act6Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
