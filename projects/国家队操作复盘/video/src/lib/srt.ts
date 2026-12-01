import type { SubtitleCue } from './captions'
import { FPS } from './timeline'

const formatTime = (frames: number) => {
  const totalMs = Math.round((frames / FPS) * 1000)
  const hours = Math.floor(totalMs / 3_600_000)
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000)
  const seconds = Math.floor((totalMs % 60_000) / 1000)
  const ms = totalMs % 1000
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(ms, 3)}`
}

export const toSrt = (cues: SubtitleCue[]) =>
  cues
    .map((cue, i) => `${i + 1}\n${formatTime(cue.from)} --> ${formatTime(cue.from + cue.duration)}\n${cue.text}\n`)
    .join('\n')
