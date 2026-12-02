export interface SubtitleCue {
  from: number
  duration: number
  text: string
  emRed?: string[]
  emGold?: string[]
}

function fmtSrtTime(totalSeconds: number): string {
  const ms = Math.max(0, Math.round(totalSeconds * 1000))
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  const rem = ms % 1000
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(rem, 3)}`
}

export function toSrt(cues: SubtitleCue[], fps: number): string {
  return (
    cues
      .map((cue, idx) => {
        const start = fmtSrtTime(cue.from / fps)
        const end = fmtSrtTime((cue.from + cue.duration) / fps)
        return `${idx + 1}\n${start} --> ${end}\n${cue.text}\n`
      })
      .join('\n') + '\n'
  )
}
