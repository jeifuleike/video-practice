export const styleMeta = {
  id: 'phone-holdings-briefing',
  name: 'V3 纯 C 手机持仓页',
  defaultMode: 'calm-short',
  bpmRange: [108, 116] as const,
  lockedBpm: 112,
  lockedKey: 'Em',
} as const

export const videoSpec = {
  width: 1920,
  height: 1080,
  fps: 30,
  targetSecondsMin: 95,
  targetSecondsMax: 115,
  barSeconds: (60 / 112) * 4,
  barFrames: Math.round(((60 / 112) * 4) * 30),
} as const

// Pure-C Phone Holdings Theme (V3 primary design tokens)
export const phoneTheme = {
  stageBg: '#0E1015',
  stageGradient: 'radial-gradient(ellipse at 28% 36%, #232630 0%, #13151B 56%, #0B0D11 100%)',
  bezel: '#0A0B0E',
  bezelBorder: 'rgba(255, 255, 255, 0.11)',
  island: '#090A0D',
  screenBg: '#F3F5F8',
  cardBg: '#FFFFFF',
  inkOnScreen: '#11161E',
  subInkOnScreen: '#64748B',
  dividerOnScreen: '#EEF2F6',
  // A-share semantic colors (Red = profit/buy, Green = loss/underwater)
  upOnLight: '#E5383B',
  upOnDark: '#FF4D4F',
  downOnLight: '#129A61',
  downOnDark: '#22C57E',
  downSoftOnDark: '#86EFAC',
  costOnLight: '#B7881F',
  goldOnDark: '#F5C85B',
  silentInk: '#94A3B8',
  silentBorder: 'rgba(148, 163, 184, 0.58)',
  pushBg: 'rgba(244, 246, 249, 0.96)',
  pushDarkBg: '#171A21',
  badgeEstBg: '#FFF2D6',
  badgeEstInk: '#9B6B12',
  calendarOff: '#EDF1F5',
  // Geometry (1080p)
  singlePhone: { left: 140, top: 46, width: 524, height: 874, radius: 58, inset: 13 },
  dualPhoneLeft: { left: 80, top: 46, width: 484, height: 874, radius: 58, inset: 13 },
  dualPhoneRight: { left: 602, top: 46, width: 484, height: 874, radius: 58, inset: 13 },
  islandSize: { width: 118, height: 30, top: 15 },
} as const

// Retained structural exports for legacy Remotion scene compatibility until Act I-IV rewrite
export const fields = {
  bone: {
    ground: '#F3F5F8',
    ink: '#11161E',
    accent: '#E5383B',
    secondaryData: '#129A61',
    secondaryInk: '#64748B',
    gridLine: 'rgba(17, 22, 30, 0.10)',
    supportBand: 'rgba(229, 56, 59, 0.10)',
  },
  obsidian: {
    ground: '#13151B',
    ink: '#F8FAFC',
    accent: '#FF4D4F',
    secondaryData: '#22C57E',
    secondaryInk: '#94A3B8',
    gridLine: 'rgba(248, 250, 252, 0.10)',
    cardFill: 'rgba(255, 255, 255, 0.05)',
  },
  verdict: {
    ground: '#E5383B',
    ink: '#FFFFFF',
    accent: '#F5C85B',
    secondaryData: '#0E1015',
    secondaryInk: 'rgba(255, 255, 255, 0.85)',
  },
} as const

export const surfaces = {
  primary: phoneTheme.screenBg,
  secondary: phoneTheme.stageBg,
  card: 'rgba(255, 255, 255, 0.05)',
  subtitleBg: 'rgba(10, 12, 16, 0.90)',
  subtitleBorder: 'rgba(255, 255, 255, 0.22)',
} as const

export const inks = {
  onDark: '#F8FAFC',
  onLight: '#11161E',
  secondaryOnDark: '#94A3B8',
  secondaryOnLight: '#64748B',
  subtitle: '#FFFFFF',
  subtitleEmRed: '#FF6B6B',
  subtitleEmGreen: '#22C57E',
  subtitleEmGold: '#F5C85B',
} as const

export const accents = {
  brand: '#E5383B',
  buy: '#E5383B',
  buyOnDark: '#FF4D4F',
  sell: '#129A61',
  sellOnDark: '#22C57E',
  silent: '#94A3B8',
  highlight: '#F5C85B',
  positive: '#E5383B',
  negative: '#129A61',
} as const

export const fonts = {
  display: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  sans: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  mono: '"JetBrainsMono NF", "JetBrains Mono", "Ubuntu Mono", Consolas, ui-monospace, monospace',
} as const

export const typeScale1080p = {
  display: 158,
  figure: 92,
  title: 62,
  kineticWord: 48,
  label: 30,
  subtitle: 38,
  note: 26,
} as const

export const motion = {
  popSpring: { damping: 16, stiffness: 260, mass: 0.75 },
  pushSlideSpring: { damping: 18, stiffness: 220, mass: 0.8 },
  wipeFrames: 8,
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
  '510300.SH': '沪深三百 E-T-F',
  '510300': '五一零三零零',
  '300ETF': '三百 E-T-F',
  '沪深300ETF': '沪深三百 E-T-F',
  '沪深300': '沪深三百',
  'A500': 'A 五百',
  'ETF': 'E-T-F',
  'XIRR': '综合年化',
  '类平准基金': '类、平准基金',
  '11-27': '十一月二十七号',
  '11月27日': '十一月二十七号',
  '11月27号': '十一月二十七号',
  '11-26': '十一月二十六号',
  '11月26号': '十一月二十六号',
  '23年10月': '二三年十月',
  '24年2月': '二四年二月',
  '25年4月': '二五年四月',
  '26年上半年': '二六年上半年',
  '26年1月': '二六年一月',
  '26年6月': '二六年六月',
  '26年12月': '二六年十二月',
  '26年': '二六年',
  '12月1号': '十二月一号',
  '924': '九二四',
  '科创50': '科创五十',
  '0条推送': '零条推送',
  '45天': '四十五天',
  '50天': '五十天',
  '55天': '五十五天',
  '57天': '五十七天',
  '77天': '七十七天',
  '108天': '一百零八天',
  '32个月': '三十二个月',
  '1.53万亿': '一点五三万亿',
  '1.5万亿': '一点五万亿',
  '1.05万亿': '一点零五万亿',
  '8000亿': '八千亿',
  '7382亿': '七千三百八十二亿',
  '6759.6亿': '六千七百五十九点六亿',
  '300亿': '三百亿',
  '147,495元': '十四万七千四百九十五元',
  '126,078元': '十二万六千零七十八元',
  '47,495元': '四万七千四百九十五元',
  '21,417元': '两万一千四百一十七元',
  '9,044元': '九千零四十四元',
  '3,150元': '三千一百五十元',
  '14.7万': '十四点七万',
  '12.6万': '十二点六万',
  '2.1万': '两万一',
  '4.17%': '百分之四点一七',
  '0.18%': '百分之零点一八',
  '22.2%': '百分之二十二点二',
  '22.24%': '百分之二十二点二四',
  '47.5%': '百分之四十七点五',
  '23.39%': '百分之二十三点三九',
  '65%': '百分之六十五',
  '4%': '百分之四',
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
    topHeaderY: 46,
    contentTopY: 46,
    contentBottomY: 920,
    subtitleBottom: 26,
    maxSubtitleWidth: 1520,
    splitLeftWidth: 680,
    hudWidth: 524,
    hudHeight: 874,
    hudTop: 46,
    hudRight: 80,
  },
  cover3x4: {
    width: 1080,
    height: 1440,
    safePaddingX: 84,
    safePaddingY: 110,
  },
} as const
