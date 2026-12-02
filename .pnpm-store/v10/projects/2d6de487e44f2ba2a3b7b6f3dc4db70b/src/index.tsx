import {Composition, registerRoot} from 'remotion';
import {BuffettSample} from './BuffettSample';
import {OpeningSample} from './OpeningSample';
import {openingFrames} from './opening-data';
import openingScore from './opening-score.json';
import timing from './sample-timing.json';

function Root() {
  return (
    <>
      <Composition id="BuffettOpeningF" component={OpeningSample}
        width={1920} height={1080} fps={openingScore.fps} durationInFrames={openingFrames} />
      <Composition id="BuffettKLineSample" component={BuffettSample}
        width={1920} height={1080} fps={timing.fps} durationInFrames={timing.durationFrames} />
    </>
  );
}

registerRoot(Root);
