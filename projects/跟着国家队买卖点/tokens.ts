export const styleMeta = {
  id: 'dual-act-briefing',
  name: '方案 C 高反差双幕杂志简报流',
  defaultMode: 'fast-short',
  bpmRange: [118, 126] as const,
  lockedBpm: 122,
  lockedKey: 'Em',
} as const

export const videoSpec = {
  width: 1920,
  height: 1080,
  fps: 30,
  targetSecondsMin: 80,
  targetSecondsMax: 95,
  barSeconds: (60 / 122) * 4,
  barFrames: Math.round(((60 / 122) * 4) * 30),
} as const

export const fields = {
  bone: {
    ground: '#F4F1EA',
    ink: '#111318',
    accent: '#D92D20',
    secondaryData: '#0284C7',
    secondaryInk: '#475569',
    gridLine: 'rgba(17, 19, 24, 0.11)',
    supportBand: 'rgba(217, 45, 32, 0.10)',
  },
  obsidian: {
    ground: '#111318',
    ink: '#F8FAFC',
    accent: '#EF4444',
    secondaryData: '#38BDF8',
    secondaryInk: '#94A3B8',
    gridLine: 'rgba(248, 250, 252, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.05)',
  },
  verdict: {
    ground: '#D92D20',
    ink: '#FFFFFF',
    accent: '#FDE047',
    secondaryData: '#111318',
    secondaryInk: 'rgba(255, 255, 255, 0.85)',
  },
} as const

export const surfaces = {
  primary: fields.bone.ground,
  secondary: fields.obsidian.ground,
  card: 'rgba(255, 255, 255, 0.05)',
  subtitleBg: '#111318',
  subtitleBorder: '#F4F1EA',
} as const

export const inks = {
  onDark: '#F8FAFC',
  onLight: '#111318',
  secondaryOnDark: '#94A3B8',
  secondaryOnLight: '#475569',
  subtitle: '#FFFFFF',
  subtitleEmRed: '#F87171',
  subtitleEmGold: '#FDE047',
} as const

export const accents = {
  brand: '#D92D20',
  buy: '#D92D20',
  buyOnDark: '#F87171',
  sell: '#0284C7',
  sellOnDark: '#38BDF8',
  highlight: '#FDE047',
  positive: '#D92D20',
  negative: '#0284C7',
} as const

export const fonts = {
  display: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  sans: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  mono: '"Ubuntu Sans Mono", Consolas, ui-monospace, monospace',
} as const

export const typeScale1080p = {
  display: 180,
  figure: 132,
  title: 58,
  kineticWord: 48,
  label: 36,
  subtitle: 34,
  note: 28,
} as const

export const motion = {
  popSpring: { damping: 16, stiffness: 260, mass: 0.75 },
  wipeFrames: 7,
  punchFrames: 4,
  subtitleFadeFrames: 2,
  visualRefreshMinSec: 2,
  visualRefreshMaxSec: 4,
} as const

export const voiceConfig = {
  engine: 'edge-tts',
  minPackageVersion: '7.3.1',
  slug: 'v2-yunjian-punchy',
  voice: 'zh-CN-YunjianNeural',
  rate: '+14%',
  pitch: '+0Hz',
  boundary: 'WordBoundary',
} as const

export const pronunciationMap: Record<string, string> = {
  '300ETF': '三百 E-T-F',
  '沪深300': '沪深三百',
  'A500': 'A 五百',
  'ETF': 'E-T-F',
  'XIRR': '综合年化',
  '类平准基金': '类、平准基金',
  '11-27': '十一月二十七号',
  '11月27日': '十一月二十七号',
}

export const audioMix = {
  bgmDirection: 'direction-3-punchy-beat',
  bpm: 122,
  musicalKey: 'Em',
  targetLufs: -14,
  maxTruePeakDb: -1,
  voLufs: -16,
  musicLufs: -19,
  duckDb: 6,
  duckAttackSec: 0.08,
  duckReleaseSec: 0.6,
  muffleLowpassHz: 420,
  muffleGainDb: -5,
  sfxMaxDriftFrames: 3,
} as const

export const safeZones = {
  landscape16x9: {
    marginX: 80,
    topHeaderY: 40,
    contentTopY: 110,
    contentBottomY: 920,
    subtitleBottom: 26,
    maxSubtitleWidth: 1520,
    splitLeftWidth: 1190,
  },
  cover3x4: {
    width: 1080,
    height: 1440,
    safePaddingX: 90,
    safePaddingY: 120,
  },
} as const
