import rawManifest from '../script/desk20s-manifest.json'
import { desk20sScript } from '../script/desk20s'
import type { NarrationManifest } from '../script/types'
import { cueTextFrame, type SubtitleCue } from './captions'
import { FPS, type LineTiming } from './timeline'

const manifest = rawManifest as NarrationManifest

export type DeskLine = LineTiming & {
  speechEndSec: number
}

export type DeskSchedule = {
  duration: number
  lines: DeskLine[]
  byId: Record<string, DeskLine>
  cues: {
    fDropChart: number
    fPinChart: number
    fCsi300Red: number
    fCsi1000Crash: number
    fSweepDivergence: number
    fTickerFeed: number
    fClippingIn: number
    fHighlight: number
    fStickyIn: number
    fRedArrow: number
    fBreakoutCandle: number
    fStampSlam: number
    fReboundSlip: number
    fPullBack: number
    fTimelineRibbon: number
    fTitleSlam: number
  }
}

const sec = (s: number) => Math.round(s * FPS)

export function safeCue(line: DeskLine, phrase: string): number {
  const cue: SubtitleCue = {
    from: line.from,
    duration: line.duration,
    text: line.text,
    em: line.em,
    speech: line.speech,
  }
  return cueTextFrame(cue, phrase, FPS)
}

export function buildDeskSchedule(): DeskSchedule {
  const scene = desk20sScript.scenes[0]
  let cursor = sec(scene.lead ?? 0.2)
  const lines: DeskLine[] = scene.lines.map(line => {
    const entry = manifest[line.id]
    const lastWordEnd = entry?.speech?.words.at(-1)?.to ?? entry?.seconds ?? 4
    // Trim Edge-TTS trailing dead silence while preserving 0.16s natural decay
    const effectiveSec = entry ? Math.min(entry.seconds, lastWordEnd + 0.16) : 4
    const duration = sec(effectiveSec)
    const timed: DeskLine = {
      ...line,
      from: cursor,
      duration,
      audio: entry?.file,
      speech: entry?.speech,
      speechEndSec: lastWordEnd,
    }
    cursor += duration + sec(line.pause ?? 0.18)
    return timed
  })

  const duration = cursor + sec(scene.tail ?? 0.8)
  const byId = Object.fromEntries(lines.map(l => [l.id, l]))

  const l1 = byId['d20-01']
  const l2 = byId['d20-02']
  const l3 = byId['d20-03']
  const l4 = byId['d20-04']

  const fCsi300Red = safeCue(l1, '沪深300收红')
  const fCsi1000Crash = safeCue(l1, '中证1000')
  const fClippingIn = safeCue(l2, '汇金盘中公告')
  const fHighlight = safeCue(l2, '扩大ETF增持范围')
  const fBreakoutCandle = safeCue(l3, '沪深300')
  const fStampSlam = safeCue(l3, '3.48%') + 4
  const fReboundSlip = safeCue(l3, '中证1000')
  const fTitleSlam = l4.from

  return {
    duration,
    lines,
    byId,
    cues: {
      fDropChart: 2,
      fPinChart: 13,
      fCsi300Red,
      fCsi1000Crash,
      fSweepDivergence: Math.max(fCsi1000Crash + 36, l2.from - 6),
      fTickerFeed: l2.from,
      fClippingIn,
      fHighlight,
      fStickyIn: l3.from,
      fRedArrow: Math.max(l3.from + 14, fBreakoutCandle - 10),
      fBreakoutCandle,
      fStampSlam,
      fReboundSlip,
      fPullBack: l4.from - 4,
      fTimelineRibbon: l4.from + 10,
      fTitleSlam,
    },
  }
}

