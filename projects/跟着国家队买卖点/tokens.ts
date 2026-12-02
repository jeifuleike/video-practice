export const styleMeta = {
  id: 'dual-act-briefing',
  name: '方案 C 高反差双幕杂志简报流',
  defaultMode: 'fast-short',
  bpmRange: [108, 116] as const,
  lockedBpm: 112,
  lockedKey: 'Em',
} as const

export const videoSpec = {
  width: 1920,
  height: 1080,
  fps: 30,
  targetSecondsMin: 100,
  targetSecondsMax: 120,
  barSeconds: (60 / 112) * 4,
  barFrames: Math.round(((60 / 112) * 4) * 30),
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
  mono: '"Ubuntu Sans Mono", "Ubuntu Mono", Consolas, ui-monospace, monospace',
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
  rate: '+0%',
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
  '11月27号': '十一月二十七号',
  '27号': '二十七号',
  '23年10月': '二三年十月',
  '24年2月': '二四年二月',
  '25年4月': '二五年四月',
  '26年1月': '二六年一月',
  '26年': '二六年',
  '1月19号': '一月十九号',
  '6月底': '六月底',
  '12月1号': '十二月一号',
  '924': '九二四',
  '57天': '五十七天',
  '科创50': '科创五十',
  '8000亿': '八千亿',
  '300亿': '三百亿',
  '7382亿': '七千三百八十二亿',
  '1.53万亿': '一点五三万亿',
  '1.5万亿': '一点五万亿',
  '40,929元': '四万零九百二十九元',
  '41,996元': '四万一千九百九十六元',
  '35,398元': '三万五千三百九十八元',
  '6759.6亿': '六千七百五十九点六亿',
  '20.13%': '百分之二十点一三',
  '19.09%': '百分之十九点零九',
  '22.95%': '百分之二十二点九五',
  '6.74%': '百分之六点七四',
  '4.17%': '百分之四点一七',
  '4%': '百分之四',
  '23%': '百分之二十三',
  '20%': '百分之二十',
  '7%': '百分之七',
}

export const audioMix = {
  bgmDirection: 'direction-3-punchy-beat',
  bpm: 112,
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
    splitLeftWidth: 1020,
    hudWidth: 780,
    hudHeight: 152,
    hudTop: 24,
    hudRight: 80,
  },
  cover3x4: {
    width: 1080,
    height: 1440,
    safePaddingX: 90,
    safePaddingY: 120,
  },
} as const
