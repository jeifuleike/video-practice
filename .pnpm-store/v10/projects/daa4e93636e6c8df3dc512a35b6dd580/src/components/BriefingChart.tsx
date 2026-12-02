import React from 'react'
import { accents, fields, fonts } from '../../../tokens'
import { findBarIndex, type DailyBar } from '../data/marketData'

export interface ChartMarker {
  id: string
  date: string
  value: number
  kind: 'buy' | 'sell' | 'mega'
  tag: string
  sub?: string
  offsetX: number
  offsetY: number
  anchor?: 'start' | 'middle' | 'end'
  progress: number
}

export interface ChartBand {
  fromDate: string
  toDate: string
  label?: string
  labelAnchor?: 'start' | 'middle' | 'end'
  color: string
  borderColor?: string
  progress: number
}

export interface SecondaryLineConfig {
  values: number[]
  minVal: number
  maxVal: number
  yTicks: number[]
  tickSuffix?: string
  color: string
  fill?: string
}

export interface OverlayLineConfig {
  values: number[]
  color: string
  dashed?: boolean
  startIndex?: number
  showUnderWaterShade?: boolean
  showRightTag?: boolean
}

export interface SubPanelCallout {
  date: string
  text: string
  color?: string
  anchor?: 'start' | 'middle' | 'end'
  offsetX?: number
  offsetY?: number
}

export interface SubPanelConfig {
  kind: 'holding-area' | 'flow-bars'
  values: number[]
  minVal: number
  maxVal: number
  height: number
  label: string
  ticks?: { value: number; label: string }[]
  highlightDates?: string[]
  callouts?: SubPanelCallout[]
}

export interface ChartLegendItem {
  text: string
  color: string
}

interface BriefingChartProps {
  series: DailyBar[]
  width: number
  height: number
  minVal: number
  maxVal: number
  yTicks: number[]
  xTickDates: string[]
  xTickFormat?: 'yy.mm' | 'mm-dd'
  drawProgress: number
  visibleCount?: number
  subPanelVisibleCount?: number
  plotType?: 'line' | 'candles'
  lineColor?: string
  legend?: ChartLegendItem[]
  secondaryLine?: SecondaryLineConfig
  overlayLine?: OverlayLineConfig
  subPanel?: SubPanelConfig
  showVolume?: boolean
  highlightVolumeDate?: string
  highlightCandleDate?: string
  highlightCandleProgress?: number
  bands?: ChartBand[]
  markers?: ChartMarker[]
  dark?: boolean
}

export const BriefingChart: React.FC<BriefingChartProps> = ({
  series,
  width,
  height,
  minVal,
  maxVal,
  yTicks,
  xTickDates,
  xTickFormat = 'yy.mm',
  drawProgress,
  visibleCount,
  subPanelVisibleCount,
  plotType = 'line',
  lineColor,
  legend,
  secondaryLine,
  overlayLine,
  subPanel,
  showVolume = false,
  highlightVolumeDate,
  highlightCandleDate,
  highlightCandleProgress = 0,
  bands = [],
  markers = [],
  dark = false,
}) => {
  // Generous right padding (>= 88) prevents any right-edge clipping (fixes prototype defect #2)
  const subGap = 44
  const pad = {
    top: 62,
    right: secondaryLine ? 128 : overlayLine?.showRightTag ? 98 : 88,
    bottom: subPanel ? subGap + subPanel.height + 44 : showVolume ? 96 : 56,
    left: 96,
  }
  const iw = width - pad.left - pad.right
  const ih = height - pad.top - pad.bottom
  const volTop = pad.top + ih + 10
  const volH = showVolume ? 38 : 0
  const subTop = pad.top + ih + subGap
  const barInset = plotType === 'candles' ? (series.length >= 40 ? 16 : 24) : 0

  const xAt = (i: number) => pad.left + barInset + (i / Math.max(1, series.length - 1)) * (iw - barInset * 2)
  const yAt = (v: number) => pad.top + ((maxVal - v) / (maxVal - minVal)) * ih
  const y2At = (v: number) =>
    secondaryLine ? pad.top + ((secondaryLine.maxVal - v) / (secondaryLine.maxVal - secondaryLine.minVal)) * ih : pad.top
  const ySubAt = (v: number) =>
    subPanel ? subTop + ((subPanel.maxVal - v) / (subPanel.maxVal - subPanel.minVal)) * subPanel.height : subTop

  const clamped = Math.max(0, Math.min(1, drawProgress))
  const visFloat =
    visibleCount !== undefined
      ? Math.max(1, Math.min(series.length, visibleCount))
      : Math.max(2, clamped * (series.length - 1) + 1)
  const fullCount = Math.floor(visFloat)
  const visFrac = fullCount < series.length ? visFloat - fullCount : 0
  const visEase = 1 - (1 - visFrac) * (1 - visFrac)
  const visible = series.slice(0, fullCount)
  const subFloat =
    subPanelVisibleCount !== undefined
      ? Math.max(1, Math.min(series.length, subPanelVisibleCount))
      : visFloat
  const subFullCount = Math.floor(subFloat)
  const subFrac = subFullCount < series.length ? subFloat - subFullCount : 0
  const subEase = 1 - (1 - subFrac) * (1 - subFrac)
  const subVisible = series.slice(0, subFullCount)

  const hasLeadTip = visFrac > 0.001 && fullCount < series.length
  const leadTipX = hasLeadTip
    ? xAt(fullCount - 1) + (xAt(fullCount) - xAt(fullCount - 1)) * visFrac
    : xAt(visible.length - 1)
  const leadTipClose = hasLeadTip
    ? series[fullCount - 1].close + (series[fullCount].close - series[fullCount - 1].close) * visFrac
    : visible[visible.length - 1].close
  const linePath =
    visible.map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(d.close).toFixed(1)}`).join(' ') +
    (hasLeadTip ? ` L${leadTipX.toFixed(1)},${yAt(leadTipClose).toFixed(1)}` : '')
  const areaPath =
    visible.length >= 2 || hasLeadTip
      ? `${linePath} L${leadTipX.toFixed(1)},${(pad.top + ih).toFixed(1)} L${xAt(0).toFixed(1)},${(pad.top + ih).toFixed(1)} Z`
      : ''

  const secLinePath = secondaryLine
    ? visible.map((_, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${y2At(secondaryLine.values[i]).toFixed(1)}`).join(' ') +
      (hasLeadTip
        ? ` L${leadTipX.toFixed(1)},${y2At(secondaryLine.values[fullCount - 1] + (secondaryLine.values[fullCount] - secondaryLine.values[fullCount - 1]) * visFrac).toFixed(1)}`
        : '')
    : ''
  const secAreaPath =
    secondaryLine && secondaryLine.fill && (visible.length >= 2 || hasLeadTip)
      ? `${secLinePath} L${leadTipX.toFixed(1)},${(pad.top + ih).toFixed(1)} L${xAt(0).toFixed(1)},${(pad.top + ih).toFixed(1)} Z`
      : ''

  const gridColor = dark ? fields.obsidian.gridLine : fields.bone.gridLine
  const inkColor = dark ? fields.obsidian.ink : fields.bone.ink
  const mainStroke = lineColor ?? inkColor
  const subInk = dark ? fields.obsidian.secondaryInk : fields.bone.secondaryInk
  const buyCol = dark ? accents.buyOnDark : accents.buy
  const sellCol = dark ? accents.sellOnDark : accents.sell
  const maxVol = Math.max(...series.map(d => d.volume || 1))

  const candleIdx = highlightCandleDate ? findBarIndex(series, highlightCandleDate) : -1
  const volHiIdx = highlightVolumeDate ? findBarIndex(series, highlightVolumeDate) : -1
  const clipId = `plot-clip-${width}-${height}-${minVal}-${plotType}-${dark ? 1 : 0}`
  const candleW = Math.max(7, Math.min(34, ((iw - barInset * 2) / Math.max(1, series.length - 1)) * 0.64))
  const hiDateSet = new Set(subPanel?.highlightDates ?? [])

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={pad.left - 2} y={pad.top - 4} width={iw + 4} height={ih + 8} />
        </clipPath>
      </defs>
      {legend && legend.length > 0 ? (
        <g>
          {legend.map((item, idx) => {
            const lx = pad.left + idx * 290
            return (
              <g key={item.text} transform={`translate(${lx}, 26)`}>
                <rect x={0} y={-20} width={22} height={22} fill={item.color} />
                <text x={32} y={0} fill={item.color} fontFamily={fonts.sans} fontWeight={900} fontSize={28}>
                  {item.text}
                </text>
              </g>
            )
          })}
        </g>
      ) : null}
      {yTicks.map(v => {
        const y = yAt(v)
        return (
          <g key={v}>
            <line x1={pad.left} y1={y} x2={pad.left + iw} y2={y} stroke={gridColor} strokeWidth={1.5} />
            <text
              x={pad.left - 14}
              y={y + 9}
              textAnchor="end"
              fill={subInk}
              fontFamily={fonts.sans}
              fontWeight={700}
              fontSize={28}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {v}
            </text>
          </g>
        )
      })}
      {secondaryLine
        ? secondaryLine.yTicks.map(v => {
            const y = y2At(v)
            return (
              <text
                key={`r-${v}`}
                x={pad.left + iw + 14}
                y={y + 9}
                textAnchor="start"
                fill={secondaryLine.color}
                fontFamily={fonts.sans}
                fontWeight={900}
                fontSize={28}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {v}
                {secondaryLine.tickSuffix ?? ''}
              </text>
            )
          })
        : null}

      {bands.map((b, idx) => {
        if (b.progress <= 0.01) return null
        const i0 = findBarIndex(series, b.fromDate)
        const i1 = findBarIndex(series, b.toDate)
        const bx = xAt(i0) - (plotType === 'candles' ? candleW * 0.65 : 0)
        const bxEnd = xAt(i1) + (plotType === 'candles' ? candleW * 0.65 : 0)
        const bw = Math.max(8, (bxEnd - bx) * Math.min(1, b.progress))
        const anchor = b.labelAnchor ?? 'middle'
        const lblX =
          anchor === 'end'
            ? Math.min(bx + bw, pad.left + iw)
            : anchor === 'start'
              ? Math.max(bx, pad.left)
              : Math.min(bx + bw / 2, pad.left + iw - 120)
        return (
          <g key={idx} opacity={Math.min(1, b.progress * 1.4)}>
            <rect x={bx} y={pad.top} width={bw} height={ih} fill={b.color} />
            {b.borderColor ? (
              <line x1={bx} y1={pad.top} x2={bx + bw} y2={pad.top} stroke={b.borderColor} strokeWidth={4} />
            ) : null}
            {b.label && b.progress > 0.45 ? (
              <g transform={`translate(${lblX}, ${pad.top - 16})`}>
                <text textAnchor={anchor} fill={buyCol} fontFamily={fonts.sans} fontWeight={900} fontSize={28}>
                  {b.label}
                </text>
              </g>
            ) : null}
          </g>
        )
      })}

      <g clipPath={`url(#${clipId})`}>
        {overlayLine && overlayLine.showUnderWaterShade
          ? (() => {
              const startIdx = overlayLine.startIndex ?? 0
              const segs: React.ReactNode[] = []
              for (let i = Math.max(1, startIdx + 1); i < visible.length; i++) {
                const prevClose = series[i - 1].close
                const rawClose = series[i].close
                const curClose =
                  i === candleIdx && highlightCandleProgress < 1
                    ? series[i].open + (rawClose - series[i].open) * Math.max(0, highlightCandleProgress)
                    : rawClose
                const a0 = overlayLine.values[i - 1]
                const a1 = overlayLine.values[i]
                const x0 = xAt(i - 1)
                const x1 = xAt(i)
                const above = curClose > a1
                const fill = above
                  ? dark
                    ? 'rgba(239, 68, 68, 0.28)'
                    : 'rgba(217, 45, 32, 0.22)'
                  : dark
                    ? 'rgba(56, 189, 248, 0.18)'
                    : 'rgba(2, 132, 199, 0.14)'
                const pts = `${x0.toFixed(1)},${yAt(a0).toFixed(1)} ${x1.toFixed(1)},${yAt(a1).toFixed(1)} ${x1.toFixed(1)},${yAt(curClose).toFixed(1)} ${x0.toFixed(1)},${yAt(prevClose).toFixed(1)}`
                segs.push(<polygon key={`uw-${i}`} points={pts} fill={fill} />)
              }
              if (hasLeadTip && fullCount >= startIdx + 1) {
                const prevClose = series[fullCount - 1].close
                const nextBar = series[fullCount]
                const nextClose =
                  fullCount === candleIdx && highlightCandleProgress < 1
                    ? nextBar.open + (nextBar.close - nextBar.open) * Math.max(0, highlightCandleProgress)
                    : nextBar.close
                const tipClose = prevClose + (nextClose - prevClose) * visFrac
                const a0 = overlayLine.values[fullCount - 1]
                const a1 = a0 + (overlayLine.values[fullCount] - a0) * visFrac
                const x0 = xAt(fullCount - 1)
                const above = tipClose > a1
                const fill = above
                  ? dark
                    ? 'rgba(239, 68, 68, 0.28)'
                    : 'rgba(217, 45, 32, 0.22)'
                  : dark
                    ? 'rgba(56, 189, 248, 0.18)'
                    : 'rgba(2, 132, 199, 0.14)'
                const pts = `${x0.toFixed(1)},${yAt(a0).toFixed(1)} ${leadTipX.toFixed(1)},${yAt(a1).toFixed(1)} ${leadTipX.toFixed(1)},${yAt(tipClose).toFixed(1)} ${x0.toFixed(1)},${yAt(prevClose).toFixed(1)}`
                segs.push(<polygon key="uw-lead" points={pts} fill={fill} />)
              }
              return <g>{segs}</g>
            })()
          : null}
        {plotType === 'line' ? (
          <>
            {areaPath && !secondaryLine ? (
              <path d={areaPath} fill={dark ? 'rgba(248,250,252,0.06)' : 'rgba(17,19,24,0.055)'} />
            ) : null}
            {secAreaPath && secondaryLine?.fill ? <path d={secAreaPath} fill={secondaryLine.fill} /> : null}
            <path d={linePath} fill="none" stroke={mainStroke} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
            {secLinePath && secondaryLine ? (
              <path d={secLinePath} fill="none" stroke={secondaryLine.color} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
          </>
        ) : (
          <>
            {visible.map((d, i) => {
              if (i === candleIdx) return null
              const cx = xAt(i)
              const yOpen = yAt(d.open)
              const yClose = yAt(d.close)
              const yHigh = yAt(d.high)
              const yLow = yAt(d.low)
              const col = d.close >= d.open ? buyCol : sellCol
              return (
                <g key={d.date}>
                  <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={col} strokeWidth={series.length >= 40 ? 2.5 : 3.5} />
                  <rect
                    x={cx - candleW / 2}
                    y={Math.min(yOpen, yClose)}
                    width={candleW}
                    height={Math.max(4, Math.abs(yClose - yOpen))}
                    fill={col}
                  />
                </g>
              )
            })}
            {hasLeadTip && fullCount !== candleIdx
              ? (() => {
                  const d = series[fullCount]
                  const cx = xAt(fullCount)
                  const yOpen = yAt(d.open)
                  const yClose = yAt(d.open + (d.close - d.open) * visEase)
                  const yHigh = yAt(d.open + (d.high - d.open) * visEase)
                  const yLow = yAt(d.open + (d.low - d.open) * visEase)
                  const col = d.close >= d.open ? buyCol : sellCol
                  return (
                    <g key={`lead-${d.date}`} opacity={Math.min(1, visFrac * 2.2)}>
                      <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={col} strokeWidth={series.length >= 40 ? 2.5 : 3.5} />
                      <rect
                        x={cx - candleW / 2}
                        y={Math.min(yOpen, yClose)}
                        width={candleW}
                        height={Math.max(3, Math.abs(yClose - yOpen))}
                        fill={col}
                      />
                    </g>
                  )
                })()
              : null}
          </>
        )}
        {overlayLine
          ? (() => {
              const startIdx = overlayLine.startIndex ?? 0
              if (visible.length <= startIdx + 1) return null
              const tipCost = hasLeadTip
                ? overlayLine.values[fullCount - 1] + (overlayLine.values[fullCount] - overlayLine.values[fullCount - 1]) * visFrac
                : overlayLine.values[visible.length - 1]
              const dPath =
                visible
                  .slice(startIdx)
                  .map((_, k) => {
                    const idx = startIdx + k
                    return `${k === 0 ? 'M' : 'L'}${xAt(idx).toFixed(1)},${yAt(overlayLine.values[idx]).toFixed(1)}`
                  })
                  .join(' ') +
                (hasLeadTip ? ` L${leadTipX.toFixed(1)},${yAt(tipCost).toFixed(1)}` : '')
              return (
                <path
                  d={dPath}
                  fill="none"
                  stroke={overlayLine.color}
                  strokeWidth={3.8}
                  strokeDasharray={overlayLine.dashed ? '10 6' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )
            })()
          : null}
      </g>
      {overlayLine && overlayLine.showRightTag && visible.length > (overlayLine.startIndex ?? 0) + 1
        ? (() => {
            const lastIdx = visible.length - 1
            const lastCost = hasLeadTip
              ? overlayLine.values[lastIdx] + (overlayLine.values[fullCount] - overlayLine.values[lastIdx]) * visFrac
              : overlayLine.values[lastIdx]
            const cy = yAt(lastCost)
            const lx = leadTipX
            return (
              <g>
                <line
                  x1={lx}
                  y1={cy}
                  x2={pad.left + iw + 4}
                  y2={cy}
                  stroke={overlayLine.color}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  opacity={0.75}
                />
                <circle cx={lx} cy={cy} r={5.5} fill={overlayLine.color} stroke={dark ? fields.obsidian.ground : fields.bone.ground} strokeWidth={2} />
                <text
                  x={pad.left + iw + 10}
                  y={cy + 9}
                  textAnchor="start"
                  fill={overlayLine.color}
                  fontFamily={fonts.sans}
                  fontWeight={900}
                  fontSize={28}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {Math.round(lastCost)}
                </text>
              </g>
            )
          })()
        : null}

      {showVolume &&
        visible.map((d, i) => {
          const x = xAt(i)
          const h = Math.max(3, ((d.volume || 0) / maxVol) * volH)
          const isHi = i === volHiIdx
          const barW = Math.max(2.5, (iw / series.length) * 0.72)
          return (
            <rect
              key={d.date}
              x={x - barW / 2}
              y={volTop + volH - h}
              width={barW}
              height={h}
              fill={isHi ? buyCol : dark ? 'rgba(148,163,184,0.38)' : 'rgba(71,85,105,0.30)'}
            />
          )
        })}

      {candleIdx >= 0 && highlightCandleProgress > 0.01 && candleIdx < visible.length
        ? (() => {
            const d = series[candleIdx]
            const cx = xAt(candleIdx)
            const yOpen = yAt(d.open)
            const yClose = yAt(d.close)
            const yHigh = yAt(d.high)
            const yLow = yAt(d.low)
            const p = Math.min(1, highlightCandleProgress)
            const curTop = yOpen + (yClose - yOpen) * p
            const hiW = plotType === 'candles' ? Math.max(13, candleW + 4) : 18
            return (
              <g>
                {plotType === 'candles' ? (
                  <rect
                    x={cx - hiW * 0.78}
                    y={pad.top}
                    width={hiW * 1.56}
                    height={ih}
                    fill={dark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(217, 45, 32, 0.10)'}
                  />
                ) : null}
                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={buyCol} strokeWidth={4} />
                <rect
                  x={cx - hiW / 2}
                  y={Math.min(yOpen, curTop)}
                  width={hiW}
                  height={Math.max(6, Math.abs(yOpen - curTop))}
                  fill={buyCol}
                  stroke={plotType === 'candles' ? (dark ? accents.highlight : fields.bone.ink) : undefined}
                  strokeWidth={plotType === 'candles' ? (dark ? 2.5 : 2) : undefined}
                />
                <circle cx={cx} cy={yClose} r={14 + p * 10} fill="none" stroke={buyCol} strokeWidth={3} opacity={1 - p * 0.55} />
              </g>
            )
          })()
        : null}

      <line x1={pad.left} y1={pad.top + ih} x2={pad.left + iw} y2={pad.top + ih} stroke={inkColor} strokeWidth={2.5} />
      {subPanel ? (() => {
        const subBottom = subTop + subPanel.height
        const yZero = ySubAt(0)
        const subVals = subPanel.values
        const hasSubLead = subFrac > 0.001 && subFullCount < series.length
        const subTipX = hasSubLead
          ? xAt(subFullCount - 1) + (xAt(subFullCount) - xAt(subFullCount - 1)) * subFrac
          : xAt(subVisible.length - 1)
        const subTipVal = hasSubLead
          ? subVals[subFullCount - 1] + (subVals[subFullCount] - subVals[subFullCount - 1]) * subFrac
          : subVals[subVisible.length - 1]
        const subPath =
          subVisible.map((_, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${ySubAt(subVals[i]).toFixed(1)}`).join(' ') +
          (hasSubLead ? ` L${subTipX.toFixed(1)},${ySubAt(subTipVal).toFixed(1)}` : '')
        const subArea =
          subVisible.length >= 2 || hasSubLead
            ? `${subPath} L${subTipX.toFixed(1)},${subBottom.toFixed(1)} L${xAt(0).toFixed(1)},${subBottom.toFixed(1)} Z`
            : ''
        const flowBarW =
          plotType === 'candles'
            ? Math.max(6, candleW * 0.92)
            : Math.max(4, ((iw - barInset * 2) / Math.max(1, series.length)) * 0.72)
        return (
          <g>
            <text x={pad.left} y={subTop - 10} fill={subInk} fontFamily={fonts.sans} fontWeight={900} fontSize={28}>
              {subPanel.label}
            </text>
            <rect
              x={pad.left}
              y={subTop}
              width={iw}
              height={subPanel.height}
              fill={dark ? 'rgba(255,255,255,0.03)' : 'rgba(17,19,24,0.03)'}
            />
            {subPanel.ticks?.map(tk => {
              const ty = ySubAt(tk.value)
              return (
                <g key={tk.label}>
                  <line x1={pad.left} y1={ty} x2={pad.left + iw} y2={ty} stroke={gridColor} strokeWidth={1.2} />
                  <text
                    x={pad.left - 14}
                    y={ty + 9}
                    textAnchor="end"
                    fill={subInk}
                    fontFamily={fonts.sans}
                    fontWeight={700}
                    fontSize={28}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {tk.label}
                  </text>
                </g>
              )
            })}
            {subPanel.kind === 'holding-area' ? (
              <>
                {subArea ? <path d={subArea} fill={dark ? 'rgba(239,68,68,0.24)' : 'rgba(217,45,32,0.20)'} /> : null}
                {subPath ? <path d={subPath} fill="none" stroke={buyCol} strokeWidth={4} strokeLinejoin="round" /> : null}
              </>
            ) : (
              <>
                <line x1={pad.left} y1={yZero} x2={pad.left + iw} y2={yZero} stroke={subInk} strokeWidth={1.8} />
                {subVisible.map((d, i) => {
                  const v = subVals[i]
                  const cx = xAt(i)
                  const yv = ySubAt(v)
                  const isHi = hiDateSet.has(d.date)
                  const topY = Math.min(yv, yZero)
                  const barH = Math.max(2, Math.abs(yv - yZero))
                  const fill =
                    v >= 0
                      ? isHi
                        ? buyCol
                        : dark
                          ? 'rgba(248,113,113,0.74)'
                          : 'rgba(217,45,32,0.72)'
                      : sellCol
                  return (
                    <rect
                      key={`sf-${d.date}`}
                      x={cx - flowBarW / 2}
                      y={topY}
                      width={flowBarW}
                      height={barH}
                      fill={fill}
                      stroke={isHi ? accents.highlight : undefined}
                      strokeWidth={isHi ? 2.5 : undefined}
                    />
                  )
                })}
                {hasSubLead
                  ? (() => {
                      const d = series[subFullCount]
                      const v = subVals[subFullCount]
                      const cx = xAt(subFullCount)
                      const yv = yZero + (ySubAt(v) - yZero) * subEase
                      const isHi = hiDateSet.has(d.date)
                      const topY = Math.min(yv, yZero)
                      const barH = Math.max(2, Math.abs(yv - yZero))
                      const fill =
                        v >= 0
                          ? isHi
                            ? buyCol
                            : dark
                              ? 'rgba(248,113,113,0.74)'
                              : 'rgba(217,45,32,0.72)'
                          : sellCol
                      return (
                        <rect
                          key={`sf-lead-${d.date}`}
                          x={cx - flowBarW / 2}
                          y={topY}
                          width={flowBarW}
                          height={barH}
                          fill={fill}
                          opacity={Math.min(1, subFrac * 2.2)}
                          stroke={isHi ? accents.highlight : undefined}
                          strokeWidth={isHi ? 2.5 : undefined}
                        />
                      )
                    })()
                  : null}
              </>
            )}
            <line x1={pad.left} y1={subBottom} x2={pad.left + iw} y2={subBottom} stroke={inkColor} strokeWidth={2} />
            {subPanel.callouts?.map(co => {
              const idx = findBarIndex(series, co.date)
              if (idx >= subVisible.length) return null
              const cx = xAt(idx) + (co.offsetX ?? 0)
              const valY = ySubAt(subVals[idx])
              const ly = Math.max(subTop + 26, valY - 8 + (co.offsetY ?? 0))
              return (
                <text
                  key={`co-${co.date}`}
                  x={cx}
                  y={ly}
                  textAnchor={co.anchor ?? 'middle'}
                  fill={co.color ?? buyCol}
                  fontFamily={fonts.sans}
                  fontWeight={900}
                  fontSize={28}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {co.text}
                </text>
              )
            })}
          </g>
        )
      })() : null}
      {xTickDates.map(dt => {
        const idx = findBarIndex(series, dt)
        const x = xAt(idx)
        return (
          <text
            key={dt}
            x={x}
            y={height - 10}
            textAnchor="middle"
            fill={subInk}
            fontFamily={fonts.sans}
            fontWeight={700}
            fontSize={28}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {xTickFormat === 'mm-dd' ? dt.slice(5, 10) : dt.slice(2, 7).replace('-', '.')}
          </text>
        )
      })}

      {markers.map(m => {
        if (m.progress <= 0.01) return null
        const idx = findBarIndex(series, m.date)
        const cx = xAt(idx)
        const cy = yAt(m.value)
        const col = m.kind === 'sell' ? sellCol : buyCol
        const p = Math.min(1, m.progress)
        const lx = cx + m.offsetX
        const ly = cy + m.offsetY
        const anchor = m.anchor ?? 'middle'
        return (
          <g key={m.id} opacity={p}>
            <line x1={cx} y1={cy} x2={lx} y2={ly + (m.offsetY < 0 ? (m.sub ? 42 : 10) : -24)} stroke={col} strokeWidth={2.5} strokeDasharray="4 4" />
            <circle cx={cx} cy={cy} r={8 + (1 - p) * 6} fill={col} stroke={dark ? fields.obsidian.ground : fields.bone.ground} strokeWidth={3.5} />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              fill={col}
              fontFamily={fonts.sans}
              fontWeight={900}
              fontSize={30}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {m.tag}
            </text>
            {m.sub ? (
              <text
                x={lx}
                y={ly + 32}
                textAnchor={anchor}
                fill={inkColor}
                fontFamily={fonts.sans}
                fontWeight={700}
                fontSize={28}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {m.sub}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
