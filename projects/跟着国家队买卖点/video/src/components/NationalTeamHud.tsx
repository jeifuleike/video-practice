import React from 'react'
import { accents, fields, fonts, safeZones } from '../../../tokens'

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const pa = parseInt(hexA.slice(1), 16)
  const pb = parseInt(hexB.slice(1), 16)
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * c)
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * c)
  const b = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * c)
  return `rgb(${r}, ${g}, ${b})`
}

export interface NationalTeamHudProps {
  lightBlend?: number
  period: string
  scaleTrillion: number
  scalePrefix?: string
  scaleSuffix?: string
  profitLabel: string
  profitValue: string
  tone?: 'buy' | 'sell' | 'neutral'
  pulse?: number
}

export const NationalTeamHud: React.FC<NationalTeamHudProps> = ({
  lightBlend = 0,
  period,
  scaleTrillion,
  scalePrefix = '~',
  scaleSuffix = '万亿',
  profitLabel,
  profitValue,
  tone = 'buy',
  pulse = 0,
}) => {
  const { hudWidth, hudTop, hudRight } = safeZones.landscape16x9
  const lb = Math.max(0, Math.min(1, lightBlend))
  const accentCol =
    tone === 'sell'
      ? lerpColor(accents.sellOnDark, accents.sell, lb)
      : lerpColor(accents.buyOnDark, accents.buy, lb)
  const headerBg =
    tone === 'sell'
      ? accents.sell
      : tone === 'neutral'
        ? '#334155'
        : lerpColor(accents.brand, fields.bone.ink, lb)
  const bodyBg = lerpColor('#181C24', '#FFFFFF', lb)
  const borderCol = lerpColor('#3B4252', fields.bone.ink, lb)
  const dividerCol = lerpColor('#2D3442', '#CBD5E1', lb)
  const ink = lerpColor(fields.obsidian.ink, fields.bone.ink, lb)
  const subInk = lerpColor(fields.obsidian.secondaryInk, fields.bone.secondaryInk, lb)
  const trackBg = lerpColor('#2B313E', '#E2DFD7', lb)
  const barPct = Math.min(100, Math.max(5, (scaleTrillion / 1.6) * 100))
  const bumpScale = 1 + pulse * 0.03

  return (
    <div
      style={{
        position: 'absolute',
        top: hudTop,
        right: hudRight,
        width: hudWidth,
        zIndex: 35,
        fontFamily: fonts.sans,
        transform: `scale(${bumpScale})`,
        transformOrigin: 'top right',
      }}
    >
      <div
        style={{
          height: 40,
          backgroundColor: headerBg,
          padding: '0 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#FFFFFF',
          fontSize: 28,
          fontWeight: 900,
          lineHeight: 1,
        }}
      >
        <span>国家队账本 · 估算</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{period}</span>
      </div>
      <div
        style={{
          display: 'flex',
          backgroundColor: bodyBg,
          borderLeft: `2px solid ${borderCol}`,
          borderRight: `2px solid ${borderCol}`,
          borderBottom: `2px solid ${borderCol}`,
          borderTop: 'none',
        }}
      >
        <div
          style={{
            width: 356,
            padding: '10px 18px 12px',
            borderRight: `2px solid ${dividerCol}`,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700, color: subInk, lineHeight: 1.15 }}>在市ETF资金</div>
          <div
            style={{
              fontSize: 40,
              fontWeight: 900,
              color: ink,
              lineHeight: 1.08,
              marginTop: 4,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {scalePrefix}
            {scaleTrillion.toFixed(2)}
            {scaleSuffix}
          </div>
          <div style={{ height: 8, marginTop: 8, backgroundColor: trackBg, overflow: 'hidden' }}>
            <div style={{ width: `${barPct}%`, height: '100%', backgroundColor: accentCol }} />
          </div>
        </div>
        <div
          style={{
            flex: 1,
            padding: '10px 18px 12px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700, color: subInk, lineHeight: 1.15, whiteSpace: 'nowrap' }}>
            {profitLabel}
          </div>
          <div
            style={{
              fontSize: 36,
              fontWeight: 900,
              color: tone === 'neutral' ? ink : accentCol,
              lineHeight: 1.1,
              marginTop: 6,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {profitValue}
          </div>
        </div>
      </div>
    </div>
  )
}
