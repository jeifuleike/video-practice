import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import type { SpeechTiming } from '../src/lib/captions'
import { DESK_VOICE, fullFilmScript } from '../src/script/fullFilm'
import { ffprobeBin } from './ffmpeg-bin'
import { spokenText } from './spoken-text'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const AUDIO_DIR = 'audio/tts'
const OUT_DIR = path.join(ROOT, 'public', AUDIO_DIR)
const MANIFEST = path.join(ROOT, 'src/script/full-manifest.json')
const EDGE_TTS = 'edge-tts>=7.2,<8'
const WORKERS = 4

type Entry = { file: string; seconds: number; speech: SpeechTiming }

async function probeSeconds(file: string) {
  const { stdout } = await run(ffprobeBin(), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Number(stdout.trim())
}

async function readSpeech(text: string, metadata: string): Promise<SpeechTiming> {
  const records = (await fs.readFile(metadata, 'utf8'))
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as { type: string; offset: number; duration: number; text: string })
  const words = records
    .filter(w => w.type === 'WordBoundary')
    .map(w => ({ text: w.text, from: w.offset / 10_000_000, to: (w.offset + w.duration) / 10_000_000 }))
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (!words.length || normalize(words.map(w => w.text).join('')) !== normalize(text)) {
    throw new Error(`word boundaries mismatch: got "${words.map(w => w.text).join('')}" vs "${text}"`)
  }
  return { text, words }
}

async function voiceLine(text: string): Promise<Entry> {
  const hash = createHash('sha1')
    .update(JSON.stringify([text, DESK_VOICE.name, DESK_VOICE.rate, DESK_VOICE.pitch, 'desk20s-v1']))
    .digest('hex')
    .slice(0, 16)
  const file = `${AUDIO_DIR}/${hash}.mp3`
  const abs = path.join(ROOT, 'public', file)
  const metadata = abs.replace(/\.mp3$/, '.words.jsonl')
  const cached = await Promise.all([abs, metadata].map(p => fs.access(p).then(() => true, () => false))).then(r => r.every(Boolean))
  if (!cached) {
    for (let attempt = 1; ; attempt++) {
      try {
        await run('uvx', [
          '--from',
          EDGE_TTS,
          'python',
          path.join(ROOT, 'scripts/voice-line.py'),
          text,
          DESK_VOICE.name,
          DESK_VOICE.rate,
          DESK_VOICE.pitch,
          `${abs}.partial.mp3`,
          `${metadata}.partial`,
        ])
        await readSpeech(text, `${metadata}.partial`)
        await fs.rename(`${abs}.partial.mp3`, abs)
        await fs.rename(`${metadata}.partial`, metadata)
        break
      } catch (err) {
        await Promise.all([`${abs}.partial.mp3`, `${metadata}.partial`].map(p => fs.rm(p, { force: true })))
        if (attempt >= 4) throw err
        await new Promise(r => setTimeout(r, attempt * 1500))
      }
    }
  }
  const [seconds, speech] = await Promise.all([probeSeconds(abs), readSpeech(text, metadata)])
  return { file, seconds, speech }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const lines = fullFilmScript.scenes.flatMap(s => s.lines)
  const manifest: Record<string, Entry> = {}
  let next = 0
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      while (next < lines.length) {
        const line = lines[next++]
        const said = spokenText(line.tts ?? line.text)
        manifest[line.id] = await voiceLine(said)
        const end = manifest[line.id].speech.words.at(-1)!.to
        console.log(`${line.id}: speech=${end.toFixed(2)}s (file=${manifest[line.id].seconds.toFixed(2)}s)`)
      }
    }),
  )
  const ordered = Object.fromEntries(lines.map(l => [l.id, manifest[l.id]]))
  await fs.writeFile(MANIFEST, `${JSON.stringify(ordered, null, 2)}\n`, 'utf8')

  let totalEst = 0
  for (const scene of fullFilmScript.scenes) {
    let sec = (scene.lead ?? 0.3) + (scene.tail ?? 0.5)
    for (const l of scene.lines) {
      const e = ordered[l.id]
      const end = e.speech.words.at(-1)?.to ?? e.seconds
      sec += Math.min(e.seconds, end + 0.16) + (l.pause ?? 0.2)
    }
    totalEst += sec
    console.log(`Chapter ${scene.id}: ~${sec.toFixed(1)}s (${scene.lines.length} lines)`)
  }
  console.log(`\nFULL FILM EST TOTAL: ${totalEst.toFixed(1)}s (${(totalEst / 60).toFixed(2)} min) -> ${MANIFEST}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
