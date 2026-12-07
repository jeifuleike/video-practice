import React from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Subtitles } from '../components/Subtitles'
import { buildFullSchedule, type FullSchedule } from '../lib/fullTimeline'
import { ActFourOutroStage } from './ActFourOutroStage'
import { ActOnePhoneStage } from './ActOnePhoneStage'
import { ActThreeCalendarStage } from './ActThreeCalendarStage'
import { ActTwoPushStage } from './ActTwoPushStage'

const CROSS_ACT_FADE = 12

function renderAct(act: 1 | 2 | 3 | 4, globalFrame: number, schedule: FullSchedule) {
  if (act === 1) return <ActOnePhoneStage globalFrame={globalFrame} schedule={schedule} />
  if (act === 2) return <ActTwoPushStage globalFrame={globalFrame} schedule={schedule} />
  if (act === 3) return <ActThreeCalendarStage globalFrame={globalFrame} schedule={schedule} />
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
  const { fS03Start, fS05Start, fS07Start } = schedule.cues

  // Smooth 12-frame cross-act dissolve on incoming segment frames 0..12
  // so every independent segment boundary (Seg-Sxx last frame -> Seg-S(xx+1) first frame) is pixel-continuous.
  let activeAct: 1 | 2 | 3 | 4 = 1
  let prevAct: (1 | 2 | 3 | 4) | null = null
  let seamFrame = 0

  if (globalFrame >= fS07Start) {
    activeAct = 4
    prevAct = 3
    seamFrame = fS07Start
  } else if (globalFrame >= fS05Start) {
    activeAct = 3
    prevAct = 2
    seamFrame = fS05Start
  } else if (globalFrame >= fS03Start) {
    activeAct = 2
    prevAct = 1
    seamFrame = fS03Start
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
      {prevAct !== null && inFade < 1 ? <AbsoluteFill>{renderAct(prevAct, seamFrame - 1, schedule)}</AbsoluteFill> : null}
      <AbsoluteFill style={{ opacity: inFade }}>{renderAct(activeAct, globalFrame, schedule)}</AbsoluteFill>
      <Subtitles lines={schedule.lines} frameOverride={globalFrame} />
    </AbsoluteFill>
  )
}
