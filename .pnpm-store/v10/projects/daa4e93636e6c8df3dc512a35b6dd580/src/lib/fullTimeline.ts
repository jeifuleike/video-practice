import { audioMix, videoSpec } from '../../../tokens'
import manifestRaw from '../script/full-manifest.json'
import { fullLines } from '../script/fullScript'
import type { ScriptLine, SpeechTiming, TtsManifest } from '../script/types'
import type { SfxCue } from './sampleTimeline'

export const FPS = videoSpec.fps
export const BAR_SEC = (60 / audioMix.bpm) * 4

const manifest = manifestRaw as TtsManifest

export type FullSfxKind = SfxCue['kind'] | 'down-sweep' | 'cash-chime' | 'outro-sting'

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
  field: 'obsidian' | 'bone'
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
    // Act I (S01-S03)
    fStealthBand: number
    fBig8000: number
    fQuestionSlam: number
    fReviewPreview: number
    fContrastSlam: number
    fWipeS02: number
    fDays57: number
    fAmount6759: number
    fLoss4: number
    fSpeed3x: number
    fWipeS03: number
    fStateCouncil: number
    fVolume300: number
    fCandle417: number
    fReversal: number
    fThreeTimes: number
    // Act II (S04-S06)
    fS04Start: number
    fBuy1Date: number
    fBuy2Date: number
    fPanicAct: number
    fTwoPublic: number
    fTrillionYearEnd: number
    fS05Start: number
    fCrash7Pct: number
    fQuasiFund: number
    fThreeRounds: number
    fPeak153T: number
    fS06Start: number
    fBuyLoud: number
    fSellStealth: number
    fOutflow15T: number
    fPierceBase: number
    // Act III (S07-S08)
    fS07Start: number
    fThreeTranches: number
    fCapital30k: number
    fJan19Exit: number
    fVal40929: number
    fXirr2013: number
    fSplitJune: number
    fVal41996: number
    fXirr1909: number
    fS08Start: number
    fMissSell: number
    fHoldDec1: number
    fDrawdown23: number
    fLeft35398: number
    fDrop674: number
    // Act IV (S09-S10)
    fS09Start: number
    fBackToOpen: number
    fMatchesHistory: number
    fTwoSignals: number
    fBuySignal: number
    fSellSignal: number
    fSharePierce: number
    fS10Start: number
    fUnderstandShare: number
    fCommentHook: number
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

  // 10 independent 5-20s segments aligned cleanly to 112 BPM musical bars (60 bars = 128.57s / 3857 frames)
  const rawSegments: {
    id: string
    sceneId: string
    act: 1 | 2 | 3 | 4
    field: 'obsidian' | 'bone'
    startFrame: number
    endFrame: number
    seamContract: string
    entryBoundary: string
    exitBoundary: string
  }[] = [
    {
      id: 'Seg-S01',
      sceneId: 'S01',
      act: 1,
      field: 'obsidian',
      startFrame: 0,
      endFrame: 300,
      seamContract: '开场淡入',
      entryBoundary: '暗幕全景 2023.10 起画，HUD 初始 ~0.76万亿',
      exitBoundary: '3年全景静帧锁止于 2026-11-26（零剧透），HUD ~1.01万亿',
    },
    {
      id: 'Seg-S02',
      sceneId: 'S02',
      act: 1,
      field: 'obsidian',
      startFrame: 300,
      endFrame: 670,
      seamContract: '静默推镜起手',
      entryBoundary: '首帧像素一致承接 S01 静帧，0-12 帧气口内推镜入 60 天 K 线',
      exitBoundary: '60天 K 线停在 11-26（第57根）水下浮亏 -3.8% 静帧',
    },
    {
      id: 'Seg-S03',
      sceneId: 'S03',
      act: 1,
      field: 'obsidian',
      startFrame: 670,
      endFrame: 1125,
      seamContract: '同图无缝续接',
      entryBoundary: '左侧 60 天 K 线锁止 11-26 不动，右侧 0-10 帧柔和换卡',
      exitBoundary: '11-27 巨阳穿破成本线收于 12-01 转盈态，HUD 朱红 ~1.05万亿+',
    },
    {
      id: 'Seg-S04',
      sceneId: 'S04',
      act: 2,
      field: 'bone',
      startFrame: 1125,
      endFrame: 1463,
      seamContract: '柔和跨幕切换',
      entryBoundary: '0-12 帧从 S03 暗幕平滑溶入骨白档案幕，展开前三年复盘主图',
      exitBoundary: '3年曲线止于 2024-12-31（3935点），HUD 朱红 1.05万亿 / +16%',
    },
    {
      id: 'Seg-S05',
      sceneId: 'S05',
      act: 2,
      field: 'bone',
      startFrame: 1463,
      endFrame: 1800,
      seamContract: '同图无缝续接',
      entryBoundary: '同一张 3 年曲线无缝续接 2024-12-31，HUD 保持 1.05万亿',
      exitBoundary: '3年曲线止于 2025-12-31（4630点），底仓峰值 1.53万亿 / +31%',
    },
    {
      id: 'Seg-S06',
      sceneId: 'S06',
      act: 2,
      field: 'obsidian',
      startFrame: 1800,
      endFrame: 2105,
      seamContract: '同图极性渐变',
      entryBoundary: '3年曲线锁止 2025-12-31，0-12 帧底色与 HUD 从骨白平滑熔为炭黑',
      exitBoundary: '3年曲线抵达 2026-06-30（4979点），底仓跌穿至 ~0.30万亿冰蓝落袋态',
    },
    {
      id: 'Seg-S07',
      sceneId: 'S07',
      act: 3,
      field: 'obsidian',
      startFrame: 2105,
      endFrame: 2684,
      seamContract: '柔和跨幕切换',
      entryBoundary: '同炭黑底色 0-12 帧平滑切换至三万块实算账本，HUD 锚定不动',
      exitBoundary: '三栏账本左两栏定格 20.13% / 19.09%，右栏保留漏卖悬念位',
    },
    {
      id: 'Seg-S08',
      sceneId: 'S08',
      act: 3,
      field: 'obsidian',
      startFrame: 2684,
      endFrame: 3086,
      seamContract: '同图无缝续接',
      entryBoundary: '保留左栏 20.13%/19.09% 参照锚，右侧原位展开 2026 下半年回撤曲线',
      exitBoundary: '回撤曲线落地 -22.95%（3898点）与 6.74% 对比定格',
    },
    {
      id: 'Seg-S09',
      sceneId: 'S09',
      act: 4,
      field: 'bone',
      startFrame: 3086,
      endFrame: 3552,
      seamContract: '柔和跨幕切换',
      entryBoundary: '0-12 帧由炭黑平滑溶回骨白亮幕，HUD 切回当下 ~1.05万亿+',
      exitBoundary: '红蓝双公开信号卡片完整定格（官宣放量 vs 天量赎回跌穿底仓）',
    },
    {
      id: 'Seg-S10',
      sceneId: 'S10',
      act: 4,
      field: 'obsidian',
      startFrame: 3552,
      endFrame: 3857,
      seamContract: '柔和跨幕切换',
      entryBoundary: '0-12 帧由骨白平滑溶入炭黑尾卡，居中金句起手',
      exitBoundary: '评论钩子与合规口径注脚定格，精确落 Bar 60 干净收拍',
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

  const starts: Record<string, number> = {
    's01-01': 0.25,
    's01-02': 3.92,
    's01-03': 6.72,
    's02-01': 10.45,
    's02-02': 16.66,
    's03-01': 22.6,
    's03-02': 28.15,
    's03-03': 33.55,
    's04-01': 37.9,
    's04-02': 43.3,
    's05-01': 48.88,
    's05-02': 54.58,
    's06-01': 60.45,
    's06-02': 64.45,
    's07-01': 70.48,
    's07-02': 74.82,
    's07-03': 81.9,
    's08-01': 89.68,
    's08-02': 94.12,
    's09-01': 103.3,
    's09-02': 108.65,
    's09-03': 114.12,
    's10-01': 118.82,
    's10-02': 122.96,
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
    if (i > 0 && line.startSec < lines[i - 1].spokenEndSec + 0.55) {
      throw new Error(
        `Insufficient breath pause (${(line.startSec - lines[i - 1].spokenEndSec).toFixed(2)}s) before ${line.id}`,
      )
    }
  }

  const lineMap = new Map(lines.map(l => [l.id, l]))
  const at = (id: string, needle: string, fallback = 0.5) => {
    const l = lineMap.get(id)!
    return l.startSec + findWordOffset(l.speech, needle, fallback)
  }

  const s02StartFrame = 306
  const s02StartSec = s02StartFrame / FPS
  const s03StartFrame = 675
  const s03StartSec = s03StartFrame / FPS

  const tStealthBand = at('s01-01', '悄悄', 0.45)
  const tBig8000 = at('s01-01', '八千亿', 0.78)
  const tQuestionSlam = at('s01-02', '明确', 0.25)
  const tReviewPreview = at('s01-03', '前', 0.22)
  const tContrastSlam = at('s01-03', '反差', 0.78)
  const tDays57 = at('s02-01', '五十七', 0.28)
  const tAmount6759 = at('s02-01', '六千七百五十九点六亿', 0.66)
  const tLoss4 = at('s02-02', '浮亏', 0.26)
  const tSpeed3x = at('s02-02', '三', 0.9)
  const tStateCouncil = at('s03-01', '国常', 0.25)
  const tVolume300 = at('s03-01', '三百亿', 0.85)
  const tCandle417 = at('s03-02', '百分之四点一七', 0.25)
  const tReversal = at('s03-02', '反转', 0.48)
  const tThreeTimes = at('s03-03', '早', 0.62)

  const tS04Start = segByScene.get('S04')!.startSec
  const tBuy1Date = at('s04-01', '十月', 0.15)
  const tBuy2Date = at('s04-01', '二四年', 0.35)
  const tPanicAct = at('s04-01', '慌', 0.8)
  const tTwoPublic = at('s04-02', '公开', 0.22)
  const tTrillionYearEnd = at('s04-02', '万亿', 0.85)

  const tS05Start = segByScene.get('S05')!.startSec
  const tCrash7Pct = at('s05-01', '暴跌', 0.22)
  const tQuasiFund = at('s05-01', '平准', 0.78)
  const tThreeRounds = at('s05-02', '三轮', 0.08)
  const tPeak153T = at('s05-02', '一点五三万亿', 0.68)

  const tS06Start = segByScene.get('S06')!.startSec
  const tBuyLoud = at('s06-01', '敲锣', 0.25)
  const tSellStealth = at('s06-01', '隐身', 0.8)
  const tOutflow15T = at('s06-02', '一点五万亿', 0.38)
  const tPierceBase = at('s06-02', '卖穿', 0.86)

  const tS07Start = segByScene.get('S07')!.startSec
  const tThreeTranches = at('s07-01', '一万', 0.35)
  const tCapital30k = at('s07-01', '三万', 0.55)
  const tJan19Exit = at('s07-02', '全退', 0.16)
  const tVal40929 = at('s07-02', '四万零九百二十九', 0.34)
  const tXirr2013 = at('s07-02', '百分之二十点一三', 0.74)
  const tSplitJune = at('s07-03', '六月', 0.14)
  const tVal41996 = at('s07-03', '四万一千九百九十六', 0.32)
  const tXirr1909 = at('s07-03', '百分之十九点零九', 0.76)

  const tS08Start = segByScene.get('S08')!.startSec
  const tMissSell = at('s08-01', '卖点', 0.28)
  const tHoldDec1 = at('s08-01', '十二月', 0.65)
  const tDrawdown23 = at('s08-02', '百分之二十三', 0.1)
  const tLeft35398 = at('s08-02', '三万五千三百九十八', 0.38)
  const tDrop674 = at('s08-02', '百分之六点七四', 0.8)

  const tS09Start = segByScene.get('S09')!.startSec
  const tBackToOpen = at('s09-01', '扫货', 0.36)
  const tMatchesHistory = at('s09-01', '历史', 0.8)
  const tTwoSignals = at('s09-02', '公开', 0.44)
  const tBuySignal = at('s09-02', '放量', 0.86)
  const tSellSignal = at('s09-03', '赎回', 0.32)
  const tSharePierce = at('s09-03', '跌穿', 0.7)

  const tS10Start = segByScene.get('S10')!.startSec
  const tUnderstandShare = at('s10-01', '份额', 0.16)
  const tCommentHook = at('s10-02', '发车', 0.5)

  const muffleWindows: [number, number][] = [
    [s03StartSec - 1.6, s03StartSec],
    [tS06Start - 1.4, tS06Start],
    [tXirr2013 - 1.15, tXirr2013],
    [tDrop674 - 1.05, tDrop674],
  ]

  const rawSfx: Omit<FullSfxCue, 'frame'>[] = [
    { id: 'sfx-open-whoosh', kind: 'whoosh', timeSec: 0.02, gain: 0.46 },
    { id: 'sfx-8000-impact', kind: 'impact-hit', timeSec: tBig8000, gain: 0.7 },
    { id: 'sfx-question-tick', kind: 'tick-pop', timeSec: tQuestionSlam, gain: 0.54 },
    { id: 'sfx-contrast-bass', kind: 'bass-hit', timeSec: tContrastSlam, gain: 0.74 },
    { id: 'sfx-s02-zoom', kind: 'wipe-whoosh', timeSec: s02StartSec - 0.14, gain: 0.34 },
    { id: 'sfx-57d-sonar', kind: 'sonar-pulse', timeSec: tDays57, gain: 0.48 },
    { id: 'sfx-6759-tick', kind: 'tick-pop', timeSec: tAmount6759, gain: 0.6 },
    { id: 'sfx-loss4-sonar', kind: 'sonar-pulse', timeSec: tLoss4, gain: 0.52 },
    { id: 'sfx-3x-tick', kind: 'tick-pop', timeSec: tSpeed3x, gain: 0.62 },
    { id: 'sfx-s03-riser', kind: 'riser-short', timeSec: s03StartSec - 1.35, gain: 0.44 },
    { id: 'sfx-300b-impact', kind: 'impact-hit', timeSec: tVolume300, gain: 0.72 },
    { id: 'sfx-417-bass', kind: 'bass-hit', timeSec: tCandle417, gain: 0.84 },
    { id: 'sfx-reversal-tick', kind: 'tick-pop', timeSec: tReversal, gain: 0.66 },
    { id: 'sfx-3times-tick', kind: 'tick-pop', timeSec: tThreeTimes, gain: 0.56 },
    { id: 'sfx-s04-enter', kind: 'wipe-whoosh', timeSec: tS04Start, gain: 0.36 },
    { id: 'sfx-buy1-tick', kind: 'tick-pop', timeSec: tBuy1Date, gain: 0.56 },
    { id: 'sfx-buy2-tick', kind: 'tick-pop', timeSec: tBuy2Date, gain: 0.58 },
    { id: 'sfx-trillion-impact', kind: 'impact-hit', timeSec: tTrillionYearEnd, gain: 0.72 },
    { id: 'sfx-crash7-down', kind: 'down-sweep', timeSec: tCrash7Pct, gain: 0.56 },
    { id: 'sfx-quasi-impact', kind: 'impact-hit', timeSec: tQuasiFund, gain: 0.74 },
    { id: 'sfx-153t-bass', kind: 'bass-hit', timeSec: tPeak153T, gain: 0.8 },
    { id: 'sfx-s06-riser', kind: 'riser-short', timeSec: tS06Start - 1.35, gain: 0.46 },
    { id: 'sfx-stealth-sonar', kind: 'sonar-pulse', timeSec: tSellStealth, gain: 0.58 },
    { id: 'sfx-15t-down', kind: 'down-sweep', timeSec: tOutflow15T, gain: 0.64 },
    { id: 'sfx-pierce-bass', kind: 'bass-hit', timeSec: tPierceBase, gain: 0.76 },
    { id: 'sfx-s07-enter', kind: 'wipe-whoosh', timeSec: tS07Start, gain: 0.34 },
    { id: 'sfx-30k-tick', kind: 'tick-pop', timeSec: tCapital30k, gain: 0.56 },
    { id: 'sfx-40929-tick', kind: 'tick-pop', timeSec: tVal40929, gain: 0.62 },
    { id: 'sfx-2013-riser', kind: 'riser-short', timeSec: tXirr2013 - 1.15, gain: 0.42 },
    { id: 'sfx-2013-chime', kind: 'cash-chime', timeSec: tXirr2013, gain: 0.74 },
    { id: 'sfx-2013-bass', kind: 'bass-hit', timeSec: tXirr2013, gain: 0.78 },
    { id: 'sfx-1909-tick', kind: 'tick-pop', timeSec: tXirr1909, gain: 0.6 },
    { id: 'sfx-s08-sonar', kind: 'sonar-pulse', timeSec: tMissSell, gain: 0.5 },
    { id: 'sfx-23dd-down', kind: 'down-sweep', timeSec: tDrawdown23, gain: 0.68 },
    { id: 'sfx-674-bass', kind: 'bass-hit', timeSec: tDrop674, gain: 0.82 },
    { id: 'sfx-s09-enter', kind: 'wipe-whoosh', timeSec: tS09Start, gain: 0.36 },
    { id: 'sfx-match-impact', kind: 'impact-hit', timeSec: tMatchesHistory, gain: 0.64 },
    { id: 'sfx-buysig-tick', kind: 'tick-pop', timeSec: tBuySignal, gain: 0.6 },
    { id: 'sfx-sellsig-tick', kind: 'tick-pop', timeSec: tSellSignal, gain: 0.6 },
    { id: 'sfx-s10-enter', kind: 'wipe-whoosh', timeSec: tS10Start, gain: 0.34 },
    { id: 'sfx-share-chime', kind: 'cash-chime', timeSec: tUnderstandShare, gain: 0.58 },
    { id: 'sfx-outro-sting', kind: 'outro-sting', timeSec: durationSec - 1.25, gain: 0.66 },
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
      fStealthBand: secToFrame(tStealthBand),
      fBig8000: secToFrame(tBig8000),
      fQuestionSlam: secToFrame(tQuestionSlam),
      fReviewPreview: secToFrame(tReviewPreview),
      fContrastSlam: secToFrame(tContrastSlam),
      fWipeS02: s02StartFrame,
      fDays57: secToFrame(tDays57),
      fAmount6759: secToFrame(tAmount6759),
      fLoss4: secToFrame(tLoss4),
      fSpeed3x: secToFrame(tSpeed3x),
      fWipeS03: s03StartFrame,
      fStateCouncil: secToFrame(tStateCouncil),
      fVolume300: secToFrame(tVolume300),
      fCandle417: secToFrame(tCandle417),
      fReversal: secToFrame(tReversal),
      fThreeTimes: secToFrame(tThreeTimes),
      fS04Start: secToFrame(tS04Start),
      fBuy1Date: secToFrame(tBuy1Date),
      fBuy2Date: secToFrame(tBuy2Date),
      fPanicAct: secToFrame(tPanicAct),
      fTwoPublic: secToFrame(tTwoPublic),
      fTrillionYearEnd: secToFrame(tTrillionYearEnd),
      fS05Start: secToFrame(tS05Start),
      fCrash7Pct: secToFrame(tCrash7Pct),
      fQuasiFund: secToFrame(tQuasiFund),
      fThreeRounds: secToFrame(tThreeRounds),
      fPeak153T: secToFrame(tPeak153T),
      fS06Start: secToFrame(tS06Start),
      fBuyLoud: secToFrame(tBuyLoud),
      fSellStealth: secToFrame(tSellStealth),
      fOutflow15T: secToFrame(tOutflow15T),
      fPierceBase: secToFrame(tPierceBase),
      fS07Start: secToFrame(tS07Start),
      fThreeTranches: secToFrame(tThreeTranches),
      fCapital30k: secToFrame(tCapital30k),
      fJan19Exit: secToFrame(tJan19Exit),
      fVal40929: secToFrame(tVal40929),
      fXirr2013: secToFrame(tXirr2013),
      fSplitJune: secToFrame(tSplitJune),
      fVal41996: secToFrame(tVal41996),
      fXirr1909: secToFrame(tXirr1909),
      fS08Start: secToFrame(tS08Start),
      fMissSell: secToFrame(tMissSell),
      fHoldDec1: secToFrame(tHoldDec1),
      fDrawdown23: secToFrame(tDrawdown23),
      fLeft35398: secToFrame(tLeft35398),
      fDrop674: secToFrame(tDrop674),
      fS09Start: secToFrame(tS09Start),
      fBackToOpen: secToFrame(tBackToOpen),
      fMatchesHistory: secToFrame(tMatchesHistory),
      fTwoSignals: secToFrame(tTwoSignals),
      fBuySignal: secToFrame(tBuySignal),
      fSellSignal: secToFrame(tSellSignal),
      fSharePierce: secToFrame(tSharePierce),
      fS10Start: secToFrame(tS10Start),
      fUnderstandShare: secToFrame(tUnderstandShare),
      fCommentHook: secToFrame(tCommentHook),
    },
  }
  return cachedSchedule
}
