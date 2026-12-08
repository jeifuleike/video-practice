export type LookId = 'A' | 'B' | 'C'
export type Shot = 'hook' | 'portrait'

export const SANS = '"Noto Sans SC", "Microsoft YaHei", sans-serif'
export const MONO = '"JetBrains Mono", Consolas, "Noto Sans SC", monospace'

export type Look = {
  id: LookId
  bg: string
  fog: string
  fogMax: number
  panel: string
  accents: string[]
  ink: string
  highlight: string
  muted: string
}

export const looks: Record<LookId, Look> = {
  A: {
    id: 'A',
    bg: '#03040b',
    fog: '#03040b',
    fogMax: 0.92,
    panel:
      'linear-gradient(90deg, rgba(34,230,255,0.10) 1px, transparent 1px) 0 0 / 80px 80px, linear-gradient(0deg, rgba(34,230,255,0.10) 1px, transparent 1px) 0 0 / 80px 80px, #060918',
    accents: ['#22e6ff', '#ff3dcb'],
    ink: '#ffffff',
    highlight: '#ff3dcb',
    muted: 'rgba(200,240,255,0.78)',
  },
  B: {
    id: 'B',
    bg: '#2a1b12',
    fog: '#24170f',
    fogMax: 0.86,
    panel: 'repeating-linear-gradient(180deg, #d8bf98 0 46px, #ccb088 46px 52px, #e2cba6 52px 98px, #c9a982 98px 104px)',
    accents: ['#f2a48f', '#8fcbbd', '#f4d27a', '#a9b8ec'],
    ink: '#3b2416',
    highlight: '#c9472e',
    muted: 'rgba(255,240,220,0.85)',
  },
  C: {
    id: 'C',
    bg: '#000000',
    fog: '#000000',
    fogMax: 0.95,
    panel:
      'linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px) 0 0 / 120px 120px, linear-gradient(0deg, rgba(255,255,255,0.05) 1px, transparent 1px) 0 0 / 120px 120px, #070707',
    accents: ['#e8e8e8', '#ff2a2a'],
    ink: '#ffffff',
    highlight: '#ff2a2a',
    muted: 'rgba(255,255,255,0.7)',
  },
}

export const hash = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}
