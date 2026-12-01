import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import type { SpeechTiming } from '../src/lib/captions'
import { DESK_VOICE, desk20sScript } from '../src/script/desk20s'
import { ffprobeBin } from './ffmpeg-bin'
import { spokenText } from './spoken-text'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const AUDIO_DIR = 'audio/tts'
const OUT_DIR = path.join(ROOT, 'public', AUDIO_DIR)
const MANIFEST = path.join(ROOT, 'src/script/desk20s-manifest.json')
const EDGE_TTS = 'edge-tts>=7.2,<8'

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
    throw new Error(`word boundaries mismatch for ${metadata}: got "${words.map(w => w.text).join('')}" vs "${text}"`)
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
        if (attempt >= 3) throw err
        await new Promise(r => setTimeout(r, attempt * 1500))
      }
    }
  }
  const [seconds, speech] = await Promise.all([probeSeconds(abs), readSpeech(text, metadata)])
  return { file, seconds, speech }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const lines = desk20sScript.scenes.flatMap(s => s.lines)
  const manifest: Record<string, Entry> = {}
  for (const line of lines) {
    const said = spokenText(line.tts ?? line.text)
    manifest[line.id] = await voiceLine(said)
    console.log(`${line.id}: ${manifest[line.id].seconds.toFixed(2)}s (${manifest[line.id].speech.words.length} words) -> ${said}`)
  }
  await fs.writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  const speechSum = Object.values(manifest).reduce((s, e) => s + e.seconds, 0)
  const pauseSum = lines.reduce((s, l) => s + (l.pause ?? 0.25), 0)
  const totalEst = 0.25 + speechSum + pauseSum + 0.9
  console.log(`Total speech: ${speechSum.toFixed(2)}s | Est video length: ${totalEst.toFixed(2)}s -> ${MANIFEST}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
