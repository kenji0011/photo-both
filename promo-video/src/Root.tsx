import React from 'react';
import { Composition } from 'remotion';
import { KomaPromo } from './KomaPromo';
import { TOTAL_FRAMES, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KomaBoothReels"
        component={KomaPromo}
        durationInFrames={TOTAL_FRAMES}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    </>
  );
};
