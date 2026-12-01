import type { FC, ReactNode } from 'react'
import { useCurrentFrame } from 'remotion'
import type { SubtitleCue } from '../lib/captions'
import { fonts, layout, palette, typeScale } from '../theme'

const emphasize = (text: string, em: string[] = [], accent: string): ReactNode[] => {
  if (!em.length) return [text]
  const pattern = new RegExp(`(${em.map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return text.split(pattern).map((part, i) =>
    em.includes(part) ? (
      <span key={i} style={{ color: accent, fontWeight: 700 }}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export const Subtitles: FC<{ cues: SubtitleCue[]; field: 'paper' | 'ink' }> = ({ cues, field }) => {
  const frame = useCurrentFrame()
  const cue = cues.find(c => frame >= c.from && frame < c.from + c.duration)
  if (!cue) return null
  const isInk = field === 'ink'
  return (
    <div
      style={{
        position: 'absolute',
        left: layout.marginX,
        right: layout.marginX,
        bottom: layout.subtitleBottom,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 1520,
          padding: '10px 28px 12px',
          borderRadius: 6,
          backgroundColor: isInk ? 'rgba(26, 30, 39, 0.94)' : 'rgba(20, 22, 26, 0.90)',
          border: isInk ? '1px solid rgba(244, 241, 234, 0.14)' : 'none',
          color: '#F4F1EA',
          fontFamily: fonts.sans,
          fontWeight: 600,
          fontSize: typeScale.label,
          lineHeight: 1.38,
          letterSpacing: '0.02em',
          textAlign: 'center',
        }}
      >
        {emphasize(cue.text, cue.em, palette.ink.accent)}
      </div>
    </div>
  )
}
