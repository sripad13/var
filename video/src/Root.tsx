import React from 'react';
import { Composition } from 'remotion';
import { Replay, ReplayProps } from './Replay';

const defaults: ReplayProps = {
  replay: { view: { x: 0, y: 0, w: 105, h: 68 }, duration: 3, entities: [], ball: [] },
  clubs: {},
  home: '',
  away: '',
  caption: '',
};

export const Root: React.FC = () => (
  <Composition
    id="Replay"
    component={Replay as any}
    defaultProps={defaults as any}
    fps={30}
    width={1280}
    height={720}
    durationInFrames={90}
    calculateMetadata={({ props }: any) => {
      const dur = (props.replay && props.replay.duration) || 3;
      const v = (props.replay && props.replay.view) || { w: 105, h: 68 };
      const aspect = v.w / v.h;
      const height = 720;
      const width = Math.round(Math.min(1280, height * aspect));
      return {
        durationInFrames: Math.round((dur + 1.2) * 30),
        width: width % 2 ? width + 1 : width,
        height,
      };
    }}
  />
);
