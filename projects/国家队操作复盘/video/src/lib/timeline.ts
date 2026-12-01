import manifest from '../script/tts-manifest.json'
import type { Line, NarrationManifest, SampleScript, SceneScript } from '../script/types'
import type { SpeechTiming } from './captions'

export const FPS = 30
const DEFAULT_PAUSE = 0.28
const DEFAULT_LEAD = 0.35
const DEFAULT_TAIL = 0.4

const clips = manifest as NarrationManifest

export type LineTiming = Line & {
  from: number
  duration: number
  audio?: string
  speech?: SpeechTiming
}

export type SceneTiming = {
  scene: SceneScript
  from: number
  duration: number
  lines: LineTiming[]
}

export type SampleTiming = {
  script: SampleScript
  duration: number
  scenes: SceneTiming[]
}

const seconds = (s: number) => Math.round(s * FPS)

const lineSeconds = (line: Line, narration: NarrationManifest) =>
  narration[line.id]?.seconds ?? Math.max(1.5, line.text.length / 4.8)

const timeScene = (scene: SceneScript, narration: NarrationManifest): Omit<SceneTiming, 'from'> => {
  let cursor = seconds(scene.lead ?? DEFAULT_LEAD)
  const lines = scene.lines.map(line => {
    const duration = seconds(lineSeconds(line, narration))
    const timing: LineTiming = {
      ...line,
      from: cursor,
      duration,
      audio: narration[line.id]?.file,
      speech: narration[line.id]?.speech,
    }
    cursor += duration + seconds(line.pause ?? DEFAULT_PAUSE)
    return timing
  })
  cursor += seconds(scene.tail ?? DEFAULT_TAIL)
  return { scene, duration: Math.max(cursor, seconds(scene.minSeconds ?? 0)), lines }
}

export const timeSampleWithNarration = (script: SampleScript, narration: NarrationManifest): SampleTiming => {
  let cursor = 0
  const scenes = script.scenes.map(scene => {
    const timed = timeScene(scene, narration)
    const result = { ...timed, from: cursor }
    cursor += timed.duration
    return result
  })
  return { script, duration: cursor, scenes }
}

export const timeSample = (script: SampleScript) => timeSampleWithNarration(script, clips)
