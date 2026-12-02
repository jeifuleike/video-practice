import React from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Subtitles } from '../components/Subtitles'
import { buildFullSchedule, type FullSchedule } from '../lib/fullTimeline'
import { ActFourOutroStage } from './ActFourOutroStage'
import { ActThreeLedgerStage } from './ActThreeLedgerStage'
import { ActTwoHistoryStage } from './ActTwoHistoryStage'
import { ActOneStage } from './SampleActOne'

const CROSS_ACT_FADE = 12

function renderAct(act: 1 | 2 | 3 | 4, globalFrame: number, schedule: FullSchedule) {
  if (act === 1) {
    return <ActOneStage globalFrame={globalFrame} scheduleOverride={schedule} includeAudio={false} includeSubtitles={false} />
  }
  if (act === 2) {
    return <ActTwoHistoryStage globalFrame={globalFrame} schedule={schedule} />
  }
  if (act === 3) {
    return <ActThreeLedgerStage globalFrame={globalFrame} schedule={schedule} />
  }
  return <ActFourOutroStage globalFrame={globalFrame} schedule={schedule} />
}

export interface FullVideoStageProps {
  startFrame?: number
  includeAudio?: boolean
}

export const FullVideoStage: React.FC<FullVideoStageProps> = ({ startFrame = 0, includeAudio = false }) => {
  const localFrame = useCurrentFrame()
  const globalFrame = startFrame + localFrame
  const schedule = buildFullSchedule()
  const { fS04Start, fS07Start, fS09Start } = schedule.cues

  // Determine active act + smooth 12-frame cross-act dissolve on incoming segment frames 0..12
  // so every independent segment boundary (Seg-Sxx last frame -> Seg-S(xx+1) first frame) is pixel-continuous.
  let activeAct: 1 | 2 | 3 | 4 = 1
  let prevAct: (1 | 2 | 3 | 4) | null = null
  let seamFrame = 0

  if (globalFrame >= fS09Start) {
    activeAct = 4
    prevAct = 3
    seamFrame = fS09Start
  } else if (globalFrame >= fS07Start) {
    activeAct = 3
    prevAct = 2
    seamFrame = fS07Start
  } else if (globalFrame >= fS04Start) {
    activeAct = 2
    prevAct = 1
    seamFrame = fS04Start
  }

  const inFade =
    prevAct !== null
      ? interpolate(globalFrame, [seamFrame, seamFrame + CROSS_ACT_FADE], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : 1

  return (
    <AbsoluteFill>
      {includeAudio ? <Audio src={staticFile('audio/full-mix.wav')} /> : null}
      {prevAct !== null && inFade < 1 ? (
        <AbsoluteFill>{renderAct(prevAct, seamFrame - 1, schedule)}</AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ opacity: inFade }}>{renderAct(activeAct, globalFrame, schedule)}</AbsoluteFill>
      <Subtitles lines={schedule.lines} frameOverride={globalFrame} />
    </AbsoluteFill>
  )
}
