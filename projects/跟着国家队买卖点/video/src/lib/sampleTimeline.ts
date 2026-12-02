import { audioMix, videoSpec } from '../../../tokens'
import manifestRaw from '../script/sample-manifest.json'
import { sampleLines } from '../script/sampleScript'
import type { ScriptLine, SpeechTiming, TtsManifest } from '../script/types'

export const FPS = videoSpec.fps
export const BAR_SEC = (60 / audioMix.bpm) * 4

const manifest = manifestRaw as TtsManifest

export interface ScheduledLine extends ScriptLine {
  file: string
  startSec: number
  spokenEndSec: number
  clipDurSec: number
  from: number
  duration: number
  speech: SpeechTiming
}

export interface SfxCue {
  id: string
  kind: 'whoosh' | 'impact-hit' | 'sonar-pulse' | 'tick-pop' | 'riser-short' | 'bass-hit' | 'wipe-whoosh'
  timeSec: number
  frame: number
  gain: number
}

export interface SampleSchedule {
  durationSec: number
  durationFrames: number
  s02StartSec: number
  s02StartFrame: number
  s03StartSec: number
  s03StartFrame: number
  muffleStartSec: number
  muffleEndSec: number
  lines: ScheduledLine[]
  sfx: SfxCue[]
  cues: {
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
  }
}

export function findWordOffset(speech: SpeechTiming, needle: string, fallbackRatio = 0.5): number {
  const direct = speech.words.find(w => w.text.includes(needle))
  if (direct) return direct.from
  let joined = ''
  const spans: { start: number; from: number }[] = []
  for (const w of speech.words) {
    spans.push({ start: joined.length, from: w.from })
    joined += w.text
  }
  const idx = joined.indexOf(needle)
  if (idx >= 0) {
    for (let i = spans.length - 1; i >= 0; i--) {
      if (spans[i].start <= idx) return spans[i].from
    }
  }
  const end = speech.words.at(-1)?.to ?? 1
  return end * fallbackRatio
}

function secToFrame(sec: number): number {
  return Math.round(sec * FPS)
}

export function buildSampleSchedule(): SampleSchedule {
  const byId = new Map(sampleLines.map(l => [l.id, l]))
  const getEntry = (id: string) => {
    const line = byId.get(id)
    const entry = manifest[id]
    if (!line || !entry) throw new Error(`Missing manifest entry for ${id}`)
    const lastWordEnd = entry.speech.words.at(-1)?.to ?? entry.seconds
    const clipDurSec = Math.min(entry.seconds, lastWordEnd + 0.14)
    return { line, entry, clipDurSec }
  }

  // Calm, unhurried musical bar alignment at 112 BPM (17.5 bars = 37.50s):
  // Generous 0.75-0.95s intra-scene breaths + 1.10-1.18s cross-beat pauses so eyes absorb every chart move
  // S01->S02 single optical zoom = Bar 4.75 (10.179s, centered cleanly inside the 1.12s silence before s02-01)
  // S02->S03 right-panel phase shift on SAME 60-day K-line = Bar 10.5 (22.500s, after 1.18s breath)
  // Outro = Bar 17.5 (37.500s)
  const s02StartSec = BAR_SEC * 4.75
  const s03StartSec = BAR_SEC * 10.5

  const starts: Record<string, number> = {
    's01-01': 0.25,
    's01-02': 3.92,
    's01-03': 6.72,
    's02-01': 10.45,
    's02-02': 16.66,
    's03-01': 22.6,
    's03-02': 28.15,
    's03-03': 33.55,
  }

  const lines: ScheduledLine[] = sampleLines.map(base => {
    const { entry, clipDurSec } = getEntry(base.id)
    const startSec = starts[base.id]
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

  const lineMap = new Map(lines.map(l => [l.id, l]))
  const at = (id: string, needle: string, fallback = 0.5) => {
    const l = lineMap.get(id)!
    return l.startSec + findWordOffset(l.speech, needle, fallback)
  }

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

  const muffleStartSec = s03StartSec - 1.6
  const muffleEndSec = s03StartSec

  const durationSec = Math.max(BAR_SEC * 17.5, lineMap.get('s03-03')!.spokenEndSec + 0.9)
  const durationFrames = secToFrame(durationSec)

  const rawSfx: Omit<SfxCue, 'frame'>[] = [
    { id: 'sfx-open-whoosh', kind: 'whoosh', timeSec: 0.02, gain: 0.48 },
    { id: 'sfx-8000-impact', kind: 'impact-hit', timeSec: tBig8000, gain: 0.72 },
    { id: 'sfx-question-tick', kind: 'tick-pop', timeSec: tQuestionSlam, gain: 0.56 },
    { id: 'sfx-contrast-bass', kind: 'bass-hit', timeSec: tContrastSlam, gain: 0.75 },
    { id: 'sfx-s02-wipe', kind: 'wipe-whoosh', timeSec: s02StartSec - 0.16, gain: 0.36 },
    { id: 'sfx-57d-sonar', kind: 'sonar-pulse', timeSec: tDays57, gain: 0.48 },
    { id: 'sfx-6759-tick', kind: 'tick-pop', timeSec: tAmount6759, gain: 0.62 },
    { id: 'sfx-loss4-sonar', kind: 'sonar-pulse', timeSec: tLoss4, gain: 0.52 },
    { id: 'sfx-3x-tick', kind: 'tick-pop', timeSec: tSpeed3x, gain: 0.64 },
    { id: 'sfx-s03-riser', kind: 'riser-short', timeSec: s03StartSec - 1.35, gain: 0.44 },
    { id: 'sfx-300b-impact', kind: 'impact-hit', timeSec: tVolume300, gain: 0.72 },
    { id: 'sfx-417-bass', kind: 'bass-hit', timeSec: tCandle417, gain: 0.86 },
    { id: 'sfx-reversal-tick', kind: 'tick-pop', timeSec: tReversal, gain: 0.68 },
    { id: 'sfx-3times-tick', kind: 'tick-pop', timeSec: tThreeTimes, gain: 0.58 },
  ]

  return {
    durationSec,
    durationFrames,
    s02StartSec,
    s02StartFrame: secToFrame(s02StartSec),
    s03StartSec,
    s03StartFrame: secToFrame(s03StartSec),
    muffleStartSec,
    muffleEndSec,
    lines,
    sfx: rawSfx.map(s => ({ ...s, frame: secToFrame(s.timeSec) })),
    cues: {
      fStealthBand: secToFrame(tStealthBand),
      fBig8000: secToFrame(tBig8000),
      fQuestionSlam: secToFrame(tQuestionSlam),
      fReviewPreview: secToFrame(tReviewPreview),
      fContrastSlam: secToFrame(tContrastSlam),
      fWipeS02: secToFrame(s02StartSec),
      fDays57: secToFrame(tDays57),
      fAmount6759: secToFrame(tAmount6759),
      fLoss4: secToFrame(tLoss4),
      fSpeed3x: secToFrame(tSpeed3x),
      fWipeS03: secToFrame(s03StartSec),
      fStateCouncil: secToFrame(tStateCouncil),
      fVolume300: secToFrame(tVolume300),
      fCandle417: secToFrame(tCandle417),
      fReversal: secToFrame(tReversal),
      fThreeTimes: secToFrame(tThreeTimes),
    },
  }
}
