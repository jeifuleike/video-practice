import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import { chunkCue, cueTextFrame } from '../src/lib/captions'
import { toSrt } from '../src/lib/srt'
import { FPS, timeSample } from '../src/lib/timeline'
import { sample45s } from '../src/script/sample45s'
import { webpackOverride } from '../webpack-override'
import { ffmpegBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.resolve(ROOT, '../out')
const STILLS_DIR = path.join(OUT, 'stills')
const QA_DIR = path.join(OUT, 'qa')

async function twoPassLoudnorm(rawMp4: string, finalMp4: string) {
  const ff = ffmpegBin()
  const { stderr } = await run(ff, [
    '-hide_banner',
    '-i',
    rawMp4,
    '-vn',
    '-af',
    'loudnorm=I=-14:TP=-1:LRA=9:print_format=json',
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const match = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)
  if (!match) throw new Error(`Could not parse loudnorm measurement:\n${stderr}`)
  const m = JSON.parse(match[0]) as Record<string, string>
  console.log(`Pass 1 measured: I=${m.input_i} LUFS, TP=${m.input_tp} dBTP, LRA=${m.input_lra}`)

  const af = `loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`
  await run(ff, [
    '-y',
    '-hide_banner',
    '-i',
    rawMp4,
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-af',
    af,
    '-movflags',
    '+faststart',
    finalMp4,
  ])
}

async function main() {
  await Promise.all([fs.mkdir(STILLS_DIR, { recursive: true }), fs.mkdir(QA_DIR, { recursive: true })])

  const timing = timeSample(sample45s)
  const cues = timing.scenes.flatMap(s =>
    s.lines.flatMap(l => chunkCue({ from: s.from + l.from, duration: l.duration, text: l.text, em: l.em, speech: l.speech }, FPS, 'zh')),
  )
  const srtPath = path.join(OUT, 'sample-45s.srt')
  await fs.writeFile(srtPath, toSrt(cues), 'utf8')
  console.log(`Wrote subtitles -> ${srtPath} (${cues.length} cues)`)

  const postOnly = process.argv.includes('--post-only')
  const rawMp4 = path.join(OUT, 'sample-45s-raw.mp4')
  const finalMp4 = path.join(OUT, 'sample-45s.mp4')
  if (!postOnly) {
  console.log('Bundling Remotion project...')
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, 'src/index.ts'),
    publicDir: path.join(ROOT, 'public'),
    webpackOverride,
  })

  const localHeadless = [
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1255', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1208', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  const browserExecutable = (await Promise.all(localHeadless.map(async f => ((await fs.access(f).then(() => true, () => false)) ? f : null)))).find(Boolean) ?? undefined
  if (browserExecutable) console.log(`Using local browser -> ${browserExecutable}`)
  const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
  try {
    const stillIds: [string, string][] = [
      ['Still-01-Paper', '01-paper-evidence.png'],
      ['Still-02-Chart', '02-ink-chart.png'],
      ['Still-03-Question', '03-typography-question.png'],
    ]
    for (const [id, file] of stillIds) {
      const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser })
      const outPath = path.join(STILLS_DIR, file)
      await renderStill({ composition: comp, serveUrl, output: outPath, puppeteerInstance: browser })
      console.log(`Rendered still -> ${outPath}`)
    }

    const comp = await selectComposition({ serveUrl, id: 'Sample45s', puppeteerInstance: browser })
    let lastPct = -1
    await renderMedia({
      composition: comp,
      serveUrl,
      codec: 'h264',
      pixelFormat: 'yuv420p',
      colorSpace: 'bt709',
      imageFormat: 'png',
      outputLocation: rawMp4,
      puppeteerInstance: browser,
      concurrency: 4,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 10) * 10
        if (pct !== lastPct) {
          lastPct = pct
          console.log(`Rendering Sample45s: ${pct}%`)
        }
      },
    })
    console.log(`Rendered raw MP4 -> ${rawMp4}`)
  } finally {
    await browser.close({ silent: false })
  }
  }

  await twoPassLoudnorm(rawMp4, finalMp4)
    console.log(`Mastered final MP4 -> ${finalMp4}`)

    const byId = new Map(timing.scenes.map(s => [s.scene.id, s]))
    const s01 = byId.get('s01-notice')!
    const s02 = byId.get('s02-question')!
    const s03 = byId.get('s03-evidence')!
    const s04 = byId.get('s04-label')!
    const s05 = byId.get('s05-compare')!
    const s06 = byId.get('s06-close')!

    const s03Recent = s03.from + cueTextFrame(s03.lines[0], '近日', FPS)
    const s04Stamp = s04.from + cueTextFrame(s04.lines[0], '公告日', FPS)

    const qaPoints: [string, number][] = [
      ['01_s01_notice', s01.from + Math.round(s01.duration * 0.65)],
      ['02_s02_question_thinking', s02.from + s02.duration - 18],
      ['03_s03_before_recent', Math.max(s03.from + 4, s03Recent - 6)],
      ['04_s03_after_recent', Math.min(s03.from + s03.duration - 4, s03Recent + 18)],
      ['05_s04_before_stamp', Math.max(s04.from + 4, s04Stamp - 6)],
      ['06_s04_after_stamp', s04.from + s04.duration - 10],
      ['07_s05_compare', s05.from + s05.duration - 12],
      ['08_s06_close', s06.from + s06.duration - 10],
    ]

    const ff = ffmpegBin()
    const pngPaths: string[] = []
    for (const [name, f] of qaPoints) {
      const sec = (f / FPS).toFixed(3)
      const outPng = path.join(QA_DIR, `${name}.png`)
      await run(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', sec, '-i', finalMp4, '-frames:v', '1', outPng])
      pngPaths.push(outPng)
    }

    const sheetPath = path.join(QA_DIR, 'contact-sheet-4x2.png')
    const tilePy = [
      'import sys',
      'from PIL import Image',
      'out, *imgs = sys.argv[1:]',
      'tw, th, gap = 640, 360, 12',
      'sheet = Image.new("RGB", (tw * 4 + gap * 5, th * 2 + gap * 3), (24, 26, 32))',
      'for i, p in enumerate(imgs[:8]):',
      '    im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)',
      '    x = gap + (i % 4) * (tw + gap)',
      '    y = gap + (i // 4) * (th + gap)',
      '    sheet.paste(im, (x, y))',
      'sheet.save(out)',
    ].join('\n')
    await run('uv', ['run', '--with', 'pillow', 'python', '-c', tilePy, sheetPath, ...pngPaths])
    console.log(`Extracted ${pngPaths.length} QA keyframes + contact sheet -> ${sheetPath}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
