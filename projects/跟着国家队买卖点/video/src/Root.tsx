import React from 'react'
import { Composition } from 'remotion'
import { videoSpec } from '../../tokens'
import { buildFullSchedule } from './lib/fullTimeline'
import { buildSampleSchedule } from './lib/sampleTimeline'
import { Cover16x9, Cover3x4 } from './scenes/Covers'
import { FullVideoStage } from './scenes/FullVideoStage'
import { SampleActOne } from './scenes/SampleActOne'

export const RemotionRoot: React.FC = () => {
  const sampleSchedule = buildSampleSchedule()
  const fullSchedule = buildFullSchedule()
  return (
    <>
      <Composition
        id="SampleActOne"
        component={SampleActOne}
        durationInFrames={sampleSchedule.durationFrames}
        fps={videoSpec.fps}
        width={videoSpec.width}
        height={videoSpec.height}
      />
      <Composition
        id="FullVideo"
        component={FullVideoStage}
        defaultProps={{ startFrame: 0, includeAudio: true }}
        durationInFrames={fullSchedule.durationFrames}
        fps={videoSpec.fps}
        width={videoSpec.width}
        height={videoSpec.height}
      />
      {fullSchedule.segments.map(seg => (
        <Composition
          key={seg.id}
          id={seg.id}
          component={FullVideoStage}
          defaultProps={{ startFrame: seg.startFrame, includeAudio: false }}
          durationInFrames={seg.durationFrames}
          fps={videoSpec.fps}
          width={videoSpec.width}
          height={videoSpec.height}
        />
      ))}
      <Composition id="Cover16x9" component={Cover16x9} durationInFrames={1} fps={videoSpec.fps} width={1920} height={1080} />
      <Composition id="Cover3x4" component={Cover3x4} durationInFrames={1} fps={videoSpec.fps} width={1080} height={1440} />
    </>
  )
}
