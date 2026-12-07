export interface WordTiming {
  text: string
  from: number
  to: number
}

export interface SpeechTiming {
  text: string
  words: WordTiming[]
}

export interface ScriptLine {
  id: string
  sceneId: string
  text: string
  tts?: string
  pause?: number
  emRed?: string[]
  emGreen?: string[]
  emGold?: string[]
}

export interface TtsManifestEntry {
  file: string
  seconds: number
  speech: SpeechTiming
}

export type TtsManifest = Record<string, TtsManifestEntry>
