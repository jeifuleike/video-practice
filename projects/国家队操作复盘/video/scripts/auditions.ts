import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { FPS, timeSample } from '../src/lib/timeline'
import { sample45s } from '../src/script/sample45s'
import { ffmpegBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const PUBLIC = path.join(ROOT, 'public')
const OUT_DIR = path.resolve(ROOT, '../out/auditions')

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const timing = timeSample(sample45s)
  const picked = timing.scenes.slice(0, 4)
  const durationSec = (picked[picked.length - 1].from + picked[picked.length - 1].duration) / FPS
  const lines = picked.flatMap(s =>
    s.lines
      .filter(l => l.audio)
      .map(l => ({
        file: path.join(PUBLIC, l.audio as string),
        delayMs: Math.round(((s.from + l.from) / FPS) * 1000),
      })),
  )
  if (!lines.length) throw new Error('No voiced lines found. Run pnpm tts first.')

  const ff = ffmpegBin()
  const inputs: string[] = []
  const filters: string[] = []
  const labels: string[] = []
  lines.forEach((item, i) => {
    inputs.push('-i', item.file)
    filters.push(`[${i}:a]adelay=${item.delayMs}|${item.delayMs},aformat=sample_rates=48000:channel_layouts=stereo[v${i}]`)
    labels.push(`[v${i}]`)
  })

  const voiceOnlyPath = path.join(OUT_DIR, 'audition-a-voice-only.mp3')
  const voiceMixFilter = `${filters.join(';')};${labels.join('')}amix=inputs=${lines.length}:duration=longest:normalize=0,apad=whole_dur=${durationSec.toFixed(2)},atrim=0:${durationSec.toFixed(2)},loudnorm=I=-14:TP=-1:LRA=9[out]`
  await run(ff, ['-y', ...inputs, '-filter_complex', voiceMixFilter, '-map', '[out]', '-ar', '48000', '-b:a', '192k', voiceOnlyPath])

  const s02 = picked[1]
  const pauseStart = (s02.from + s02.lines[1].from + s02.lines[1].duration) / FPS
  const pauseEnd = pauseStart + (s02.lines[1].pause ?? 2.0)
  const bedFile = path.join(PUBLIC, 'audio/sfx/calm-bed.wav')
  const withBedPath = path.join(OUT_DIR, 'audition-b-with-bed.mp3')
  const bedIdx = lines.length
  const bedMixFilter = [
    ...filters,
    `${labels.join('')}amix=inputs=${lines.length}:duration=longest:normalize=0,apad=whole_dur=${durationSec.toFixed(2)},atrim=0:${durationSec.toFixed(2)}[vo]`,
    `[${bedIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${durationSec.toFixed(2)},volume='if(between(t,${pauseStart.toFixed(2)},${pauseEnd.toFixed(2)}),0.02,0.10)':eval=frame[bed]`,
    `[vo][bed]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1:LRA=9[out]`,
  ].join(';')
  await run(ff, ['-y', ...inputs, '-stream_loop', '-1', '-i', bedFile, '-filter_complex', bedMixFilter, '-map', '[out]', '-ar', '48000', '-b:a', '192k', withBedPath])

  console.log(`Wrote ~${durationSec.toFixed(1)}s auditions:\n  ${voiceOnlyPath}\n  ${withBedPath}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
