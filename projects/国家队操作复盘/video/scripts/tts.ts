import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import type { SpeechTiming } from '../src/lib/captions'
import { sample45s } from '../src/script/sample45s'
import { VOICE } from '../src/script/voice'
import { ffprobeBin } from './ffmpeg-bin'
import { spokenText } from './spoken-text'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const AUDIO_DIR = 'audio/tts'
const OUT_DIR = path.join(ROOT, 'public', AUDIO_DIR)
const MANIFEST = path.join(ROOT, 'src/script/tts-manifest.json')
const EDGE_TTS = 'edge-tts>=7.2,<8'
const WORKERS = 3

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
    .filter(word => word.type === 'WordBoundary')
    .map(word => ({ text: word.text, from: word.offset / 10_000_000, to: (word.offset + word.duration) / 10_000_000 }))
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (!words.length || normalize(words.map(w => w.text).join('')) !== normalize(text)) {
    throw new Error(`word boundaries do not spell the narration: ${metadata}`)
  }
  if (words.some((w, i) => w.from < 0 || w.to <= w.from || (i > 0 && w.from < words[i - 1].from))) {
    throw new Error(`invalid word timing: ${metadata}`)
  }
  return { text, words }
}

async function voiceLine(text: string): Promise<Entry> {
  const hash = createHash('sha1')
    .update(JSON.stringify([text, VOICE.name, VOICE.rate, VOICE.pitch, 'word-boundary-v1']))
    .digest('hex')
    .slice(0, 16)
  const file = `${AUDIO_DIR}/${hash}.mp3`
  const abs = path.join(ROOT, 'public', file)
  const metadata = abs.replace(/\.mp3$/, '.words.jsonl')
  const cached = await Promise.all([abs, metadata].map(p => fs.access(p).then(() => true, () => false))).then(found => found.every(Boolean))
  if (!cached) {
    for (let attempt = 1; ; attempt++) {
      try {
        await run('uvx', [
          '--from',
          EDGE_TTS,
          'python',
          path.join(ROOT, 'scripts/voice-line.py'),
          text,
          VOICE.name,
          VOICE.rate,
          VOICE.pitch,
          `${abs}.partial.mp3`,
          `${metadata}.partial`,
        ])
        await readSpeech(text, `${metadata}.partial`)
        await fs.rename(`${abs}.partial.mp3`, abs)
        await fs.rename(`${metadata}.partial`, metadata)
        break
      } catch (err) {
        await Promise.all([`${abs}.partial.mp3`, `${metadata}.partial`].map(p => fs.rm(p, { force: true })))
        if (attempt >= 3) throw err
        await new Promise(resolve => setTimeout(resolve, attempt * 1500))
      }
    }
  }
  const [seconds, speech] = await Promise.all([probeSeconds(abs), readSpeech(text, metadata)])
  if (speech.words.at(-1)!.to > seconds + 0.25) throw new Error(`word boundaries exceed audio: ${file}`)
  return { file, seconds, speech }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const lines = sample45s.scenes.flatMap(scene => scene.lines)
  const manifest: Record<string, Entry> = {}
  let next = 0
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      while (next < lines.length) {
        const line = lines[next++]
        const said = spokenText(line.tts ?? line.text)
        manifest[line.id] = await voiceLine(said)
        console.log(`${line.id}: ${manifest[line.id].seconds.toFixed(2)}s (${manifest[line.id].speech.words.length} words) -> ${said}`)
      }
    }),
  )
  const ordered = Object.fromEntries(lines.map(l => [l.id, manifest[l.id]]))
  await fs.writeFile(MANIFEST, `${JSON.stringify(ordered, null, 2)}\n`)
  const total = Object.values(ordered).reduce((sum, e) => sum + e.seconds, 0)
  console.log(`\nSynthesized ${lines.length} lines (${total.toFixed(2)}s speech) -> src/script/tts-manifest.json`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
