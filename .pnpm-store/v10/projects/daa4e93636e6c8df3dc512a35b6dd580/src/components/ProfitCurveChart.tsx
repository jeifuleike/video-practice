import React from 'react'
import { fonts, phoneTheme } from '../../../tokens'

export interface BuyMarker {
  date: string
  label: string
  /** Offset of label pill relative to dot */
  labelDx?: number
  labelDy?: number
  anchor?: 'start' | 'middle' | 'end'
}

export interface ProfitCurveChartProps {
  idPrefix: string
  /** Daily [YYYY-MM-DD, pnlYuan] series for the active time window */
  series: [string, number][]
  /** Smooth float cursor 1..series.length */
  visibleFloat: number
  /** Optional blind-hold divergence curve (shown after sell date) */
  holdSeries?: [string, number][]
  holdVisibleFloat?: number
  /** Buy dates rendered as orange dots along the curve */
  buyDates?: string[]
  /** Optional labeled buy markers (e.g. 2-3-5 pyramid trigger callouts in zoomed first-year view) */
  buyMarkers?: BuyMarker[]
  minVal: number
  maxVal: number
  yTicks: number[]
  xTickDates: string[]
  worstPin?: { date: string; pnl: number; label: string }
  streakRange?: [string, string]
  streakStrength?: number
  width?: number
  height?: number
}

function fmtShortK(v: number): string {
  if (v === 0) return '0'
  const sign = v > 0 ? '+' : '−'
  const abs = Math.abs(v)
  if (abs >= 10000) {
    const w = abs / 10000
    return `${sign}${Number.isInteger(w) ? w.toFixed(0) : w.toFixed(1)}万`
  }
  return `${sign}${Math.round(abs / 1000)}k`
}

export const ProfitCurveChart: React.FC<ProfitCurveChartProps> = ({
  idPrefix,
  series,
  visibleFloat,
  holdSeries,
  holdVisibleFloat = 0,
  buyDates,
  buyMarkers,
  minVal,
  maxVal,
  yTicks,
  xTickDates,
  worstPin,
  streakRange,
  streakStrength = 0,
  width = 414,
  height = 352,
}) => {
  const pad = { top: 20, right: 16, bottom: 54, left: 54 }
  const iw = width - pad.left - pad.right
  const ih = height - pad.top - pad.bottom

  const totalLen = Math.max(2, holdSeries ? Math.max(series.length, holdSeries.length) : series.length)
  const xAt = (i: number) => pad.left + (i / (totalLen - 1)) * iw
  const yAt = (v: number) => pad.top + ((maxVal - v) / (maxVal - minVal)) * ih
  const yZero = yAt(0)

  const clampVis = Math.max(2, Math.min(series.length, visibleFloat))
  const fullN = Math.floor(clampVis)
  const frac = fullN < series.length ? clampVis - fullN : 0

  // Downsample long series gently while preserving exact tip & extrema
  const step = series.length > 350 ? 2 : 1
  const pts: [number, number][] = []
  for (let i = 0; i < fullN; i++) {
    if (i === 0 || i === fullN - 1 || i % step === 0) {
      pts.push([xAt(i), yAt(series[i][1])])
    }
  }
  if (frac > 0.001 && fullN < series.length) {
    const p0 = series[fullN - 1][1]
    const p1 = series[fullN][1]
    pts.push([xAt(fullN - 1 + frac), yAt(p0 + (p1 - p0) * frac)])
  }

  const tip = pts[pts.length - 1]
  const tipVal =
    frac > 0.001 && fullN < series.length
      ? series[fullN - 1][1] + (series[fullN][1] - series[fullN - 1][1]) * frac
      : series[fullN - 1][1]
  const tipIsPos = tipVal >= 0

  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${tip[0].toFixed(1)},${yZero.toFixed(1)} L${pts[0][0].toFixed(1)},${yZero.toFixed(1)} Z`

  // Optional locked horizontal extension for follow-sell (from end of follow-sell to end of holdSeries)
  const showHold = holdSeries && holdVisibleFloat > series.length
  const holdEndIdx = showHold ? Math.min(holdSeries.length - 1, Math.floor(holdVisibleFloat) - 1) : -1
  let holdPath = ''
  let holdTip: [number, number] | null = null
  if (showHold && holdEndIdx >= series.length) {
    const hPts: [number, number][] = []
    for (let i = series.length - 1; i <= holdEndIdx; i++) {
      if (i === series.length - 1 || i === holdEndIdx || i % 2 === 0) {
        hPts.push([xAt(i), yAt(holdSeries[i][1])])
      }
    }
    holdPath = hPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
    holdTip = hPts[hPts.length - 1]
  }

  // Optional continuous underwater streak band
  let streakX0 = 0
  let streakW = 0
  if (streakRange && streakStrength > 0.02) {
    const i0 = series.findIndex(([d]) => d >= streakRange[0])
    const i1 = series.findIndex(([d]) => d >= streakRange[1])
    if (i0 >= 0 && i1 > i0 && i0 < fullN) {
      streakX0 = xAt(i0)
      streakW = Math.max(4, xAt(Math.min(i1, fullN - 1)) - streakX0)
    }
  }

  // Optional buy dots & labeled buy callouts
  const buySet = buyDates ? new Set(buyDates) : null
  const buyDots: [number, number][] = []
  if (buySet) {
    for (let i = 0; i < fullN; i++) {
      if (buySet.has(series[i][0])) {
        buyDots.push([xAt(i), yAt(series[i][1])])
      }
    }
  }
  const activeMarkers: { x: number; y: number; marker: BuyMarker }[] = []
  if (buyMarkers?.length) {
    for (const marker of buyMarkers) {
      const idx = series.findIndex(([d]) => d === marker.date)
      if (idx >= 0 && idx < fullN) {
        activeMarkers.push({ x: xAt(idx), y: yAt(series[idx][1]), marker })
      }
    }
  }

  // Optional worst PnL pin once cursor passes it
  const worstIdx = worstPin ? series.findIndex(([d]) => d === worstPin.date) : -1
  const showWorst = worstPin && worstIdx >= 0 && worstIdx < fullN

  // Compact daily PnL ribbon directly under X-axis
  const ribbonY = height - 14
  const ribbonH = 9
  const ribbonCount = Math.min(fullN, series.length)
  const ribbonBuckets = 68
  const bucketW = iw / ribbonBuckets

  const aboveId = `${idPrefix}-above`
  const belowId = `${idPrefix}-below`
  const redGradId = `${idPrefix}-redg`
  const greenGradId = `${idPrefix}-grng`

  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={aboveId}>
          <rect x={pad.left - 2} y={pad.top - 6} width={iw + 6} height={Math.max(0, yZero - pad.top + 6)} />
        </clipPath>
        <clipPath id={belowId}>
          <rect x={pad.left - 2} y={yZero} width={iw + 6} height={Math.max(0, pad.top + ih - yZero + 6)} />
        </clipPath>
        <linearGradient id={redGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E5383B" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E5383B" stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={greenGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#129A61" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#129A61" stopOpacity="0.42" />
        </linearGradient>
      </defs>

      {/* Horizontal gridlines + Y labels */}
      {yTicks.map(v => {
        const y = yAt(v)
        const isZero = v === 0
        return (
          <g key={v}>
            <line
              x1={pad.left}
              x2={pad.left + iw}
              y1={y}
              y2={y}
              stroke={isZero ? '#B7881F' : '#E2E8F0'}
              strokeWidth={isZero ? 2 : 1}
              strokeDasharray={isZero ? '5 4' : undefined}
            />
            <text
              x={pad.left - 8}
              y={y + 6}
              textAnchor="end"
              fontSize={16}
              fontWeight={isZero ? 800 : 700}
              fill={isZero ? '#A37416' : '#94A3B8'}
              style={{ fontFamily: fonts.mono }}
            >
              {fmtShortK(v)}
            </text>
          </g>
        )
      })}

      {/* Optional 53-day continuous green streak band */}
      {streakW > 0 ? (
        <g opacity={streakStrength}>
          <rect
            x={streakX0}
            y={yZero}
            width={streakW}
            height={pad.top + ih - yZero}
            fill="rgba(245, 200, 91, 0.22)"
          />
          <line x1={streakX0} x2={streakX0} y1={pad.top} y2={pad.top + ih} stroke="#D99A1E" strokeWidth={1.5} strokeDasharray="3 3" />
          <line x1={streakX0 + streakW} x2={streakX0 + streakW} y1={pad.top} y2={pad.top + ih} stroke="#D99A1E" strokeWidth={1.5} strokeDasharray="3 3" />
        </g>
      ) : null}

      {/* Two-tone area fills & strokes */}
      <path d={areaPath} fill={`url(#${redGradId})`} clipPath={`url(#${aboveId})`} />
      <path d={areaPath} fill={`url(#${greenGradId})`} clipPath={`url(#${belowId})`} />
      <path d={linePath} fill="none" stroke={phoneTheme.upOnLight} strokeWidth={3} strokeLinejoin="round" clipPath={`url(#${aboveId})`} />
      <path d={linePath} fill="none" stroke={phoneTheme.downOnLight} strokeWidth={3} strokeLinejoin="round" clipPath={`url(#${belowId})`} />

      {/* Buy dots */}
      {buyDots.map(([bx, by], idx) => (
        <circle key={idx} cx={bx} cy={by} r={buyMarkers?.length ? 4.6 : 4.0} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={1.6} />
      ))}

      {/* Optional labeled buy markers (e.g. 2-3-5 pyramid condition order callouts) */}
      {activeMarkers.map(({ x, y, marker }) => {
        const lx = x + (marker.labelDx ?? 0)
        const ly = y + (marker.labelDy ?? -28)
        const anchor = marker.anchor ?? 'middle'
        const pillW = Math.max(72, Math.round(marker.label.length * 10.5 + 16))
        const pillX = anchor === 'start' ? lx : anchor === 'end' ? lx - pillW : lx - pillW / 2
        const clampedPillX = Math.min(pad.left + iw - pillW, Math.max(pad.left + 2, pillX))
        const pillCenterX = clampedPillX + pillW / 2
        const clampedLy = Math.max(pad.top + 14, ly)
        return (
          <g key={marker.date}>
            <line
              x1={x}
              y1={y - 5}
              x2={pillCenterX}
              y2={clampedLy + 8}
              stroke="#D97706"
              strokeWidth={1.3}
              strokeDasharray="3 2"
            />
            <rect
              x={clampedPillX}
              y={clampedLy - 13}
              width={pillW}
              height={21}
              rx={6}
              fill="#FEF3C7"
              stroke="#D97706"
              strokeWidth={1.2}
            />
            <text
              x={pillCenterX}
              y={clampedLy + 2.5}
              textAnchor="middle"
              fontSize={13.5}
              fontWeight={800}
              fill="#92400E"
            >
              {marker.label}
            </text>
          </g>
        )
      })}

      {/* Follow-sell locked flat line + blind-hold plunging divergence */}
      {showHold && holdTip ? (
        <g>
          <line
            x1={tip[0]}
            y1={tip[1]}
            x2={holdTip[0]}
            y2={tip[1]}
            stroke={phoneTheme.upOnLight}
            strokeWidth={2.4}
            strokeDasharray="5 4"
          />
          <circle cx={holdTip[0]} cy={tip[1]} r={5} fill={phoneTheme.upOnLight} stroke="#FFFFFF" strokeWidth={2} />
          <path d={holdPath} fill="none" stroke="#64748B" strokeWidth={2.8} strokeDasharray="5 3" strokeLinejoin="round" />
          <circle cx={holdTip[0]} cy={holdTip[1]} r={5.5} fill="#475569" stroke="#FFFFFF" strokeWidth={2} />
        </g>
      ) : null}

      {/* Worst PnL pin */}
      {showWorst ? (
        <g>
          <circle cx={xAt(worstIdx)} cy={yAt(worstPin.pnl)} r={5.5} fill={phoneTheme.downOnLight} stroke="#FFFFFF" strokeWidth={2} />
          <rect
            x={Math.min(pad.left + iw - 122, Math.max(pad.left + 4, xAt(worstIdx) - 56))}
            y={Math.min(pad.top + ih - 24, yAt(worstPin.pnl) + 8)}
            width={118}
            height={24}
            rx={6}
            fill="#E2F7EE"
            stroke={phoneTheme.downOnLight}
            strokeWidth={1.2}
          />
          <text
            x={Math.min(pad.left + iw - 63, Math.max(pad.left + 63, xAt(worstIdx) + 3))}
            y={Math.min(pad.top + ih - 7, yAt(worstPin.pnl) + 25)}
            textAnchor="middle"
            fontSize={15}
            fontWeight={800}
            fill="#0F7A4D"
            style={{ fontFamily: fonts.mono }}
          >
            {worstPin.label}
          </text>
        </g>
      ) : null}

      {/* Active live tip dot */}
      <circle cx={tip[0]} cy={tip[1]} r={9} fill={tipIsPos ? phoneTheme.upOnLight : phoneTheme.downOnLight} opacity={0.22} />
      <circle cx={tip[0]} cy={tip[1]} r={4.8} fill={tipIsPos ? phoneTheme.upOnLight : phoneTheme.downOnLight} stroke="#FFFFFF" strokeWidth={2} />

      {/* X-axis ticks */}
      {xTickDates.map((dt, tickIdx) => {
        const refArr = holdSeries ?? series
        const idx = refArr.findIndex(([d]) => d >= dt)
        if (idx < 0) return null
        return (
          <text
            key={dt}
            x={xAt(idx)}
            y={pad.top + ih + 24}
            textAnchor={tickIdx === 0 ? 'start' : tickIdx === xTickDates.length - 1 ? 'end' : 'middle'}
            fontSize={16}
            fontWeight={700}
            fill="#94A3B8"
            style={{ fontFamily: fonts.mono }}
          >
            {dt.slice(2, 7).replace('-', '.')}
          </text>
        )
      })}

      {/* Bottom daily red/green PnL ribbon */}
      <rect x={pad.left} y={ribbonY} width={iw} height={ribbonH} rx={4} fill="#EDF1F5" />
      {Array.from({ length: ribbonBuckets }, (_, b) => {
        const i = Math.floor((b / ribbonBuckets) * totalLen)
        if (i >= ribbonCount) return null
        const val = series[i][1]
        return (
          <rect
            key={b}
            x={pad.left + b * bucketW}
            y={ribbonY}
            width={Math.max(1.5, bucketW - 0.6)}
            height={ribbonH}
            fill={val < 0 ? phoneTheme.downOnLight : phoneTheme.upOnLight}
          />
        )
      })}
    </svg>
  )
}
