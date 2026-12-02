import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { voiceConfig } from '../../tokens'
import { fullLines } from '../src/script/fullScript'
import { sampleLines } from '../src/script/sampleScript'
import type { SpeechTiming, TtsManifest, TtsManifestEntry } from '../src/script/types'
import { ffprobeBin } from './ffmpeg-bin'
import { spokenText } from './spoken-text'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const AUDIO_DIR = 'audio/tts'
const OUT_DIR = path.join(ROOT, 'public', AUDIO_DIR)
const IS_FULL = process.argv.includes('--full')
const LINES = IS_FULL ? fullLines : sampleLines
const MANIFEST = path.join(ROOT, IS_FULL ? 'src/script/full-manifest.json' : 'src/script/sample-manifest.json')
const EDGE_TTS = `edge-tts>=${voiceConfig.minPackageVersion},<8`

async function probeSeconds(file: string): Promise<number> {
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

async function voiceLine(text: string): Promise<TtsManifestEntry> {
  const hash = createHash('sha1')
    .update(JSON.stringify([text, voiceConfig.voice, voiceConfig.rate, voiceConfig.pitch, 'sample-v1']))
    .digest('hex')
    .slice(0, 16)
  const file = `${AUDIO_DIR}/${hash}.mp3`
  const abs = path.join(ROOT, 'public', file)
  const metadata = abs.replace(/\.mp3$/, '.words.jsonl')
  const cached = await Promise.all([abs, metadata].map(p => fs.access(p).then(() => true, () => false))).then(r => r.every(Boolean))
  if (!cached) {
    const cleanEnv = { ...process.env }
    delete cleanEnv.HTTP_PROXY
    delete cleanEnv.HTTPS_PROXY
    delete cleanEnv.ALL_PROXY
    delete cleanEnv.http_proxy
    delete cleanEnv.https_proxy
    delete cleanEnv.all_proxy
    for (let attempt = 1; ; attempt++) {
      try {
        await run(
          'uvx',
          [
            '--from',
            EDGE_TTS,
            'python',
            path.join(ROOT, 'scripts/voice-line.py'),
            text,
            voiceConfig.voice,
            voiceConfig.rate,
            voiceConfig.pitch,
            `${abs}.partial.mp3`,
            `${metadata}.partial`,
            'none',
          ],
          { env: cleanEnv },
        )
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
  const manifest: TtsManifest = {}
  for (const line of LINES) {
    const said = spokenText(line.tts ?? line.text)
    manifest[line.id] = await voiceLine(said)
    console.log(`${line.id}: ${manifest[line.id].seconds.toFixed(2)}s (${manifest[line.id].speech.words.length} words) -> ${said}`)
  }
  await fs.writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  const speechSum = Object.values(manifest).reduce((s, e) => s + e.seconds, 0)
  const pauseSum = LINES.reduce((s, l) => s + (l.pause ?? 0.25), 0)
  console.log(`Total speech: ${speechSum.toFixed(2)}s | Est sample length: ${(0.2 + speechSum + pauseSum + 0.6).toFixed(2)}s -> ${MANIFEST}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
