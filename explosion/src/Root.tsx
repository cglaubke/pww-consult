import {Composition} from 'remotion';
import {Explosion} from './Explosion';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './layout';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Explosion"
    component={Explosion}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
