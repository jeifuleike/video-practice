import { audioMix, videoSpec } from '../../../tokens'
import manifestRaw from '../script/full-manifest.json'
import { fullLines } from '../script/fullScript'
import type { ScriptLine, SpeechTiming, TtsManifest } from '../script/types'

export const FPS = videoSpec.fps
export const BAR_SEC = (60 / audioMix.bpm) * 4

const manifest = manifestRaw as TtsManifest

export type FullSfxKind =
  | 'whoosh'
  | 'wipe-whoosh'
  | 'impact-hit'
  | 'tick-pop'
  | 'bass-hit'
  | 'sonar-pulse'
  | 'riser-short'
  | 'down-sweep'
  | 'cash-chime'
  | 'outro-sting'

export interface FullSfxCue {
  id: string
  kind: FullSfxKind
  timeSec: number
  frame: number
  gain: number
}

export interface ScheduledFullLine extends ScriptLine {
  file: string
  startSec: number
  spokenEndSec: number
  clipDurSec: number
  from: number
  duration: number
  speech: SpeechTiming
}

export interface SegmentSpec {
  id: string
  sceneId: string
  act: 1 | 2 | 3 | 4
  field: 'obsidian'
  startFrame: number
  endFrame: number
  durationFrames: number
  startSec: number
  endSec: number
  durationSec: number
  seamContract: string
  entryBoundary: string
  exitBoundary: string
}

export interface FullSchedule {
  durationSec: number
  durationFrames: number
  s02StartSec: number
  s02StartFrame: number
  s03StartSec: number
  s03StartFrame: number
  muffleWindows: [number, number][]
  segments: SegmentSpec[]
  lines: ScheduledFullLine[]
  sfx: FullSfxCue[]
  cues: {
    // Act I (S01-S02): Phone holdings underwater -> 11-27 flip red
    fBuyStart: number
    fStillDrop: number
    fAddPos: number
    fGreen45: number
    fLossBillions: number
    fTrappedQ: number
    fS02Start: number
    fCouncilPush: number
    fBigCandle: number
    fCrossCost: number
    fFlipRed: number
    fThreeYearsBridge: number
    // Act II (S03-S04): Rapid 3-push ding-ding-ding -> 0 Push silent sell
    fS03Start: number
    fHistPanic: number
    fDingPush1: number
    fDingPush2: number
    fDingPush3: number
    fBuyBottom: number
    fPeak153T: number
    fS04Start: number
    fHighSell: number
    fPhoneQuiet: number
    fZeroNotice: number
    fPierceBase: number
    fOutflow15T: number
    // Act III (S05a-S05b-S06): Dual phones live profit curve (All-in vs 2-3-5 Pyramid)
    fS05Start: number
    fYour100k: number
    fAllInBuy: number
    fAllIn9044: number
    fAllIn108: number
    fS05bStart: number
    fPyrStart: number
    fPyrBuy1: number
    fPyrBuy2: number
    fPyrBuy3: number
    fPyrWorst: number
    fPyrCut69: number
    fS06Start: number
    fMissRally: number
    fExtra10k: number
    fSell159k: number
    fMissSell: number
    fLost23k: number
    fGreen51: number
    fHold3Years: number
    // Act IV (S07-S08): Two public signals -> Mirror callback outro
    fS07Start: number
    fTwoSignals: number
    fBuySignal: number
    fSellSignal: number
    fSellPierce: number
    fS08Start: number
    fNowRed: number
    fGreenChoice: number
    fWillFollow: number
  }
}

function secToFrame(s: number) {
  return Math.round(s * FPS)
}

function findWordOffset(speech: SpeechTiming, needle: string, fallbackRatio = 0.5): number {
  const exact = speech.words.find(w => w.text.includes(needle))
  if (exact) return exact.from
  const joined = speech.words.map(w => w.text).join('')
  const idx = joined.indexOf(needle)
  if (idx >= 0) {
    let acc = 0
    for (const w of speech.words) {
      if (idx < acc + w.text.length) return w.from
      acc += w.text.length
    }
  }
  const last = speech.words.at(-1)?.to ?? 1
  return last * fallbackRatio
}

let cachedSchedule: FullSchedule | null = null

export function buildFullSchedule(): FullSchedule {
  if (cachedSchedule) return cachedSchedule

  const byId = new Map(fullLines.map(l => [l.id, l]))
  const getEntry = (id: string) => {
    const line = byId.get(id)
    const entry = manifest[id]
    if (!line || !entry) throw new Error(`Missing full-manifest entry for ${id}`)
    const lastWordEnd = entry.speech.words.at(-1)?.to ?? entry.seconds
    const clipDurSec = Math.min(entry.seconds, lastWordEnd + 0.14)
    return { line, entry, clipDurSec }
  }

  // V4 9 independent 8.5-16.1s segments aligned cleanly to 112 BPM musical bars (46.0 bars = 98.57s / 2957 frames)
  const rawSegments: Omit<SegmentSpec, 'durationFrames' | 'startSec' | 'endSec' | 'durationSec'>[] = [
    {
      id: 'Seg-S01',
      sceneId: 'S01',
      act: 1,
      field: 'obsidian',
      startFrame: 0,
      endFrame: 386,
      seamContract: '单手机淡入起手',
      entryBoundary: '深石墨舞台单手机淡入，10-13 起日K推进',
      exitBoundary: '锁止于 11-26 浮亏 -198.9亿 / -3.81% 零剧透静帧',
    },
    {
      id: 'Seg-S02',
      sceneId: 'S02',
      act: 1,
      field: 'obsidian',
      startFrame: 386,
      endFrame: 707,
      seamContract: '同机无缝续接',
      entryBoundary: '像素一致承接 S01 末帧，国常会快讯滑出、大阳线穿破成本线翻红',
      exitBoundary: '翻红 +10.1亿 定格并引出前三年套路',
    },
    {
      id: 'Seg-S03',
      sceneId: 'S03',
      act: 2,
      field: 'obsidian',
      startFrame: 707,
      endFrame: 996,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S02 末帧平滑溶入双图历史手机与推送舞台',
      exitBoundary: '沪深300 买1/2/3 + 持仓 1.53万亿 + 3 条亮白推送定格',
    },
    {
      id: 'Seg-S04',
      sceneId: 'S04',
      act: 2,
      field: 'obsidian',
      startFrame: 996,
      endFrame: 1286,
      seamContract: '同机静默反转',
      entryBoundary: '像素一致承接 S03 末帧，手机翻暗屏、虚线框 0 条推送亮起',
      exitBoundary: '上图高位 5060、下图持仓垂直跌穿红虚线底仓定格',
    },
    {
      id: 'Seg-S05a',
      sceneId: 'S05a',
      act: 3,
      field: 'obsidian',
      startFrame: 1286,
      endFrame: 1591,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S04 末帧平滑展开双手机 510300.SH 首年实时收益曲线',
      exitBoundary: '左手机一把打满深绿坑 -9,044 / 水下 108 天定格',
    },
    {
      id: 'Seg-S05b',
      sceneId: 'S05b',
      act: 3,
      field: 'obsidian',
      startFrame: 1591,
      endFrame: 1913,
      seamContract: '同台无缝续接',
      entryBoundary: '像素一致承接 S05a 末帧，右手机 2-3-5 条件单三买点依次点亮',
      exitBoundary: '2-3-5 最深 -2,802（少亏 69% / 水下 51 天）双机对照定格',
    },
    {
      id: 'Seg-S06',
      sceneId: 'S06',
      act: 3,
      field: 'obsidian',
      startFrame: 1913,
      endFrame: 2395,
      seamContract: '同台无缝续接',
      entryBoundary: '双手机原位平滑拉远至 3 年全周期，右下卖法卡展开',
      exitBoundary: '跟卖 ¥159,261 vs 死拿 ¥136,135（丢 ¥23,126）与首年水下 51 天定格',
    },
    {
      id: 'Seg-S07',
      sceneId: 'S07',
      act: 4,
      field: 'obsidian',
      startFrame: 2395,
      endFrame: 2668,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S06 末帧平滑收拢回单手机公开信号备忘清单',
      exitBoundary: '买/卖两条公开信号依次勾选定格',
    },
    {
      id: 'Seg-S08',
      sceneId: 'S08',
      act: 4,
      field: 'obsidian',
      startFrame: 2668,
      endFrame: 2957,
      seamContract: '同机镜像收束',
      entryBoundary: '单手机镜像展示当下刚翻红 + 2-3-5 实时曲线，右侧展开互动尾卡',
      exitBoundary: '互动问句与合规注脚定格，精确落 Bar 46 干净收拍',
    },
  ]

  const segments: SegmentSpec[] = rawSegments.map(s => ({
    ...s,
    durationFrames: s.endFrame - s.startFrame,
    startSec: s.startFrame / FPS,
    endSec: s.endFrame / FPS,
    durationSec: (s.endFrame - s.startFrame) / FPS,
  }))

  const durationFrames = segments[segments.length - 1].endFrame
  const durationSec = durationFrames / FPS

  // V4 tight-paced schedule: 0.46-0.70s regular breaths + 2 signature dramatic pauses (s01-03 1.08s, s04-01 1.02s)
  const starts: Record<string, number> = {
    's01-01': 0.22,
    's01-02': 3.67,
    's01-03': 9.4,
    's02-01': 13.0,
    's02-02': 17.38,
    's02-03': 20.02,
    's03-01': 23.82,
    's03-02': 28.73,
    's04-01': 33.34,
    's04-02': 37.94,
    's05-01': 43.14,
    's05-02': 47.62,
    's05-03': 53.06,
    's05-04': 58.85,
    's06-01': 63.85,
    's06-02': 69.18,
    's06-03': 74.56,
    's07-01': 79.96,
    's07-02': 83.74,
    's08-01': 89.08,
    's08-02': 92.88,
  }

  const lines: ScheduledFullLine[] = fullLines.map(base => {
    const { entry, clipDurSec } = getEntry(base.id)
    const startSec = starts[base.id]
    if (startSec === undefined) throw new Error(`Missing startSec for ${base.id}`)
    const spokenEndSec = startSec + clipDurSec
    return {
      ...base,
      file: entry.file,
      startSec,
      spokenEndSec,
      clipDurSec,
      from: secToFrame(startSec),
      duration: Math.max(1, secToFrame(spokenEndSec) - secToFrame(startSec)),
      speech: entry.speech,
    }
  })

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    if (seg.durationSec < 5 || seg.durationSec > 20) {
      throw new Error(`Segment ${seg.id} duration ${seg.durationSec.toFixed(2)}s outside 5-20s contract`)
    }
    if (i === 0 && seg.startFrame !== 0) throw new Error('First segment must start at frame 0')
    if (i > 0 && seg.startFrame !== segments[i - 1].endFrame) {
      throw new Error(`Non-contiguous segment boundary between ${segments[i - 1].id} and ${seg.id}`)
    }
  }
  const segByScene = new Map(segments.map(s => [s.sceneId, s]))
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const seg = segByScene.get(line.sceneId)!
    if (line.startSec < seg.startSec || line.spokenEndSec > seg.endSec - 0.35) {
      throw new Error(
        `Line ${line.id} [${line.startSec.toFixed(2)}..${line.spokenEndSec.toFixed(2)}] violates ${seg.id} [${seg.startSec.toFixed(2)}..${seg.endSec.toFixed(2)}]`,
      )
    }
    if (i > 0 && line.startSec < lines[i - 1].spokenEndSec + 0.45) {
      throw new Error(
        `Insufficient breath pause (${(line.startSec - lines[i - 1].spokenEndSec).toFixed(2)}s) before ${line.id}`,
      )
    }
  }

  const lineMap = new Map(lines.map(l => [l.id, l]))
  // Verify two signature V4 dramatic pauses (>= 0.95s)
  const pauseAfterTrapped = lineMap.get('s02-01')!.startSec - lineMap.get('s01-03')!.spokenEndSec
  const pauseAfterQuiet = lineMap.get('s04-02')!.startSec - lineMap.get('s04-01')!.spokenEndSec
  if (pauseAfterTrapped < 0.95 || pauseAfterQuiet < 0.95) {
    throw new Error(`Signature dramatic pauses too short: trapped=${pauseAfterTrapped.toFixed(2)}s, quiet=${pauseAfterQuiet.toFixed(2)}s`)
  }

  const at = (id: string, needle: string, fallback = 0.5) => {
    const l = lineMap.get(id)!
    return l.startSec + findWordOffset(l.speech, needle, fallback)
  }

  const s02StartFrame = segByScene.get('S02')!.startFrame
  const s02StartSec = s02StartFrame / FPS
  const s03StartFrame = segByScene.get('S03')!.startFrame
  const s03StartSec = s03StartFrame / FPS

  // Word-synced event timestamps (V4 21-line script)
  const tBuyStart = at('s01-01', '开始', 0.2)
  const tStillDrop = at('s01-01', '指数', 0.65)
  const tAddPos = at('s01-02', '笔', 0.14)
  const tGreen45 = at('s01-02', '四十五', 0.62)
  const tLossBillions = at('s01-02', '几百亿', 0.85)
  const tTrappedQ = at('s01-03', '被套', 0.68)

  const tCouncilPush = at('s02-01', '快讯', 0.32)
  const tBigCandle = at('s02-01', '大阳线', 0.68)
  const tCrossCost = at('s02-01', '起来', 0.88)
  const tFlipRed = at('s02-02', '翻红', 0.72)
  const tThreeYearsBridge = at('s02-03', '前三年', 0.35)

  const tHistPanic = at('s03-01', '恐慌', 0.35)
  const tDingPush1 = at('s03-01', '叮叮', 0.64)
  const tDingPush2 = tDingPush1 + 0.45
  const tDingPush3 = tDingPush1 + 0.9
  const tBuyBottom = at('s03-02', '抄底', 0.3)
  const tPeak153T = at('s03-02', '一点五万亿', 0.72)

  const tS04Start = segByScene.get('S04')!.startSec
  const tHighSell = at('s04-01', '高位', 0.18)
  const tPhoneQuiet = at('s04-01', '哑', 0.82)
  const tZeroNotice = at('s04-02', '公告', 0.12)
  const tPierceBase = at('s04-02', '卖', 0.42)
  const tOutflow15T = at('s04-02', '一点五万亿', 0.74)

  const tS05Start = segByScene.get('S05a')!.startSec
  const tYour100k = at('s05-01', '十万', 0.12)
  const tAllInBuy = at('s05-02', '打满', 0.1)
  const tAllIn9044 = at('s05-02', '九千', 0.5)
  const tAllIn108 = at('s05-02', '一百多', 0.78)
  const tS05bStart = segByScene.get('S05b')!.startSec
  const tPyrStart = at('s05-03', '二三五', 0.1)
  const tPyrBuy1 = at('s05-03', '两万', 0.47)
  const tPyrBuy2 = at('s05-03', '百分之五', 0.68)
  const tPyrBuy3 = at('s05-03', '加仓', 0.88)
  const tPyrWorst = at('s05-04', '两千八', 0.45)
  const tPyrCut69 = at('s05-04', '七成', 0.86)

  const tS06Start = segByScene.get('S06')!.startSec
  const tMissRally = at('s06-01', '踏空', 0.33)
  const tExtra10k = at('s06-01', '一万', 0.88)
  const tSell159k = at('s06-02', '十六万', 0.34)
  const tMissSell = at('s06-02', '漏', 0.52)
  const tLost23k = at('s06-02', '两万三', 0.84)
  const tGreen51 = at('s06-03', '五十', 0.52)
  const tHold3Years = at('s06-03', '三', 0.85)

  const tS07Start = segByScene.get('S07')!.startSec
  const tTwoSignals = at('s07-01', '公开', 0.6)
  const tBuySignal = at('s07-02', '恐慌', 0.14)
  const tSellSignal = at('s07-02', '卖', 0.52)
  const tSellPierce = at('s07-02', '底', 0.86)

  const tS08Start = segByScene.get('S08')!.startSec
  const tNowRed = at('s08-01', '翻红', 0.44)
  const tGreenChoice = at('s08-02', '绿灯', 0.66)
  const tWillFollow = at('s08-02', '敢', 0.54)

  const muffleWindows: [number, number][] = [
    [tTrappedQ + 0.35, s02StartSec],
    [tS04Start - 0.65, tZeroNotice],
    [tMissSell - 0.3, tGreen51],
  ]

  const rawSfx: Omit<FullSfxCue, 'frame'>[] = [
    { id: 'sfx-open-whoosh', kind: 'whoosh', timeSec: 0.05, gain: 0.42 },
    { id: 'sfx-buy-tick', kind: 'tick-pop', timeSec: tBuyStart, gain: 0.46 },
    { id: 'sfx-green45-sonar', kind: 'sonar-pulse', timeSec: tGreen45, gain: 0.54 },
    { id: 'sfx-council-push', kind: 'tick-pop', timeSec: tCouncilPush, gain: 0.64 },
    { id: 'sfx-candle-bass', kind: 'bass-hit', timeSec: tBigCandle, gain: 0.78 },
    { id: 'sfx-flip-chime', kind: 'cash-chime', timeSec: tFlipRed, gain: 0.74 },
    { id: 'sfx-s03-enter', kind: 'wipe-whoosh', timeSec: s03StartSec, gain: 0.34 },
    { id: 'sfx-push1-tick', kind: 'tick-pop', timeSec: tDingPush1, gain: 0.6 },
    { id: 'sfx-push2-tick', kind: 'tick-pop', timeSec: tDingPush2, gain: 0.62 },
    { id: 'sfx-push3-tick', kind: 'tick-pop', timeSec: tDingPush3, gain: 0.64 },
    { id: 'sfx-153t-impact', kind: 'impact-hit', timeSec: tPeak153T, gain: 0.74 },
    { id: 'sfx-s04-riser', kind: 'riser-short', timeSec: tS04Start - 0.85, gain: 0.4 },
    { id: 'sfx-quiet-sonar', kind: 'sonar-pulse', timeSec: tPhoneQuiet, gain: 0.58 },
    { id: 'sfx-pierce-down', kind: 'down-sweep', timeSec: tPierceBase, gain: 0.64 },
    { id: 'sfx-outflow-bass', kind: 'bass-hit', timeSec: tOutflow15T, gain: 0.74 },
    { id: 'sfx-s05-enter', kind: 'wipe-whoosh', timeSec: tS05Start, gain: 0.36 },
    { id: 'sfx-allin-down', kind: 'down-sweep', timeSec: tAllIn9044, gain: 0.62 },
    { id: 'sfx-pyr1-tick', kind: 'tick-pop', timeSec: tPyrBuy1, gain: 0.52 },
    { id: 'sfx-pyr2-tick', kind: 'tick-pop', timeSec: tPyrBuy2, gain: 0.56 },
    { id: 'sfx-pyr3-tick', kind: 'tick-pop', timeSec: tPyrBuy3, gain: 0.6 },
    { id: 'sfx-pyr-chime', kind: 'cash-chime', timeSec: tPyrCut69, gain: 0.6 },
    { id: 'sfx-extra10k-bass', kind: 'bass-hit', timeSec: tExtra10k, gain: 0.74 },
    { id: 'sfx-extra10k-chime', kind: 'cash-chime', timeSec: tExtra10k, gain: 0.72 },
    { id: 'sfx-lost23k-down', kind: 'down-sweep', timeSec: tMissSell, gain: 0.66 },
    { id: 'sfx-green51-sonar', kind: 'sonar-pulse', timeSec: tGreen51, gain: 0.54 },
    { id: 'sfx-3y-impact', kind: 'impact-hit', timeSec: tHold3Years, gain: 0.66 },
    { id: 'sfx-s07-enter', kind: 'wipe-whoosh', timeSec: tS07Start, gain: 0.34 },
    { id: 'sfx-buysig-tick', kind: 'tick-pop', timeSec: tBuySignal, gain: 0.58 },
    { id: 'sfx-sellsig-tick', kind: 'tick-pop', timeSec: tSellSignal, gain: 0.58 },
    { id: 'sfx-s08-chime', kind: 'cash-chime', timeSec: tNowRed, gain: 0.56 },
    { id: 'sfx-outro-sting', kind: 'outro-sting', timeSec: durationSec - 1.35, gain: 0.64 },
  ]

  cachedSchedule = {
    durationSec,
    durationFrames,
    s02StartSec,
    s02StartFrame,
    s03StartSec,
    s03StartFrame,
    muffleWindows,
    segments,
    lines,
    sfx: rawSfx.map(s => ({ ...s, frame: secToFrame(s.timeSec) })),
    cues: {
      fBuyStart: secToFrame(tBuyStart),
      fStillDrop: secToFrame(tStillDrop),
      fAddPos: secToFrame(tAddPos),
      fGreen45: secToFrame(tGreen45),
      fLossBillions: secToFrame(tLossBillions),
      fTrappedQ: secToFrame(tTrappedQ),
      fS02Start: s02StartFrame,
      fCouncilPush: secToFrame(tCouncilPush),
      fBigCandle: secToFrame(tBigCandle),
      fCrossCost: secToFrame(tCrossCost),
      fFlipRed: secToFrame(tFlipRed),
      fThreeYearsBridge: secToFrame(tThreeYearsBridge),
      fS03Start: s03StartFrame,
      fHistPanic: secToFrame(tHistPanic),
      fDingPush1: secToFrame(tDingPush1),
      fDingPush2: secToFrame(tDingPush2),
      fDingPush3: secToFrame(tDingPush3),
      fBuyBottom: secToFrame(tBuyBottom),
      fPeak153T: secToFrame(tPeak153T),
      fS04Start: secToFrame(tS04Start),
      fHighSell: secToFrame(tHighSell),
      fPhoneQuiet: secToFrame(tPhoneQuiet),
      fZeroNotice: secToFrame(tZeroNotice),
      fPierceBase: secToFrame(tPierceBase),
      fOutflow15T: secToFrame(tOutflow15T),
      fS05Start: secToFrame(tS05Start),
      fYour100k: secToFrame(tYour100k),
      fAllInBuy: secToFrame(tAllInBuy),
      fAllIn9044: secToFrame(tAllIn9044),
      fAllIn108: secToFrame(tAllIn108),
      fS05bStart: secToFrame(tS05bStart),
      fPyrStart: secToFrame(tPyrStart),
      fPyrBuy1: secToFrame(tPyrBuy1),
      fPyrBuy2: secToFrame(tPyrBuy2),
      fPyrBuy3: secToFrame(tPyrBuy3),
      fPyrWorst: secToFrame(tPyrWorst),
      fPyrCut69: secToFrame(tPyrCut69),
      fS06Start: secToFrame(tS06Start),
      fMissRally: secToFrame(tMissRally),
      fExtra10k: secToFrame(tExtra10k),
      fSell159k: secToFrame(tSell159k),
      fMissSell: secToFrame(tMissSell),
      fLost23k: secToFrame(tLost23k),
      fGreen51: secToFrame(tGreen51),
      fHold3Years: secToFrame(tHold3Years),
      fS07Start: secToFrame(tS07Start),
      fTwoSignals: secToFrame(tTwoSignals),
      fBuySignal: secToFrame(tBuySignal),
      fSellSignal: secToFrame(tSellSignal),
      fSellPierce: secToFrame(tSellPierce),
      fS08Start: secToFrame(tS08Start),
      fNowRed: secToFrame(tNowRed),
      fGreenChoice: secToFrame(tGreenChoice),
      fWillFollow: secToFrame(tWillFollow),
    },
  }
  return cachedSchedule
}
