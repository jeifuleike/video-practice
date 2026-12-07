import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import { audioMix } from '../../tokens'
import { buildFullSchedule, FPS, type SegmentSpec } from '../src/lib/fullTimeline'
import { toSrt } from '../src/lib/srt'
import { webpackOverride } from '../webpack-override'
import { ffmpegBin, ffprobeBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.resolve(ROOT, '../out')
const SEG_DIR = path.join(OUT, 'segments')
const QA_DIR = path.join(OUT, 'qa-full')
const SEAM_DIR = path.join(QA_DIR, 'seams')
const COVER_DIR = path.join(OUT, 'covers')
const CACHE_FILE = path.join(SEG_DIR, 'cache-manifest.json')
const AUDIO_MASTER = path.join(ROOT, 'public/audio/full-mix.wav')

function parseOnlyArg(): Set<string> | null {
  const arg = process.argv.find(a => a.startsWith('--only='))
  if (!arg) return null
  const items = arg
    .slice('--only='.length)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => (s.startsWith('Seg-') ? s : `Seg-${s}`))
  return items.length ? new Set(items) : null
}

const ACT_FILES: Record<1 | 2 | 3 | 4, string[]> = {
  1: ['src/scenes/ActOnePhoneStage.tsx'],
  2: ['src/scenes/ActTwoPushStage.tsx'],
  3: ['src/scenes/ActThreeCalendarStage.tsx'],
  4: ['src/scenes/ActFourOutroStage.tsx'],
}

const SHARED_FILES = [
  '../tokens.ts',
  'src/data/marketData.ts',
  'src/lib/fullTimeline.ts',
  'src/script/full-manifest.json',
  'src/components/PhoneShell.tsx',
  'src/components/ProfitCurveChart.tsx',
  'src/components/Subtitles.tsx',
  'src/scenes/FullVideoStage.tsx',
]

async function computeSegmentHash(seg: SegmentSpec, prevAct: (1 | 2 | 3 | 4) | null): Promise<string> {
  const h = createHash('sha1')
  h.update(JSON.stringify({ id: seg.id, startFrame: seg.startFrame, durationFrames: seg.durationFrames, v: 'seg-v4-pure-c' }))
  // Cross-act entry segments crossfade from prevAct's final frame, so include prevAct files in cache hash
  const deps = new Set([...SHARED_FILES, ...ACT_FILES[seg.act], ...(prevAct && prevAct !== seg.act ? ACT_FILES[prevAct] : [])])
  for (const rel of deps) {
    const abs = path.resolve(ROOT, rel)
    h.update(rel)
    h.update(await fs.readFile(abs))
  }
  return h.digest('hex').slice(0, 16)
}

interface VideoStreamInfo {
  codec_name: string
  profile: string
  width: number
  height: number
  r_frame_rate: string
  pix_fmt: string
  time_base: string
  nb_frames: string
}

async function probeVideoStream(file: string): Promise<VideoStreamInfo> {
  const { stdout } = await run(ffprobeBin(), [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=codec_name,profile,width,height,r_frame_rate,pix_fmt,time_base,nb_frames',
    '-of',
    'json',
    file,
  ])
  const parsed = JSON.parse(stdout) as { streams: VideoStreamInfo[] }
  assert.ok(parsed.streams?.length === 1, `Expected 1 video stream in ${file}`)
  return parsed.streams[0]
}

async function muxAndTwoPassLoudnorm(videoOnlyMp4: string, audioWav: string, finalMp4: string) {
  const ff = ffmpegBin()
  const targetI = audioMix.targetLufs
  // AAC encoding can cause slight true-peak rebound; TP=-1.6 guarantees final MP4 <= -1.0 dBTP
  const targetTp = -1.6
  const { stderr } = await run(ff, [
    '-hide_banner',
    '-i',
    audioWav,
    '-af',
    `loudnorm=I=${targetI}:TP=${targetTp}:LRA=9:print_format=json`,
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const m = JSON.parse(stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)![0]) as Record<string, string>
  const af = `loudnorm=I=${targetI}:TP=${targetTp}:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
  await run(ff, [
    '-y',
    '-hide_banner',
    '-i',
    videoOnlyMp4,
    '-i',
    audioWav,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-af',
    af,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-shortest',
    finalMp4,
  ])

  // Final MP4 audio measurement + silence audit
  const { stderr: verifyErr } = await run(ff, [
    '-hide_banner',
    '-i',
    finalMp4,
    '-vn',
    '-af',
    `loudnorm=I=${targetI}:TP=-1.0:LRA=9:print_format=json,silencedetect=noise=-42dB:d=2.0`,
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const v = JSON.parse(verifyErr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)![0]) as Record<string, string>
  const lufs = Number(v.input_i)
  const tp = Number(v.input_tp)
  const silenceMatches = verifyErr.match(/silence_duration:\s*([0-9.]+)/g) ?? []
  console.log(`Final MP4 Audio QA -> I=${lufs.toFixed(2)} LUFS, TP=${tp.toFixed(2)} dBTP, LRA=${v.input_lra} LU, longSilences(>=2s)=${silenceMatches.length}`)
  assert.ok(Math.abs(lufs - targetI) <= 0.55, `Final LUFS ${lufs} out of target ${targetI} ± 0.55`)
  assert.ok(tp <= -1.0, `Final true peak ${tp} exceeds -1.0 dBTP`)
  return { lufs, tp, lra: Number(v.input_lra), longSilences: silenceMatches.length }
}

async function renderHtmlContactSheet(shotBin: string, htmlPath: string, outPng: string, width: number, height: number) {
  await run(shotBin, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--screenshot=${outPng}`,
    pathToFileURL(htmlPath).href,
  ])
}

async function main() {
  await Promise.all([SEG_DIR, QA_DIR, SEAM_DIR, COVER_DIR].map(d => fs.mkdir(d, { recursive: true })))
  await fs.access(AUDIO_MASTER)

  const schedule = buildFullSchedule()
  const { segments, cues, durationFrames } = schedule
  const forceAll = process.argv.includes('--force')
  const onlySet = parseOnlyArg()

  let prevCache: Record<string, string> = {}
  try {
    prevCache = JSON.parse(await fs.readFile(CACHE_FILE, 'utf8')) as Record<string, string>
  } catch {
    prevCache = {}
  }

  const nextCache: Record<string, string> = { ...prevCache }
  const toRender: SegmentSpec[] = []
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const prevAct = i > 0 ? segments[i - 1].act : null
    const hash = await computeSegmentHash(seg, prevAct)
    const segPath = path.join(SEG_DIR, `${seg.id}.mp4`)
    const exists = await fs.access(segPath).then(() => true, () => false)
    const explicit = onlySet ? onlySet.has(seg.id) : false
    const dirty = forceAll || explicit || !exists || (!onlySet && prevCache[seg.id] !== hash)
    if (dirty) toRender.push(seg)
    nextCache[seg.id] = hash
  }

  console.log(
    `Full schedule: ${schedule.durationSec.toFixed(2)}s (${durationFrames} frames, ${segments.length} segments). Rendering ${toRender.length}/${segments.length}: ${toRender.map(s => s.id).join(', ') || 'all cached'}`,
  )

  // Write SRT & segment-index manifest
  const srtPath = path.join(OUT, 'follow-national-team-full.srt')
  await fs.writeFile(
    srtPath,
    toSrt(
      schedule.lines.map(l => ({ from: l.from, duration: l.duration, text: l.text })),
      FPS,
    ),
    'utf8',
  )
  const segIndexPath = path.join(OUT, 'segment-index.json')
  await fs.writeFile(
    segIndexPath,
    `${JSON.stringify({ durationSec: schedule.durationSec, durationFrames, fps: FPS, segments }, null, 2)}\n`,
    'utf8',
  )
  console.log(`Wrote SRT (${schedule.lines.length} cues) & segment-index.json`)

  const localHeadless = [
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1255', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1208', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]
  const browserExecutable =
    (await Promise.all(localHeadless.map(async f => ((await fs.access(f).then(() => true, () => false)) ? f : null)))).find(Boolean) ??
    undefined
  const shotBin = browserExecutable ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

  console.log('Bundling Remotion project...')
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, 'src/index.ts'),
    publicDir: path.join(ROOT, 'public'),
    webpackOverride,
  })

  const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
  const kfSheet = path.join(QA_DIR, 'contact-sheet-keyframes.png')
  try {
    // 1. Independently render each dirty 5-20s silent video segment
    for (const seg of toRender) {
      const segMp4 = path.join(SEG_DIR, `${seg.id}.mp4`)
      const comp = await selectComposition({ serveUrl, id: seg.id, puppeteerInstance: browser })
      let lastPct = -1
      console.log(`Rendering ${seg.id} (${seg.durationSec.toFixed(2)}s / ${seg.durationFrames}f, ${seg.seamContract})...`)
      await renderMedia({
        composition: comp,
        serveUrl,
        codec: 'h264',
        pixelFormat: 'yuv420p',
        colorSpace: 'bt709',
        imageFormat: 'png',
        crf: 18,
        x264Preset: 'medium',
        muted: true,
        outputLocation: segMp4,
        puppeteerInstance: browser,
        onProgress: ({ progress }) => {
          const pct = Math.floor(progress * 4) * 25
          if (pct !== lastPct) {
            lastPct = pct
            console.log(`  ${seg.id}: ${pct}%`)
          }
        },
      })
    }

    await fs.writeFile(CACHE_FILE, `${JSON.stringify(nextCache, null, 2)}\n`, 'utf8')

    // 2. Render 12 diagnostic keyframes across all 9 V4 segments
    const fullComp = await selectComposition({ serveUrl, id: 'FullVideo', puppeteerInstance: browser })
    const shots: [string, number][] = [
      ['01_s01_green45', cues.fLossBillions + 12],
      ['02_s01_trapped_q', cues.fTrappedQ + 18],
      ['03_s02_council_push', cues.fCouncilPush + 16],
      ['04_s02_flip_red', cues.fFlipRed + 18],
      ['05_s03_ding_pushes', cues.fDingPush3 + 12],
      ['06_s03_peak_153t', cues.fPeak153T + 14],
      ['07_s04_zero_push', cues.fOutflow15T + 14],
      ['08_s05a_allin_pit', cues.fAllIn108 + 16],
      ['09_s05b_pyr_235', cues.fPyrCut69 + 14],
      ['10_s06_sell_vs_hold', cues.fGreen51 + 18],
      ['11_s07_two_signals', cues.fSellPierce + 12],
      ['12_s08_mirror_outro', durationFrames - 18],
    ]
    const stillPaths: string[] = []
    for (const [name, f] of shots) {
      const outPng = path.join(QA_DIR, `${name}.png`)
      await renderStill({
        composition: fullComp,
        serveUrl,
        frame: Math.max(0, Math.min(durationFrames - 1, f)),
        output: outPng,
        puppeteerInstance: browser,
      })
      stillPaths.push(outPng)
    }
    const kfHtml = path.join(QA_DIR, 'contact-sheet-keyframes.html')
    const kfTiles = shots
      .map(
        ([name, f], idx) =>
          `<div class="tile"><img src="${pathToFileURL(stillPaths[idx]).href}" /><div class="lbl">${name} · f${f} (${(f / FPS).toFixed(2)}s)</div></div>`,
      )
      .join('')
    await fs.writeFile(
      kfHtml,
      `<!doctype html><html><body style="margin:0;background:#111318;padding:18px;font-family:'Noto Sans SC',sans-serif;">
      <style>.grid{display:grid;grid-template-columns:repeat(4,620px);gap:16px}.tile{border:2px solid #334155}.tile img{display:block;width:620px;height:349px}.lbl{background:#111318;color:#F8FAFC;font-size:18px;font-weight:700;padding:6px 10px}</style>
      <div class="grid">${kfTiles}</div></body></html>`,
      'utf8',
    )
    await renderHtmlContactSheet(shotBin, kfHtml, kfSheet, 2564, 1210)
    console.log(`Wrote 4x3 Keyframes Contact Sheet -> ${kfSheet}`)

    // 3. Render 16:9 and 3:4 covers
    for (const [id, fname] of [
      ['Cover16x9', 'cover-16x9.png'],
      ['Cover3x4', 'cover-3x4.png'],
    ] as const) {
      const cComp = await selectComposition({ serveUrl, id, puppeteerInstance: browser })
      await renderStill({
        composition: cComp,
        serveUrl,
        frame: 0,
        output: path.join(COVER_DIR, fname),
        puppeteerInstance: browser,
      })
    }
    console.log(`Wrote covers -> ${COVER_DIR}`)
  } finally {
    await browser.close({ silent: false })
  }

  // 4. Verify EVERY segment's encoding uniformity & exact frame count before lossless concat
  let refSpec: VideoStreamInfo | null = null
  let totalSegFrames = 0
  for (const seg of segments) {
    const segMp4 = path.join(SEG_DIR, `${seg.id}.mp4`)
    const info = await probeVideoStream(segMp4)
    assert.equal(info.width, 1920, `${seg.id} width mismatch`)
    assert.equal(info.height, 1080, `${seg.id} height mismatch`)
    assert.equal(info.r_frame_rate, '30/1', `${seg.id} fps mismatch`)
    assert.equal(info.pix_fmt, 'yuv420p', `${seg.id} pix_fmt mismatch`)
    assert.equal(Number(info.nb_frames), seg.durationFrames, `${seg.id} nb_frames mismatch (${info.nb_frames} vs ${seg.durationFrames})`)
    if (!refSpec) refSpec = info
    else {
      assert.equal(info.codec_name, refSpec.codec_name, `${seg.id} codec_name mismatch`)
      assert.equal(info.profile, refSpec.profile, `${seg.id} profile mismatch`)
      assert.equal(info.time_base, refSpec.time_base, `${seg.id} time_base mismatch`)
    }
    totalSegFrames += Number(info.nb_frames)
  }
  assert.equal(totalSegFrames, durationFrames, `Sum of segment frames (${totalSegFrames}) != schedule (${durationFrames})`)
  console.log(`All ${segments.length} segments verified uniform (${refSpec!.codec_name}/${refSpec!.profile}, ${refSpec!.pix_fmt}, tb=${refSpec!.time_base}, sum=${totalSegFrames}f)`)

  // 5. Extract ACTUAL last frame of Seg-Sxx & first frame of Seg-S(xx+1) from encoded segment MP4s for Seam Contact Sheet
  const ff = ffmpegBin()
  const seamPairs: { label: string; prevPng: string; nextPng: string }[] = []
  for (let i = 0; i < segments.length - 1; i++) {
    const prev = segments[i]
    const next = segments[i + 1]
    const prevPng = path.join(SEAM_DIR, `${prev.id}_last.png`)
    const nextPng = path.join(SEAM_DIR, `${next.id}_first.png`)
    await run(ff, [
      '-y',
      '-hide_banner',
      '-v',
      'error',
      '-sseof',
      '-0.12',
      '-i',
      path.join(SEG_DIR, `${prev.id}.mp4`),
      '-update',
      '1',
      prevPng,
    ])
    await run(ff, [
      '-y',
      '-hide_banner',
      '-v',
      'error',
      '-i',
      path.join(SEG_DIR, `${next.id}.mp4`),
      '-frames:v',
      '1',
      nextPng,
    ])
    seamPairs.push({ label: `${prev.id} 末帧 → ${next.id} 首帧（${next.seamContract}）`, prevPng, nextPng })
  }
  const seamHtml = path.join(QA_DIR, 'contact-sheet-seams.html')
  const seamSheet = path.join(QA_DIR, 'contact-sheet-seams.png')
  const seamRows = seamPairs
    .map(
      p => `<div class="pair"><div class="hdr">${p.label}</div><div class="imgs"><img src="${pathToFileURL(p.prevPng).href}" /><img src="${pathToFileURL(p.nextPng).href}" /></div></div>`,
    )
    .join('')
  await fs.writeFile(
    seamHtml,
    `<!doctype html><html><body style="margin:0;background:#111318;padding:18px;font-family:'Noto Sans SC',sans-serif;">
    <style>.grid{display:grid;grid-template-columns:repeat(3,860px);gap:16px}.pair{border:2px solid #475569;background:#0B0E14}.hdr{color:#FDE047;font-size:18px;font-weight:700;padding:6px 10px}.imgs{display:flex;gap:4px;padding:4px}.imgs img{display:block;width:424px;height:238px}</style>
    <div class="grid">${seamRows}</div></body></html>`,
    'utf8',
  )
  await renderHtmlContactSheet(shotBin, seamHtml, seamSheet, 2652, 980)
  console.log(`Wrote ${seamPairs.length}-Seam Boundary Contact Sheet -> ${seamSheet}`)

  // 6. Lossless video concat (-c:v copy) -> video-only MP4
  const listFile = path.join(SEG_DIR, 'segments.txt')
  const listBody = segments.map(s => `file '${path.join(SEG_DIR, `${s.id}.mp4`).replace(/\\/g, '/')}'`).join('\n') + '\n'
  await fs.writeFile(listFile, listBody, 'utf8')
  const videoOnlyMp4 = path.join(OUT, 'follow-national-team-video-only.mp4')
  await run(ff, ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', listFile, '-map', '0:v:0', '-c:v', 'copy', '-an', videoOnlyMp4])
  const concatInfo = await probeVideoStream(videoOnlyMp4)
  assert.equal(Number(concatInfo.nb_frames), durationFrames, `Concat video frame count mismatch (${concatInfo.nb_frames} vs ${durationFrames})`)
  console.log(`Lossless concat verified -> ${videoOnlyMp4} (${concatInfo.nb_frames} frames)`)

  // 7. Mux continuous full-mix.wav + global two-pass loudnorm (TP=-1.6)
  const finalMp4 = path.join(OUT, 'follow-national-team-full.mp4')
  const audioQa = await muxAndTwoPassLoudnorm(videoOnlyMp4, AUDIO_MASTER, finalMp4)

  // 8. Final ffprobe verification
  const { stdout: probeOut } = await run(ffprobeBin(), [
    '-v',
    'error',
    '-show_entries',
    'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,nb_frames,duration',
    '-of',
    'json',
    finalMp4,
  ])
  const finalProbe = JSON.parse(probeOut) as { format: { duration: string }; streams: { codec_type: string; duration: string }[] }
  const vDur = Number(finalProbe.streams.find(s => s.codec_type === 'video')?.duration ?? 0)
  const aDur = Number(finalProbe.streams.find(s => s.codec_type === 'audio')?.duration ?? 0)
  assert.ok(Math.abs(vDur - aDur) < 0.12, `A/V duration drift too high: v=${vDur}s a=${aDur}s`)
  console.log(`Final MP4 verified -> ${finalMp4} | v=${vDur.toFixed(2)}s, a=${aDur.toFixed(2)}s, drift=${Math.abs(vDur - aDur).toFixed(3)}s`)
  console.log(JSON.stringify({ finalMp4, srtPath, segIndexPath, kfSheet, seamSheet, audioQa }, null, 2))
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
