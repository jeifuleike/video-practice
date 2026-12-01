export const palette = {
  paper: {
    bg: '#F4F1EA',
    surface: '#ECE7DC',
    ink: '#14161A',
    secondary: 'rgba(20, 22, 26, 0.72)',
    muted: 'rgba(20, 22, 26, 0.50)',
    hairline: 'rgba(20, 22, 26, 0.14)',
    accent: '#B45309',
    accentWash: 'rgba(180, 83, 9, 0.16)',
    otherData: '#D9D2C5',
  },
  ink: {
    bg: '#121419',
    surface: '#1A1E27',
    ink: '#F4F1EA',
    secondary: 'rgba(244, 241, 234, 0.74)',
    muted: 'rgba(244, 241, 234, 0.48)',
    hairline: 'rgba(244, 241, 234, 0.13)',
    accent: '#E5942B',
    accentWash: 'rgba(229, 148, 43, 0.18)',
    otherData: '#3A404D',
    line: '#D8DEE9',
  },
} as const

export const fonts = {
  sans: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  mono: '"JetBrainsMono NF", "JetBrains Mono", Consolas, ui-monospace, monospace',
} as const

export const typeScale = {
  display: 200,
  figure: 112,
  title: 64,
  label: 36,
  note: 28,
} as const

export const layout = {
  width: 1920,
  height: 1080,
  marginX: 120,
  contentWidth: 1680,
  eyebrowY: 64,
  ruleY: 114,
  titleY: 146,
  sourceBottom: 30,
  subtitleBottom: 82,
} as const

export const tabularStyle = {
  fontVariantNumeric: 'tabular-nums' as const,
}
