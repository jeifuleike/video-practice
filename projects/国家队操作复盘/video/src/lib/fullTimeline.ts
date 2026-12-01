import rawManifest from '../script/full-manifest.json'
import { fullFilmScript } from '../script/fullFilm'
import type { NarrationManifest, SceneScript } from '../script/types'
import { chunkCue, cueTextFrame, type SubtitleCue } from './captions'
import { FPS, type LineTiming } from './timeline'

const manifest = rawManifest as NarrationManifest

export type ChapterLine = LineTiming & { speechEndSec: number }

export type ChapterSchedule = {
  id: string
  title: string
  duration: number
  lines: ChapterLine[]
  byId: Record<string, ChapterLine>
  subtitleCues: SubtitleCue[]
}

const sec = (s: number) => Math.round(s * FPS)

export function cueWord(line: ChapterLine, phrase: string): number {
  return cueTextFrame(
    { from: line.from, duration: line.duration, text: line.text, em: line.em, speech: line.speech },
    phrase,
    FPS,
  )
}

function timeChapter(scene: SceneScript): ChapterSchedule {
  let cursor = sec(scene.lead ?? 0.35)
  const lines: ChapterLine[] = scene.lines.map(line => {
    const entry = manifest[line.id]
    const lastWordEnd = entry?.speech?.words.at(-1)?.to ?? entry?.seconds ?? 4
    const effectiveSec = entry ? Math.min(entry.seconds, lastWordEnd + 0.16) : 4
    const duration = sec(effectiveSec)
    const timed: ChapterLine = {
      ...line,
      from: cursor,
      duration,
      audio: entry?.file,
      speech: entry?.speech,
      speechEndSec: lastWordEnd,
    }
    cursor += duration + sec(line.pause ?? 0.2)
    return timed
  })

  const duration = cursor + sec(scene.tail ?? 0.55)
  const byId = Object.fromEntries(lines.map(l => [l.id, l]))
  const subtitleCues = lines.flatMap(l =>
    chunkCue({ from: l.from, duration: l.duration, text: l.text, em: l.em, speech: l.speech }, FPS, 'zh'),
  )
  return { id: scene.id, title: scene.title, duration, lines, byId, subtitleCues }
}

const ALL_CHAPTERS: ChapterSchedule[] = fullFilmScript.scenes.map(timeChapter)

export function getAllChapters(): ChapterSchedule[] {
  return ALL_CHAPTERS
}

export function getChapter(id: string): ChapterSchedule {
  const found = ALL_CHAPTERS.find(c => c.id === id)
  if (!found) throw new Error(`Unknown chapter id: ${id}`)
  return found
}

export function buildMergedSubtitles(): SubtitleCue[] {
  let offset = 0
  const merged: SubtitleCue[] = []
  for (const ch of ALL_CHAPTERS) {
    for (const c of ch.subtitleCues) {
      merged.push({ ...c, from: c.from + offset })
    }
    offset += ch.duration
  }
  return merged
}
