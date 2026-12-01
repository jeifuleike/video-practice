export const styleMeta = {
  id: 'desk-dossier',
  name: '调查桌与动态档案拼贴风',
  defaultMode: 'wave-longform',
  bpmRange: [96, 118] as const,
  shortFormBpmRange: [112, 124] as const,
} as const

export const surfaces = {
  deskOverlay: 'rgba(18, 13, 10, 0.89)',
  paperStart: '#F8F3E6',
  paperEnd: '#ECE1CB',
  clippingStart: '#F6F0E2',
  clippingEnd: '#E7DCC6',
  ticker: '#F3EFE6',
  stickyStart: '#FFF099',
  stickyEnd: '#F7DF6E',
  indexCard: '#191512',
} as const

export const inks = {
  paper: '#1F1912',
  clipping: '#19140F',
  ticker: '#1C1814',
  sticky: '#241D11',
  onDark: '#FBF6EC',
  subtitle: '#FBF5E9',
  subtitleEm: '#FFD166',
} as const

export const accents = {
  alertRed: '#C92A2A',
  warmOrange: '#D9480F',
  breakingRed: '#B42318',
  stampRed: '#B82925',
  highlighter: '#FFEE38',
  foilGold: '#F5C358',
  foilGoldBorder: 'rgba(245, 195, 88, 0.30)',
} as const

export const fonts = {
  sans: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  serif: '"SimSun", "Noto Sans SC", serif',
  mono: '"JetBrainsMono NF", "JetBrains Mono", Consolas, ui-monospace, monospace',
} as const

export const typeScale1080p = {
  display: 200,
  figure: 112,
  title: 64,
  label: 36,
  subtitle: 31,
  note: 28,
} as const

export const textures = {
  tornClipPath:
    'polygon(0% 2%, 7% 0%, 15% 2%, 24% 0%, 35% 2%, 47% 0%, 58% 2%, 69% 0%, 81% 2%, 91% 0%, 100% 2%, 100% 97%, 93% 100%, 84% 97%, 73% 100%, 62% 98%, 50% 100%, 39% 97%, 27% 100%, 16% 98%, 6% 100%, 0% 97%)',
  gridPaperBg:
    'linear-gradient(rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(155deg, #F8F3E6 0%, #ECE1CB 100%)',
  lightOrigin: { xPct: 14, yPct: 22 } as const,
} as const

export const motion = {
  cardDropSpring: { damping: 16, stiffness: 180, mass: 0.9 },
  stampHitSpring: { damping: 12, stiffness: 260, mass: 0.7 },
  boilingFps: 8,
  subtitleFadeFrames: 4,
} as const

export const audioMix = {
  targetLufs: -14,
  maxTruePeakDb: -1,
  voLufs: -16,
  musicLufs: -19,
  duckDb: 6,
  muffleLowpassHz: 420,
  muffleGainDb: -5,
} as const

export const safeZones = {
  landscape16x9: { marginX: 110, subtitleBottom: 20, maxSubtitleWidth: 1500 },
  vertical9x16: { top: 180, bottom: 380, left: 60, right: 140, subtitleBottom: 320 },
} as const
