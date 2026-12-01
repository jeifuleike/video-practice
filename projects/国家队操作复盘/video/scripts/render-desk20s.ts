import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, selectComposition } from '@remotion/renderer'
import { chunkCue } from '../src/lib/captions'
import { buildDeskSchedule } from '../src/lib/deskTimeline'
import { toSrt } from '../src/lib/srt'
import { FPS } from '../src/lib/timeline'
import { webpackOverride } from '../webpack-override'
import { ffmpegBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.resolve(ROOT, '../out')
const QA_DIR = path.join(OUT, 'qa-desk20s')

async function twoPassLoudnorm(rawMp4: string, finalMp4: string) {
  const ff = ffmpegBin()
  const { stderr } = await run(ff, [
    '-hide_banner',
    '-i',
    rawMp4,
    '-vn',
    '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json',
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const match = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)
  if (!match) throw new Error(`Could not parse loudnorm pass 1:\n${stderr}`)
  const m = JSON.parse(match[0]) as Record<string, string>
  console.log(`Loudnorm pass 1: I=${m.input_i} LUFS, TP=${m.input_tp} dBTP, LRA=${m.input_lra}`)

  const af = `loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`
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
  await fs.mkdir(QA_DIR, { recursive: true })
  const schedule = buildDeskSchedule()
  const { cues, lines, duration } = schedule

  assert.ok(duration >= 18 * FPS && duration <= 23 * FPS, `Expected ~20s sample, got ${(duration / FPS).toFixed(2)}s`)
  assert.ok(cues.fDropChart < cues.fCsi300Red && cues.fCsi300Red < cues.fCsi1000Crash, 'Beat 1 cues must ascend')
  assert.ok(cues.fSweepDivergence < cues.fClippingIn, 'Divergence card must begin sweeping out before clipping lands')
  assert.ok(cues.fTickerFeed < cues.fClippingIn && cues.fClippingIn < cues.fHighlight, 'Beat 2 cues must ascend')
  assert.ok(cues.fStickyIn < cues.fBreakoutCandle && cues.fBreakoutCandle < cues.fStampSlam, 'Beat 3 cues must ascend')
  assert.ok(cues.fReboundSlip < cues.fPullBack && cues.fPullBack < cues.fTitleSlam && cues.fTitleSlam < duration - 12, 'Beat 4 cues must ascend')

  console.log(`Schedule verified: ${(duration / FPS).toFixed(2)}s (${duration} frames)`)
  console.log('Cues:', JSON.stringify(cues))

  const subtitleCues = lines.flatMap(l =>
    chunkCue({ from: l.from, duration: l.duration, text: l.text, em: l.em, speech: l.speech }, FPS, 'zh'),
  )
  const srtPath = path.join(OUT, 'sample-20s-desk.srt')
  await fs.writeFile(srtPath, toSrt(subtitleCues), 'utf8')
  console.log(`Wrote SRT -> ${srtPath} (${subtitleCues.length} cues)`)

  const rawMp4 = path.join(OUT, 'sample-20s-desk-raw.mp4')
  const finalMp4 = path.join(OUT, 'sample-20s-desk.mp4')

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
  const browserExecutable =
    (await Promise.all(localHeadless.map(async f => ((await fs.access(f).then(() => true, () => false)) ? f : null)))).find(Boolean) ??
    undefined
  if (browserExecutable) console.log(`Using local browser -> ${browserExecutable}`)

  const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
  try {
    const comp = await selectComposition({ serveUrl, id: 'DeskSample20s', puppeteerInstance: browser })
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
          console.log(`Rendering DeskSample20s: ${pct}%`)
        }
      },
    })
  } finally {
    await browser.close({ silent: false })
  }

  await twoPassLoudnorm(rawMp4, finalMp4)
  console.log(`Mastered final MP4 -> ${finalMp4}`)

  const qaPoints: [string, number][] = [
    ['01_chart_drop_grow', cues.fCsi300Red + 8],
    ['02_divergence_in', cues.fCsi1000Crash + 22],
    ['03_divergence_sweep_ticker', cues.fTickerFeed + 8],
    ['04_clipping_highlight', cues.fHighlight + 16],
    ['05_sticky_and_arrow', cues.fRedArrow + 12],
    ['06_breakout_stamp', cues.fStampSlam + 10],
    ['07_rebound_slip', cues.fReboundSlip + 22],
    ['08_final_title_desk', duration - 12],
  ]

  const ff = ffmpegBin()
  const pngs: string[] = []
  for (const [name, f] of qaPoints) {
    const outPng = path.join(QA_DIR, `${name}.png`)
    await run(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', (f / FPS).toFixed(3), '-i', finalMp4, '-frames:v', '1', outPng])
    pngs.push(outPng)
  }

  const sheetPath = path.join(QA_DIR, 'contact-sheet-4x2.png')
  const tilePy = [
    'import sys',
    'from PIL import Image',
    'out, *imgs = sys.argv[1:]',
    'tw, th, gap = 640, 360, 12',
    'sheet = Image.new("RGB", (tw * 4 + gap * 5, th * 2 + gap * 3), (20, 16, 12))',
    'for i, p in enumerate(imgs[:8]):',
    '    im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)',
    '    sheet.paste(im, (gap + (i % 4) * (tw + gap), gap + (i // 4) * (th + gap)))',
    'sheet.save(out)',
  ].join('\n')
  await run('uv', ['run', '--with', 'pillow', 'python', '-c', tilePy, sheetPath, ...pngs])
  console.log(`Saved 8 QA frames + contact sheet -> ${sheetPath}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})

