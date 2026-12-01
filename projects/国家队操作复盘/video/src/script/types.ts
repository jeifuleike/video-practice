import type { SpeechTiming } from '../lib/captions'

export type Line = {
  id: string
  text: string
  tts?: string
  em?: string[]
  pause?: number
}

export type SceneScript = {
  id: string
  act: 'paper' | 'ink'
  title: string
  eventIds: string[]
  lines: Line[]
  lead?: number
  tail?: number
  minSeconds?: number
}

export type SampleScript = {
  id: string
  title: string
  scenes: SceneScript[]
}

export type ManifestEntry = {
  file: string
  seconds: number
  speech?: SpeechTiming
}

export type NarrationManifest = Record<string, ManifestEntry>
