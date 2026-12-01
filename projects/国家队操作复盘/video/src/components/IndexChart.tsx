import type { FC, ReactNode } from 'react'
import { Easing, interpolate } from 'remotion'
import type { DailyBar } from '../data/sampleData'
import { fonts, palette, tabularStyle, typeScale } from '../theme'

const Y_MIN = 3120
const Y_MAX = 3420
const Y_TICKS = [3150, 3200, 3250, 3300, 3350, 3400]
const TOTAL_SLOTS = 33 // 0..24 plotted (2024-01-02..2024-02-05), slot 25 = 2024-02-06, 26..33 unrevealed right margin

export const CHART_GEOM = {
  width: 1680,
  height: 550,
  padLeft: 118,
  padRight: 44,
  padTop: 34,
  padBottom: 74,
} as const

export const plotX = (slot: number) => {
  const innerW = CHART_GEOM.width - CHART_GEOM.padLeft - CHART_GEOM.padRight
  return CHART_GEOM.padLeft + (slot / TOTAL_SLOTS) * innerW
}

export const plotY = (value: number) => {
  const innerH = CHART_GEOM.height - CHART_GEOM.padTop - CHART_GEOM.padBottom
  return CHART_GEOM.padTop + innerH - ((value - Y_MIN) / (Y_MAX - Y_MIN)) * innerH
}

export const EVENT_SLOT = 25
export const EVENT_ANCHOR_X = plotX(EVENT_SLOT)

type IndexChartProps = {
  bars: DailyBar[]
  /** 0..1 progress of the pre-announcement curve drawing across 2024-01-02..2024-02-05 */
  drawProgress: number
  /** Whether the 2024-02-06 reference line & tick use amber highlight */
  highlightAnchor?: boolean
  /** Optional right-side overlay rendered inside the unrevealed area (choices or stamped verdict) */
  rightOverlay?: ReactNode
}

export const IndexChart: FC<IndexChartProps> = ({ bars, drawProgress, highlightAnchor = false, rightOverlay }) => {
  const c = palette.ink
  const innerBottom = CHART_GEOM.height - CHART_GEOM.padBottom
  const p = Math.max(0, Math.min(1, drawProgress))
  const eased = Easing.inOut(Easing.cubic)(p)
  const maxIndex = eased * (bars.length - 1)

  const segments: { x: number; y: number }[] = []
  for (let i = 0; i < bars.length; i++) {
    if (i <= Math.floor(maxIndex)) {
      segments.push({ x: plotX(i), y: plotY(bars[i].close) })
    }
  }
  const lo = Math.floor(maxIndex)
  const hi = Math.min(bars.length - 1, lo + 1)
  const frac = maxIndex - lo
  if (hi > lo && frac > 0) {
    const ix = plotX(lo) + (plotX(hi) - plotX(lo)) * frac
    const iy = plotY(bars[lo].close + (bars[hi].close - bars[lo].close) * frac)
    segments.push({ x: ix, y: iy })
  }

  const head = segments[segments.length - 1] ?? { x: plotX(0), y: plotY(bars[0].close) }
  const lineD = segments.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
  const areaD =
    segments.length > 1
      ? `${lineD} L ${head.x.toFixed(1)} ${innerBottom} L ${segments[0].x.toFixed(1)} ${innerBottom} Z`
      : ''

  const xTickIndices = [0, 8, 16, bars.length - 1]
  const lastBar = bars[bars.length - 1]
  const lastLabelOpacity = interpolate(p, [0.92, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

  return (
    <div style={{ position: 'relative', width: CHART_GEOM.width, height: CHART_GEOM.height }}>
      <svg width={CHART_GEOM.width} height={CHART_GEOM.height} style={{ display: 'block', overflow: 'visible' }}>
        {/* Horizontal gridlines + explicit Y ticks */}
        {Y_TICKS.map(tick => {
          const y = plotY(tick)
          return (
            <g key={tick}>
              <line
                x1={CHART_GEOM.padLeft}
                x2={CHART_GEOM.width - CHART_GEOM.padRight}
                y1={y}
                y2={y}
                stroke={c.hairline}
                strokeWidth={1.2}
              />
              <text
                x={CHART_GEOM.padLeft - 18}
                y={y + 9}
                textAnchor="end"
                fill={c.muted}
                fontFamily={fonts.mono}
                fontSize={typeScale.note}
                style={tabularStyle}
              >
                {tick.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {/* Baseline axis */}
        <line
          x1={CHART_GEOM.padLeft}
          x2={CHART_GEOM.width - CHART_GEOM.padRight}
          y1={innerBottom}
          y2={innerBottom}
          stroke="rgba(244, 241, 234, 0.28)"
          strokeWidth={1.5}
        />

        {/* Subtle flat tint under real pre-announcement curve (<=12%, per video-design) */}
        {areaD ? <path d={areaD} fill="rgba(216, 222, 233, 0.08)" /> : null}

        {/* Real CSI 300 curve up to 2024-02-05 */}
        {lineD ? (
          <path d={lineD} fill="none" stroke={c.line} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        ) : null}

        {/* Head dot on 2024-02-05 */}
        <circle cx={head.x} cy={head.y} r={7} fill={c.line} stroke={c.bg} strokeWidth={3} />

        {/* Last known value label (2024-02-05 close: 3,200.42) lifted into open ink above the curve */}
        <g opacity={lastLabelOpacity}>
          <line
            x1={plotX(bars.length - 1)}
            x2={plotX(bars.length - 1)}
            y1={plotY(lastBar.close) - 10}
            y2={plotY(lastBar.close) - 72}
            stroke="rgba(244, 241, 234, 0.42)"
            strokeWidth={1.5}
          />
          <text
            x={plotX(bars.length - 1) - 6}
            y={plotY(lastBar.close) - 82}
            textAnchor="end"
            fill={c.ink}
            fontFamily={fonts.mono}
            fontSize={typeScale.note}
            fontWeight={700}
            style={tabularStyle}
          >
            {lastBar.close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </text>
        </g>

        {/* X ticks for real plotted trading days */}
        {xTickIndices.map(idx => {
          const x = plotX(idx)
          const label = bars[idx].date.slice(5)
          const isLast = idx === bars.length - 1
          return (
            <g key={bars[idx].date}>
              <line x1={x} x2={x} y1={innerBottom} y2={innerBottom + 10} stroke="rgba(244, 241, 234, 0.35)" strokeWidth={1.5} />
              <text
                x={isLast ? x - 16 : x}
                y={innerBottom + 42}
                textAnchor={isLast ? 'end' : 'middle'}
                fill={c.muted}
                fontFamily={fonts.mono}
                fontSize={typeScale.note}
                style={tabularStyle}
              >
                {label}
              </text>
            </g>
          )
        })}

        {/* Vertical anchor line at 2024-02-06 (the question/labeling date; right side remains strictly unrevealed) */}
        <line
          x1={EVENT_ANCHOR_X}
          x2={EVENT_ANCHOR_X}
          y1={CHART_GEOM.padTop}
          y2={innerBottom}
          stroke={highlightAnchor ? c.accent : 'rgba(244, 241, 234, 0.52)'}
          strokeWidth={highlightAnchor ? 3 : 2}
          strokeDasharray={highlightAnchor ? undefined : '8 8'}
        />
        <circle
          cx={EVENT_ANCHOR_X}
          cy={innerBottom}
          r={highlightAnchor ? 9 : 8}
          fill={highlightAnchor ? c.accent : c.bg}
          stroke={highlightAnchor ? c.accent : c.ink}
          strokeWidth={3}
        />
        <text
          x={EVENT_ANCHOR_X + 12}
          y={innerBottom + 42}
          textAnchor="start"
          fill={highlightAnchor ? c.accent : c.ink}
          fontFamily={fonts.mono}
          fontSize={typeScale.note}
          fontWeight={700}
          style={tabularStyle}
        >
          2024-02-06
        </text>
      </svg>

      {rightOverlay}
    </div>
  )
}
