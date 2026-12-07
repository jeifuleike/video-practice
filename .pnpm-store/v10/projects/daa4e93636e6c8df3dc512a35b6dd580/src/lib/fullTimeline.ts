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
    fTrappedQ: number
    fS02Start: number
    fNov27Date: number
    fCouncilPush: number
    fBigCandle: number
    fCrossCost: number
    fFlipRed: number
    fThreeYearsBridge: number
    // Act II (S03-S04): Push notifications x3 -> 0 Push silent sell
    fS03Start: number
    fHistBuy1: number
    fHistBuy2: number
    fTwoPushes: number
    fHistBuy3: number
    fPeak153T: number
    fS04Start: number
    fPhoneQuiet: number
    fZeroNotice: number
    fOutflow15T: number
    fPierceBase: number
    // Act III (S05-S06): Dual phones PnL calendar (510300.SH 100k)
    fS05Start: number
    fYour100k: number
    fAllInBuy: number
    fAllIn108: number
    fAllIn9044: number
    fTranchesBuy: number
    fTranches3150: number
    fTranches77: number
    fS06Start: number
    fCycle32m: number
    fSell147k: number
    fMissSell: number
    fMdd22: number
    fLost21k: number
    fStreak50: number
    fHold3Years: number
    // Act IV (S07-S08): Two public signals -> Mirror callback outro
    fS07Start: number
    fTwoSignals: number
    fBuySignal: number
    fBuyVolume: number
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

  // 8 independent 10-18.2s segments aligned cleanly to 112 BPM musical bars (54 bars = 115.70s / 3471 frames)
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
      endFrame: 836,
      seamContract: '同机无缝续接',
      entryBoundary: '像素一致承接 S01 末帧，国常会快讯滑出、11-27 翻红',
      exitBoundary: '翻红 +10.1亿 定格并切出前三年复盘引子',
    },
    {
      id: 'Seg-S03',
      sceneId: 'S03',
      act: 2,
      field: 'obsidian',
      startFrame: 836,
      endFrame: 1286,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S02 末帧平滑溶入历史持仓手机与推送舞台',
      exitBoundary: '3 条白色公告推送定格，手机底仓满格 1.53 万亿',
    },
    {
      id: 'Seg-S04',
      sceneId: 'S04',
      act: 2,
      field: 'obsidian',
      startFrame: 1286,
      endFrame: 1704,
      seamContract: '同机静默反转',
      entryBoundary: '像素一致承接 S03 末帧，推送退暗、虚线框 0 条推送亮起',
      exitBoundary: '手机锁屏零通知、在市规模滑落至 ~0.30 万亿跌穿底仓',
    },
    {
      id: 'Seg-S05',
      sceneId: 'S05',
      act: 3,
      field: 'obsidian',
      startFrame: 1704,
      endFrame: 2218,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S04 末帧平滑展开双手机并排 510300.SH 收益日历',
      exitBoundary: '左右 12 个月红绿日历定格（108 天/-9,044 vs 77 天/-3,150）',
    },
    {
      id: 'Seg-S06',
      sceneId: 'S06',
      act: 3,
      field: 'obsidian',
      startFrame: 2218,
      endFrame: 2764,
      seamContract: '同台无缝续接',
      entryBoundary: '双手机保持原位，右下卖法对比卡展开并聚焦连绿 50 天',
      exitBoundary: '¥147,495 vs ¥126,078 与 32 个月周期标尺定格',
    },
    {
      id: 'Seg-S07',
      sceneId: 'S07',
      act: 4,
      field: 'obsidian',
      startFrame: 2764,
      endFrame: 3150,
      seamContract: '柔和跨幕溶切',
      entryBoundary: '0-12 帧由 S06 末帧平滑收拢回单手机公开信号备忘清单',
      exitBoundary: '买/卖两条公开信号依次勾选定格',
    },
    {
      id: 'Seg-S08',
      sceneId: 'S08',
      act: 4,
      field: 'obsidian',
      startFrame: 3150,
      endFrame: 3471,
      seamContract: '同机镜像收束',
      entryBoundary: '单手机切回当下翻红 + 绿日历镜像，右侧展开互动尾卡',
      exitBoundary: '评论互动条与合规注脚定格，精确落 Bar 54 干净收拍',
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
    's01-01': 0.3,
    's01-02': 4.05,
    's01-03': 8.75,
    's02-01': 13.15,
    's02-02': 17.9,
    's02-03': 23.35,
    's03-01': 28.2,
    's03-02': 32.75,
    's03-03': 37.35,
    's04-01': 43.25,
    's04-02': 47.35,
    's04-03': 52.25,
    's05-01': 57.2,
    's05-02': 61.8,
    's05-03': 68.05,
    's06-01': 74.25,
    's06-02': 79.85,
    's06-03': 86.15,
    's07-01': 92.5,
    's07-02': 96.5,
    's07-03': 100.45,
    's08-01': 105.4,
    's08-02': 109.2,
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

  const s02StartFrame = segByScene.get('S02')!.startFrame
  const s02StartSec = s02StartFrame / FPS
  const s03StartFrame = segByScene.get('S03')!.startFrame
  const s03StartSec = s03StartFrame / FPS

  // Word-synced event timestamps
  const tBuyStart = at('s01-01', '开始', 0.2)
  const tStillDrop = at('s01-01', '指数', 0.65)
  const tAddPos = at('s01-02', '一笔笔', 0.16)
  const tGreen45 = at('s01-02', '四十五', 0.76)
  const tTrappedQ = at('s01-03', '被套', 0.68)

  const tNov27Date = at('s02-01', '十一月', 0.15)
  const tCouncilPush = at('s02-01', '快讯', 0.68)
  const tBigCandle = at('s02-02', '大阳线', 0.12)
  const tCrossCost = at('s02-02', '成本', 0.38)
  const tFlipRed = at('s02-02', '翻红', 0.85)
  const tThreeYearsBridge = at('s02-03', '前三年', 0.4)

  const tHistBuy1 = at('s03-01', '二三年', 0.05)
  const tHistBuy2 = at('s03-01', '二四年', 0.38)
  const tTwoPushes = at('s03-02', '两次', 0.2)
  const tHistBuy3 = at('s03-03', '四月', 0.15)
  const tPeak153T = at('s03-03', '一点五三万亿', 0.72)

  const tS04Start = segByScene.get('S04')!.startSec
  const tPhoneQuiet = at('s04-01', '安静', 0.76)
  const tZeroNotice = at('s04-02', '公告', 0.32)
  const tOutflow15T = at('s04-02', '一点五万亿', 0.72)
  const tPierceBase = at('s04-03', '卖穿', 0.78)

  const tS05Start = segByScene.get('S05')!.startSec
  const tYour100k = at('s05-01', '十万', 0.16)
  const tAllInBuy = at('s05-02', '打满', 0.24)
  const tAllIn108 = at('s05-02', '一百零八', 0.5)
  const tAllIn9044 = at('s05-02', '九千', 0.88)
  const tTranchesBuy = at('s05-03', '三', 0.14)
  const tTranches3150 = at('s05-03', '三千一', 0.56)
  const tTranches77 = at('s05-03', '七十七天', 0.78)

  const tS06Start = segByScene.get('S06')!.startSec
  const tCycle32m = at('s06-01', '三十二', 0.38)
  const tSell147k = at('s06-01', '十四万七', 0.78)
  const tMissSell = at('s06-02', '卖点', 0.16)
  const tMdd22 = at('s06-02', '百分之二十二', 0.44)
  const tLost21k = at('s06-02', '两万一', 0.86)
  const tStreak50 = at('s06-03', '五十', 0.55)
  const tHold3Years = at('s06-03', '三', 0.86)

  const tS07Start = segByScene.get('S07')!.startSec
  const tTwoSignals = at('s07-01', '公开', 0.72)
  const tBuySignal = at('s07-02', '官宣', 0.36)
  const tBuyVolume = at('s07-02', '放量', 0.84)
  const tSellSignal = at('s07-03', '赎回', 0.42)
  const tSellPierce = at('s07-03', '跌穿', 0.74)

  const tS08Start = segByScene.get('S08')!.startSec
  const tNowRed = at('s08-01', '翻红', 0.4)
  const tGreenChoice = at('s08-02', '绿色', 0.32)
  const tWillFollow = at('s08-02', '愿意', 0.8)

  const muffleWindows: [number, number][] = [
    [tTrappedQ + 0.4, s02StartSec],
    [tS04Start - 0.85, tPhoneQuiet + 0.55],
    [tLost21k - 0.8, tStreak50],
  ]

  const rawSfx: Omit<FullSfxCue, 'frame'>[] = [
    { id: 'sfx-open-whoosh', kind: 'whoosh', timeSec: 0.05, gain: 0.42 },
    { id: 'sfx-buy-tick', kind: 'tick-pop', timeSec: tBuyStart, gain: 0.46 },
    { id: 'sfx-green45-sonar', kind: 'sonar-pulse', timeSec: tGreen45, gain: 0.54 },
    { id: 'sfx-council-push', kind: 'tick-pop', timeSec: tCouncilPush, gain: 0.64 },
    { id: 'sfx-cross-bass', kind: 'bass-hit', timeSec: tCrossCost, gain: 0.78 },
    { id: 'sfx-flip-chime', kind: 'cash-chime', timeSec: tFlipRed, gain: 0.72 },
    { id: 'sfx-s03-enter', kind: 'wipe-whoosh', timeSec: s03StartSec, gain: 0.34 },
    { id: 'sfx-push1-tick', kind: 'tick-pop', timeSec: tTwoPushes, gain: 0.58 },
    { id: 'sfx-push2-tick', kind: 'tick-pop', timeSec: tTwoPushes + 0.55, gain: 0.6 },
    { id: 'sfx-push3-tick', kind: 'tick-pop', timeSec: tHistBuy3, gain: 0.62 },
    { id: 'sfx-153t-impact', kind: 'impact-hit', timeSec: tPeak153T, gain: 0.74 },
    { id: 'sfx-s04-riser', kind: 'riser-short', timeSec: tS04Start - 0.9, gain: 0.4 },
    { id: 'sfx-quiet-sonar', kind: 'sonar-pulse', timeSec: tPhoneQuiet, gain: 0.56 },
    { id: 'sfx-outflow-down', kind: 'down-sweep', timeSec: tOutflow15T, gain: 0.64 },
    { id: 'sfx-pierce-bass', kind: 'bass-hit', timeSec: tPierceBase, gain: 0.74 },
    { id: 'sfx-s05-enter', kind: 'wipe-whoosh', timeSec: tS05Start, gain: 0.36 },
    { id: 'sfx-allin-down', kind: 'down-sweep', timeSec: tAllIn9044, gain: 0.62 },
    { id: 'sfx-tranches-tick', kind: 'tick-pop', timeSec: tTranches3150, gain: 0.6 },
    { id: 'sfx-tranches-chime', kind: 'cash-chime', timeSec: tTranches77, gain: 0.56 },
    { id: 'sfx-147k-chime', kind: 'cash-chime', timeSec: tSell147k, gain: 0.72 },
    { id: 'sfx-147k-bass', kind: 'bass-hit', timeSec: tSell147k, gain: 0.74 },
    { id: 'sfx-mdd22-down', kind: 'down-sweep', timeSec: tMdd22, gain: 0.64 },
    { id: 'sfx-streak50-sonar', kind: 'sonar-pulse', timeSec: tStreak50, gain: 0.54 },
    { id: 'sfx-3y-impact', kind: 'impact-hit', timeSec: tHold3Years, gain: 0.66 },
    { id: 'sfx-s07-enter', kind: 'wipe-whoosh', timeSec: tS07Start, gain: 0.34 },
    { id: 'sfx-buysig-tick', kind: 'tick-pop', timeSec: tBuySignal, gain: 0.58 },
    { id: 'sfx-sellsig-tick', kind: 'tick-pop', timeSec: tSellSignal, gain: 0.58 },
    { id: 'sfx-s08-chime', kind: 'cash-chime', timeSec: tNowRed, gain: 0.56 },
    { id: 'sfx-outro-sting', kind: 'outro-sting', timeSec: durationSec - 1.4, gain: 0.64 },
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
      fTrappedQ: secToFrame(tTrappedQ),
      fS02Start: s02StartFrame,
      fNov27Date: secToFrame(tNov27Date),
      fCouncilPush: secToFrame(tCouncilPush),
      fBigCandle: secToFrame(tBigCandle),
      fCrossCost: secToFrame(tCrossCost),
      fFlipRed: secToFrame(tFlipRed),
      fThreeYearsBridge: secToFrame(tThreeYearsBridge),
      fS03Start: s03StartFrame,
      fHistBuy1: secToFrame(tHistBuy1),
      fHistBuy2: secToFrame(tHistBuy2),
      fTwoPushes: secToFrame(tTwoPushes),
      fHistBuy3: secToFrame(tHistBuy3),
      fPeak153T: secToFrame(tPeak153T),
      fS04Start: secToFrame(tS04Start),
      fPhoneQuiet: secToFrame(tPhoneQuiet),
      fZeroNotice: secToFrame(tZeroNotice),
      fOutflow15T: secToFrame(tOutflow15T),
      fPierceBase: secToFrame(tPierceBase),
      fS05Start: secToFrame(tS05Start),
      fYour100k: secToFrame(tYour100k),
      fAllInBuy: secToFrame(tAllInBuy),
      fAllIn108: secToFrame(tAllIn108),
      fAllIn9044: secToFrame(tAllIn9044),
      fTranchesBuy: secToFrame(tTranchesBuy),
      fTranches3150: secToFrame(tTranches3150),
      fTranches77: secToFrame(tTranches77),
      fS06Start: secToFrame(tS06Start),
      fCycle32m: secToFrame(tCycle32m),
      fSell147k: secToFrame(tSell147k),
      fMissSell: secToFrame(tMissSell),
      fMdd22: secToFrame(tMdd22),
      fLost21k: secToFrame(tLost21k),
      fStreak50: secToFrame(tStreak50),
      fHold3Years: secToFrame(tHold3Years),
      fS07Start: secToFrame(tS07Start),
      fTwoSignals: secToFrame(tTwoSignals),
      fBuySignal: secToFrame(tBuySignal),
      fBuyVolume: secToFrame(tBuyVolume),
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
