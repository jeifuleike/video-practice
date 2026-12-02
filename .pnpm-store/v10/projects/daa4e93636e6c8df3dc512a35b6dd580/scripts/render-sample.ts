import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import { audioMix } from '../../tokens'
import { buildSampleSchedule, FPS } from '../src/lib/sampleTimeline'
import { toSrt } from '../src/lib/srt'
import { webpackOverride } from '../webpack-override'
import { ffmpegBin, ffprobeBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.resolve(ROOT, '../out')
const QA_DIR = path.join(OUT, 'qa-sample-v2')

async function twoPassLoudnorm(rawMp4: string, finalMp4: string) {
  const ff = ffmpegBin()
  const { stderr } = await run(ff, [
    '-hide_banner',
    '-i',
    rawMp4,
    '-vn',
    '-af',
    `loudnorm=I=${audioMix.targetLufs}:TP=-1.6:LRA=9:print_format=json`,
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const m = JSON.parse(stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)![0]) as Record<string, string>
  const af = `loudnorm=I=${audioMix.targetLufs}:TP=-1.6:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`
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
  // Measure final encoded MP4 loudness & true peak
  const { stderr: finalErr } = await run(ff, [
    '-hide_banner',
    '-i',
    finalMp4,
    '-vn',
    '-af',
    'loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json',
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const fm = JSON.parse(finalErr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)![0]) as Record<string, string>
  console.log(`Final MP4 loudness: I=${fm.input_i} LUFS, TP=${fm.input_tp} dBTP, LRA=${fm.input_lra}`)
  return fm
}

async function main() {
  await fs.mkdir(QA_DIR, { recursive: true })
  const schedule = buildSampleSchedule()
  const { cues, durationFrames, durationSec, s02StartFrame, s03StartFrame } = schedule

  assert.ok(durationSec >= 18 && durationSec <= 45, `Act I sample must be 18-45s, got ${durationSec.toFixed(2)}s`)
  assert.ok(cues.fStealthBand < cues.fBig8000 && cues.fBig8000 < cues.fQuestionSlam && cues.fContrastSlam < s02StartFrame, 'S01 cues must ascend')
  assert.ok(s02StartFrame < cues.fDays57 && cues.fDays57 < cues.fAmount6759 && cues.fAmount6759 < cues.fLoss4 && cues.fLoss4 < cues.fSpeed3x && cues.fSpeed3x < s03StartFrame, 'S02 cues must ascend')
  assert.ok(s03StartFrame < cues.fStateCouncil && cues.fVolume300 < cues.fCandle417 && cues.fCandle417 < cues.fReversal && cues.fReversal < cues.fThreeTimes && cues.fThreeTimes < durationFrames, 'S03 cues must ascend')

  const srtPath = path.join(OUT, 'sample-v2-act1.srt')
  await fs.writeFile(
    srtPath,
    toSrt(
      schedule.lines.map(l => ({ from: l.from, duration: l.duration, text: l.text })),
      FPS,
    ),
    'utf8',
  )
  console.log(`Wrote SRT -> ${srtPath} (${schedule.lines.length} cues)`)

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

  const rawMp4 = path.join(OUT, 'sample-v2-act1-raw.mp4')
  const finalMp4 = path.join(OUT, 'sample-v2-act1.mp4')

  const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
  try {
    const comp = await selectComposition({ serveUrl, id: 'SampleActOne', puppeteerInstance: browser })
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
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 10) * 10
        if (pct !== lastPct) {
          lastPct = pct
          console.log(`Render progress: ${pct}%`)
        }
      },
    })

    // Render 8 diagnostic keyframes across zero-spoiler S01, underwater defense progression, 300B bar lead, breakout, and profit reversal
    const shots: [string, number][] = [
      ['01_s01_8000_no_spoiler', cues.fBig8000 + 18],
      ['02_s01_question_contrast', cues.fContrastSlam + 14],
      ['03_zoom_s01_to_s02', s02StartFrame + 10],
      ['04_s02_1103_607b_loss', cues.fAmount6759 + 2],
      ['05_s02_loss_and_3x', cues.fSpeed3x + 16],
      ['06_s03_council_300b_lead', cues.fVolume300 + 14],
      ['07_s03_1127_pierce_cost', cues.fCandle417 + 64],
      ['08_s03_reversal_bridge', cues.fThreeTimes + 14],
    ]
    const stillPaths: string[] = []
    for (const [name, f] of shots) {
      const outPng = path.join(QA_DIR, `${name}.png`)
      await renderStill({
        composition: comp,
        serveUrl,
        frame: Math.max(0, Math.min(durationFrames - 1, f)),
        output: outPng,
        puppeteerInstance: browser,
      })
      stillPaths.push(outPng)
    }

    const sheetPath = path.join(QA_DIR, 'contact-sheet-4x2.png')
    const tiles = shots
      .map(([name, f], idx) => {
        const url = pathToFileURL(stillPaths[idx]).href
        return `<div class="tile"><img src="${url}" /><div class="lbl">${name} · f${f} (${(f / FPS).toFixed(2)}s)</div></div>`
      })
      .join('')
    const sheetHtml = `<!doctype html><html><body style="margin:0;background:#111318;padding:18px;font-family:'Noto Sans SC',sans-serif;">
      <style>.grid{display:grid;grid-template-columns:repeat(4,620px);gap:16px}.tile{position:relative;border:2px solid #334155}.tile img{display:block;width:620px;height:349px}.lbl{background:#111318;color:#F8FAFC;font-size:18px;font-weight:700;padding:6px 10px}</style>
      <div class="grid">${tiles}</div></body></html>`
    const htmlPath = path.join(QA_DIR, 'contact-sheet.html')
    await fs.writeFile(htmlPath, sheetHtml, 'utf8')
    const shotBin = browserExecutable ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    await run(shotBin, [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=2564,820',
      `--screenshot=${sheetPath}`,
      pathToFileURL(htmlPath).href,
    ])
    console.log(`Wrote 4x2 Contact Sheet -> ${sheetPath}`)
  } finally {
    await browser.close({ silent: false })
  }

  await twoPassLoudnorm(rawMp4, finalMp4)

  // ffprobe technical verification
  const { stdout: probeOut } = await run(ffprobeBin(), [
    '-v',
    'error',
    '-show_entries',
    'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate',
    '-of',
    'json',
    finalMp4,
  ])
  console.log('ffprobe summary:', probeOut.trim())
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
