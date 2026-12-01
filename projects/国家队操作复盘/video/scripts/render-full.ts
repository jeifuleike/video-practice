import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, selectComposition } from '@remotion/renderer'
import { buildDeskSchedule } from '../src/lib/deskTimeline'
import { buildMergedSubtitles, getAllChapters, getChapter } from '../src/lib/fullTimeline'
import { toSrt } from '../src/lib/srt'
import { FPS } from '../src/lib/timeline'
import { webpackOverride } from '../webpack-override'
import { ffmpegBin, ffprobeBin } from './ffmpeg-bin'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PROJ = path.resolve(ROOT, '..')
const OUT = path.join(PROJ, 'out')
const CH_DIR = path.join(OUT, 'chapters')
const QA_DIR = path.join(OUT, 'qa-full')


type ChapterTarget = {
  key: string
  chapterId: string
  compositionId: string
  file: string
  qaFractions?: number[]
}

const CHAPTERS: ChapterTarget[] = [
  { key: 'ch0', chapterId: 'desk-open', compositionId: 'DeskSample20s', file: 'ch0-open.mp4' },
  {
    key: 'ch1',
    chapterId: 'ch1-2023',
    compositionId: 'Ch1Trial2023',
    file: 'ch1-2023.mp4',
    qaFractions: [0.015, 0.14, 0.28, 0.44, 0.56, 0.7, 0.84, 0.96],
  },
  {
    key: 'ch2',
    chapterId: 'ch2-2024',
    compositionId: 'Ch2StopBleed2024',
    file: 'ch2-2024.mp4',
    qaFractions: [0.015, 0.14, 0.41, 0.49, 0.64, 0.74, 0.86, 0.96],
  },
  {
    key: 'ch3',
    chapterId: 'ch3-2025',
    compositionId: 'Ch3JointDefense2025',
    file: 'ch3-2025.mp4',
    qaFractions: [0.015, 0.21, 0.3, 0.44, 0.58, 0.7, 0.84, 0.96],
  },
  {
    key: 'ch4',
    chapterId: 'ch4-2026',
    compositionId: 'Ch4Framework2026',
    file: 'ch4-2026.mp4',
    qaFractions: [0.015, 0.14, 0.3, 0.42, 0.56, 0.68, 0.82, 0.96],
  },
]

function run(cmd: string, args: string[], cwd?: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, windowsHide: true })
    let stdout = ''
    let stderr = ''
    p.stdout.on('data', d => (stdout += d.toString()))
    p.stderr.on('data', d => (stderr += d.toString()))
    p.on('error', reject)
    p.on('close', code => {
      if (code === 0) resolve({ stdout, stderr })
      else reject(new Error(`${path.basename(cmd)} exited ${code}\n${stderr.slice(-1400)}`))
    })
  })
}

async function exists(p: string) {
  return fs.access(p).then(
    () => true,
    () => false,
  )
}

async function probeDuration(file: string): Promise<number> {
  const { stdout } = await run(ffprobeBin(), [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=nw=1:nk=1',
    file,
  ])
  return Number.parseFloat(stdout.trim())
}

async function makeContactSheet(mp4: string, durationSec: number, fractions: number[], outSheet: string) {
  const ff = ffmpegBin()
  const tmpPngs: string[] = []
  for (let i = 0; i < fractions.length; i++) {
    const t = Math.max(0.05, Math.min(durationSec - 0.1, durationSec * fractions[i]))
    const framePng = outSheet.replace('.png', `_f${i}.png`)
    await run(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', t.toFixed(3), '-i', mp4, '-frames:v', '1', framePng])
    tmpPngs.push(framePng)
  }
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
  await run('uv', ['run', '--with', 'pillow', 'python', '-c', tilePy, outSheet, ...tmpPngs])
  for (const p of tmpPngs) await fs.unlink(p).catch(() => {})
}

async function concatAndMaster(chapterPaths: string[], chapterSecs: number[], finalMp4: string) {
  const ff = ffmpegBin()
  const listPath = path.join(CH_DIR, 'concat-list.txt')
  await fs.writeFile(
    listPath,
    chapterPaths.map((p, i) => `file '${path.basename(p)}'\nduration ${chapterSecs[i].toFixed(6)}`).join('\n') + '\n',
    'utf8',
  )

  const videoOnly = path.join(CH_DIR, 'full-video-only.mp4')
  const audioWav = path.join(CH_DIR, 'full-audio-raw.wav')

  console.log('Concatenating video streams losslessly (exact CFR 30fps)...')
  await run(ff, ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', listPath, '-an', '-c:v', 'copy', '-video_track_timescale', '30000', videoOnly], CH_DIR)

  console.log('Concatenating chapter audio sample-accurately (trimmed to exact video frames)...')
  const aInputs = chapterPaths.flatMap(p => ['-i', p])
  const aTrim = chapterSecs.map((s, i) => `[${i}:a]atrim=0:${s.toFixed(6)},asetpts=PTS-STARTPTS[a${i}]`).join(';')
  const aConcat = `${aTrim};` + chapterPaths.map((_, i) => `[a${i}]`).join('') + `concat=n=${chapterPaths.length}:v=0:a=1[aout]`
  await run(ff, ['-y', '-hide_banner', ...aInputs, '-filter_complex', aConcat, '-map', '[aout]', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', audioWav])

  const vDur = await probeDuration(videoOnly)
  const aDur = await probeDuration(audioWav)
  console.log(`Concat durations -> video=${vDur.toFixed(2)}s, audio=${aDur.toFixed(2)}s (diff=${Math.abs(vDur - aDur).toFixed(3)}s)`)
  assert.ok(Math.abs(vDur - aDur) < 0.25, `Video/audio concat drift too large: ${vDur} vs ${aDur}`)

  console.log('Running two-pass broadcast loudnorm (I=-14, TP=-1.5, LRA=9)...')
  const pass1 = await run(ff, ['-hide_banner', '-i', audioWav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json', '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null'])
  const jsonMatch = pass1.stderr.match(/\{[\s\S]*"input_i"[\s\S]*\}/)
  if (!jsonMatch) throw new Error(`loudnorm pass1 JSON missing:\n${pass1.stderr.slice(-800)}`)
  const m = JSON.parse(jsonMatch[0]) as Record<string, string>
  const af = `loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`
  console.log('Applying pass-2 loudnorm and muxing final mastered MP4...')
  await run(ff, ['-y', '-hide_banner', '-i', videoOnly, '-i', audioWav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', '-shortest', finalMp4])

  await Promise.all([videoOnly, audioWav].map(f => fs.unlink(f).catch(() => {})))
}

async function main() {
  const args = process.argv.slice(2)
  const onlyArg = args.find(a => a.startsWith('--only='))?.slice('--only='.length)
  const onlySet = onlyArg ? new Set(onlyArg.split(',').map(s => s.trim())) : null
  const skipExisting = args.includes('--skip-existing')

  await fs.mkdir(CH_DIR, { recursive: true })
  await fs.mkdir(QA_DIR, { recursive: true })

  // Assert schedule & asset invariants before rendering
  const allChapters = getAllChapters()
  assert.strictEqual(allChapters.length, 5, 'Expected 5 chapters')
  const desk0 = buildDeskSchedule()
  const full0 = getChapter('desk-open')
  assert.strictEqual(desk0.duration, full0.duration, `Ch0 duration mismatch: desk=${desk0.duration} vs full=${full0.duration}`)

  let totalFrames = 0
  for (const ch of allChapters) {
    assert.ok(ch.duration > 15 * FPS, `Chapter ${ch.id} unexpectedly short: ${ch.duration}`)
    totalFrames += ch.duration
    let prev = -1
    for (const line of ch.lines) {
      assert.ok(line.from > prev, `Non-monotonic line start in ${ch.id}:${line.id}`)
      assert.ok(line.from + line.duration <= ch.duration, `Line overflows chapter in ${ch.id}:${line.id}`)
      assert.ok(line.audio, `Missing audio path in ${ch.id}:${line.id}`)
      const audioAbs = path.join(ROOT, 'public', line.audio)
      assert.ok(await exists(audioAbs), `Missing audio file on disk: ${audioAbs}`)
      prev = line.from
    }
  }
  const sfxNames = [
    'folder-flip', 'paper-drop', 'paper-slide', 'paper-sweep', 'tape-stick', 'pin-click',
    'ticker-feed', 'marker-stroke', 'stamp-slam', 'whoosh-pan', 'thump-low', 'desk-bed', 'desk-bed-long',
  ]
  for (const s of sfxNames) {
    const p = path.join(ROOT, 'public', 'audio', 'sfx-desk', `${s}.wav`)
    assert.ok(await exists(p), `Missing SFX asset: ${p}`)
  }

  console.log(`All 5 chapter schedules & 37 audio + 13 SFX assets verified: total ${(totalFrames / FPS).toFixed(2)}s (${totalFrames} frames)`)
  for (const ch of allChapters) {
    console.log(`  ${ch.id.padEnd(10)} ${String(ch.duration).padStart(5)}f  (${(ch.duration / FPS).toFixed(2)}s)  ${ch.lines.length} lines`)
  }

  const mergedSubs = buildMergedSubtitles()
  const srtPath = path.join(OUT, '国家队三年操盘进化史-完整版.srt')
  await fs.writeFile(srtPath, toSrt(mergedSubs), 'utf8')
  console.log(`Exported full-film SRT -> ${srtPath} (${mergedSubs.length} cues)`)

  const toRender = CHAPTERS.filter(t => {
    if (onlySet && !onlySet.has(t.key)) return false
    return true
  })

  let needBundle = false
  for (const t of toRender) {
    const outPath = path.join(CH_DIR, t.file)
    if (!skipExisting || !(await exists(outPath))) {
      needBundle = true
      break
    }
  }

  if (needBundle) {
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
      (await Promise.all(localHeadless.map(async f => ((await exists(f)) ? f : null)))).find(Boolean) ?? undefined
    if (browserExecutable) console.log(`Using local Chrome headless shell -> ${browserExecutable}`)

    const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
    try {
      for (const target of toRender) {
        const outFile = path.join(CH_DIR, target.file)
        if (skipExisting && (await exists(outFile))) {
          console.log(`Skipping existing ${target.file}`)
          continue
        }
        const comp = await selectComposition({ serveUrl, id: target.compositionId, puppeteerInstance: browser })
        let lastPct = -1
        const t0 = Date.now()
        await renderMedia({
          composition: comp,
          serveUrl,
          codec: 'h264',
          pixelFormat: 'yuv420p',
          colorSpace: 'bt709',
          imageFormat: 'jpeg',
          jpegQuality: 92,
          outputLocation: outFile,
          puppeteerInstance: browser,
          concurrency: 6,
          onProgress: ({ progress }) => {
            const pct = Math.floor(progress * 5) * 20
            if (pct !== lastPct) {
              lastPct = pct
              console.log(`  [${target.key}] ${target.compositionId}: ${pct}%`)
            }
          },
        })
        console.log(`Rendered ${target.file} in ${((Date.now() - t0) / 1000).toFixed(1)}s`)
      }
    } finally {
      await browser.close({ silent: false })
    }
  }

  // Generate 4x2 QA contact sheets for Ch1..Ch4
  for (const target of toRender) {
    if (!target.qaFractions) continue
    const chFile = path.join(CH_DIR, target.file)
    if (!(await exists(chFile))) continue
    const ch = getChapter(target.chapterId)
    const sheet = path.join(QA_DIR, `${target.key}-sheet.png`)
    await makeContactSheet(chFile, ch.duration / FPS, target.qaFractions, sheet)
    console.log(`Saved QA sheet -> ${sheet}`)
  }

  // Concat & master if all 5 chapters exist on disk
  const chapterPaths = CHAPTERS.map(t => path.join(CH_DIR, t.file))
  const allPresent = (await Promise.all(chapterPaths.map(exists))).every(Boolean)
  if (allPresent) {
    const finalMp4 = path.join(OUT, '国家队三年操盘进化史-完整版.mp4')
    const chapterSecs = CHAPTERS.map(t => getChapter(t.chapterId).duration / FPS)
    await concatAndMaster(chapterPaths, chapterSecs, finalMp4)
    const finalDur = await probeDuration(finalMp4)
    console.log(`DONE -> ${finalMp4} (${finalDur.toFixed(2)}s)`)
  } else {
    console.log('Skipping final concat because not all 5 chapter files are rendered yet.')
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})