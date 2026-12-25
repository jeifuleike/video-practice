export const styleMeta = {
  id: 'phone-holdings-briefing',
  name: '手机持仓页',
  defaultMode: 'calm-short',
  bpmRange: [108, 118] as const,
} as const

export const surfaces = {
  primary: '#0E1015',
  stageGradient: 'radial-gradient(ellipse at 28% 36%, #232630 0%, #13151B 56%, #0B0D11 100%)',
  phoneBezel: '#0A0B0E',
  phoneScreen: '#F3F5F8',
  phoneCard: '#FFFFFF',
  cardOnDark: 'rgba(255, 255, 255, 0.05)',
  pushOnDark: 'rgba(244, 246, 249, 0.96)',
  pushBannerDark: '#171A21',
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
  upOnLight: '#E5383B',
  upOnDark: '#FF4D4F',
  downOnLight: '#129A61',
  downOnDark: '#22C57E',
  downSoftOnDark: '#86EFAC',
  costOnLight: '#B7881F',
  goldOnDark: '#F5C85B',
  silent: '#94A3B8',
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
  label: 30,
  subtitle: 38,
  note: 26,
} as const

export const motion = {
  popSpring: { damping: 16, stiffness: 260, mass: 0.75 },
  pushSlideSpring: { damping: 18, stiffness: 220, mass: 0.8 },
  staggerFrames: 5,
  medianShotFrames: 75,
  punchFrames: 4,
  subtitleFadeFrames: 2,
} as const

export const optics = {
  cameraDrift: [1, 1.03] as const,
  grainOpacity: 0.035,
  grainFps: 8,
  vignetteOpacity: 0.34,
  ambientSheenOpacity: 0.07,
  perspectivePx: 1400,
  phoneTiltYDeg: 4,
  glassHighlight: 'rgba(255, 255, 255, 0.14)',
  motionBlurShutterAngle: 120,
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
  vertical9x16: { top: 180, bottom: 380, left: 60, right: 140, subtitleBottom: 480 },
  landscape16x9: {
    marginX: 80,
    contentBottomY: 920,
    subtitleBottom: 26,
    maxSubtitleWidth: 1520,
    singlePhone: { left: 140, top: 46, width: 524, height: 874 },
    dualPhoneLeft: { left: 80, top: 46, width: 484, height: 874 },
    dualPhoneRight: { left: 602, top: 46, width: 484, height: 874 },
  },
} as const
