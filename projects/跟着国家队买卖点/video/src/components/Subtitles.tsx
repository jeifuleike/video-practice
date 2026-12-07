import React from 'react'
import { interpolate, useCurrentFrame } from 'remotion'
import { fonts, inks, motion, safeZones, surfaces, typeScale1080p } from '../../../tokens'

interface SubtitleLine {
  from: number
  duration: number
  text: string
  emRed?: string[]
  emGreen?: string[]
  emGold?: string[]
}

interface SubtitlesProps {
  lines: SubtitleLine[]
  frameOverride?: number
}

function renderStyledText(text: string, emRed?: string[], emGreen?: string[], emGold?: string[]): React.ReactNode {
  const tokens: { term: string; color: string }[] = [
    ...(emRed ?? []).map(term => ({ term, color: inks.subtitleEmRed })),
    ...(emGreen ?? []).map(term => ({ term, color: inks.subtitleEmGreen })),
    ...(emGold ?? []).map(term => ({ term, color: inks.subtitleEmGold })),
  ].sort((a, b) => b.term.length - a.term.length)

  if (!tokens.length) return text

  const parts: React.ReactNode[] = []
  let cursor = 0
  let key = 0
  while (cursor < text.length) {
    let hit: { index: number; term: string; color: string } | null = null
    for (const tk of tokens) {
      const idx = text.indexOf(tk.term, cursor)
      if (idx >= 0 && (!hit || idx < hit.index)) {
        hit = { index: idx, term: tk.term, color: tk.color }
      }
    }
    if (!hit) {
      parts.push(text.slice(cursor))
      break
    }
    if (hit.index > cursor) parts.push(text.slice(cursor, hit.index))
    parts.push(
      <span key={key++} style={{ color: hit.color }}>
        {hit.term}
      </span>,
    )
    cursor = hit.index + hit.term.length
  }
  return parts
}

export const Subtitles: React.FC<SubtitlesProps> = ({ lines, frameOverride }) => {
  const current = useCurrentFrame()
  const frame = frameOverride ?? current
  const active = lines.find(l => frame >= l.from && frame <= l.from + l.duration + 3)
  if (!active) return null

  const local = frame - active.from
  const fade = motion.subtitleFadeFrames
  const opacity = interpolate(local, [0, fade, active.duration, active.duration + fade], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: safeZones.landscape16x9.subtitleBottom,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 50,
        opacity,
      }}
    >
      <div
        style={{
          maxWidth: safeZones.landscape16x9.maxSubtitleWidth,
          backgroundColor: surfaces.subtitleBg,
          borderLeft: `1.5px solid ${surfaces.subtitleBorder}`,
          borderRight: `1.5px solid ${surfaces.subtitleBorder}`,
          borderTop: `1.5px solid ${surfaces.subtitleBorder}`,
          borderBottom: `1.5px solid ${surfaces.subtitleBorder}`,
          borderRadius: 12,
          padding: '11px 38px',
          boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
          fontFamily: fonts.sans,
          fontSize: typeScale1080p.subtitle,
          fontWeight: 800,
          lineHeight: 1.2,
          color: inks.subtitle,
          letterSpacing: '0.015em',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {renderStyledText(active.text, active.emRed, active.emGreen, active.emGold)}
      </div>
    </div>
  )
}
