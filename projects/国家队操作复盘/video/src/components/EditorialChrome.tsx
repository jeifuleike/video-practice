import type { FC, ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { fonts, layout, palette, tabularStyle, typeScale } from '../theme'

export const EditorialStage: FC<{
  field: 'paper' | 'ink'
  eyebrow: string
  rightTag?: string
  source: string
  children: ReactNode
}> = ({ field, eyebrow, rightTag, source, children }) => {
  const c = palette[field]
  return (
    <AbsoluteFill style={{ backgroundColor: c.bg, color: c.ink, fontFamily: fonts.sans }}>
      {/* Top editorial header */}
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          right: layout.marginX,
          top: layout.eyebrowY,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          fontSize: typeScale.note,
          fontWeight: 500,
          color: c.secondary,
          letterSpacing: '0.02em',
        }}
      >
        <span>{eyebrow}</span>
        {rightTag ? (
          <span style={{ fontFamily: fonts.mono, ...tabularStyle, color: c.muted }}>{rightTag}</span>
        ) : null}
      </div>
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          right: layout.marginX,
          top: layout.ruleY,
          height: 1.5,
          backgroundColor: c.hairline,
        }}
      />

      {children}

      {/* Bottom single-line source attribution */}
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          right: layout.marginX,
          bottom: layout.sourceBottom,
          fontSize: typeScale.note,
          fontWeight: 500,
          color: c.muted,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {source}
      </div>
    </AbsoluteFill>
  )
}
