import type { FC } from 'react'
import { Easing, interpolate, spring, useCurrentFrame } from 'remotion'
import { CSI300_2024Q1 } from '../../data/desk20sData'
import { clamp } from '../../lib/anim'
import { HandDrawnRedCircle, RubberStamp } from './HandAnnotation'

type PaperCandleChartProps = {
  growStartFrame: number
  feb5PulseFrame: number
  breakoutFrame: number
  stampFrame: number
}

const W = 702
const H = 384
const PAD_L = 52
const PAD_R = 20
const PAD_T = 22
const PAD_B = 28
const VOL_H = 74

export const PaperCandleChart: FC<PaperCandleChartProps> = ({
  growStartFrame,
  feb5PulseFrame,
  breakoutFrame,
  stampFrame,
}) => {
  const frame = useCurrentFrame()
  const bars = CSI300_2024Q1
  const plotW = W - PAD_L - PAD_R
  const priceH = H - PAD_T - PAD_B - VOL_H - 18
  const minP = Math.min(...bars.map(b => b.low)) - 25
  const maxP = Math.max(...bars.map(b => b.high)) + 25
  const maxV = Math.max(...bars.map(b => b.volume)) * 1.12
  const step = plotW / bars.length
  const yOf = (p: number) => PAD_T + ((maxP - p) / (maxP - minP)) * priceH
  const volTop = PAD_T + priceH + 18

  const preBarsCount = bars.length - 1 // 25 bars: 2024-01-02 .. 2024-02-05
  const revealFloat = interpolate(frame, [growStartFrame, growStartFrame + 52], [0, preBarsCount], {
    ...clamp,
    easing: Easing.out(Easing.quad),
  })

  const feb5Idx = preBarsCount - 1
  const feb6Idx = bars.length - 1
  const feb5Bar = bars[feb5Idx]
  const feb6Bar = bars[feb6Idx]
  const feb5Cx = PAD_L + feb5Idx * step + step / 2
  const feb6Cx = PAD_L + feb6Idx * step + step / 2

  const breakoutP =
    frame >= breakoutFrame
      ? spring({ frame: frame - breakoutFrame, fps: 30, config: { damping: 13, stiffness: 170, mass: 0.85 } })
      : 0

  const feb5TagP =
    frame >= feb5PulseFrame && frame < breakoutFrame + 4
      ? interpolate(frame, [feb5PulseFrame, feb5PulseFrame + 8], [0, 1], clamp) *
        interpolate(frame, [breakoutFrame - 4, breakoutFrame + 4], [1, 0], clamp)
      : 0

  const feb6TagP =
    frame >= breakoutFrame + 6
      ? spring({ frame: frame - (breakoutFrame + 6), fps: 30, config: { damping: 14, stiffness: 190 } })
      : 0

  const visibleLinePoints = bars
    .map((b, i) => {
      if (i < preBarsCount && i + 1 > Math.ceil(revealFloat)) return null
      if (i === feb6Idx && breakoutP <= 0.02) return null
      const cx = PAD_L + i * step + step / 2
      const closeVal = i === feb6Idx ? feb6Bar.open + (feb6Bar.close - feb6Bar.open) * breakoutP : b.close
      return `${cx.toFixed(1)},${yOf(closeVal).toFixed(1)}`
    })
    .filter(Boolean)
    .join(' ')

  return (
    <div style={{ position: 'relative', padding: '30px 34px 22px' }}>
      {/* Binder punch holes along left engineering margin */}
      {[120, 265, 410].map(hy => (
        <div
          key={hy}
          style={{
            position: 'absolute',
            left: 11,
            top: hy,
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: 'rgba(34, 24, 15, 0.34)',
            boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.45)',
          }}
        />
      ))}

      <RubberStamp text="核心转折点" slamFrame={stampFrame} right={34} top={22} />

      <div style={{ borderBottom: '2px solid #262019', paddingBottom: 10, marginBottom: 10 }}>
        <div
          style={{
            fontFamily: "'JetBrainsMono NF', Consolas, monospace",
            fontSize: 12,
            letterSpacing: '0.12em',
            color: '#6B5D4D',
          }}
        >
          EVIDENCE SHEET 02 · 000300.SH · REAL DAILY OHLCV
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginTop: 2,
            paddingRight: 145,
          }}
        >
          <span
            style={{
              fontFamily: "'Noto Sans SC', 'Microsoft YaHei', sans-serif",
              fontSize: 24,
              fontWeight: 900,
              color: '#1F1912',
            }}
          >
            2024 年 1–2 月沪深300与成交量底稿
          </span>
        </div>
      </div>

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {[3150, 3250, 3350, 3450].map(gp => {
          const y = yOf(gp)
          return (
            <g key={gp}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="rgba(40,34,26,0.13)"
                strokeDasharray="4 6"
                strokeWidth={1}
              />
              <text
                x={PAD_L - 10}
                y={y + 4}
                textAnchor="end"
                fill="rgba(55,46,36,0.65)"
                fontFamily="'JetBrainsMono NF', Consolas, monospace"
                fontSize={13}
              >
                {gp}
              </text>
            </g>
          )
        })}

        {visibleLinePoints && (
          <polyline points={visibleLinePoints} fill="none" stroke="rgba(34,29,24,0.26)" strokeWidth={1.5} />
        )}

        {bars.map((b, i) => {
          const isFeb5 = i === feb5Idx
          const isFeb6 = i === feb6Idx
          let barScale = 0
          if (isFeb6) {
            barScale = breakoutP
          } else {
            barScale = clampNum(revealFloat - i, 0, 1)
          }
          if (barScale <= 0.01) return null

          const cx = PAD_L + i * step + step / 2
          const isUp = b.close >= b.open
          const curClose = b.open + (b.close - b.open) * barScale
          const curHigh = b.open + (b.high - b.open) * barScale
          const curLow = b.open + (b.low - b.open) * barScale

          const yOpen = yOf(b.open)
          const yClose = yOf(curClose)
          const yHigh = yOf(curHigh)
          const yLow = yOf(curLow)
          const bodyTop = Math.min(yOpen, yClose)
          const bodyH = Math.max(2.5, Math.abs(yClose - yOpen))
          const cw = Math.max(7.5, step * 0.56)

          const fill = isFeb6 ? '#C92A2A' : isFeb5 ? '#D9480F' : isUp ? '#2B2620' : '#8E8474'
          const wick = isFeb6 ? '#A61E1E' : isFeb5 ? '#B53808' : isUp ? '#2B2620' : '#6E6557'

          const vh = (b.volume / maxV) * VOL_H * barScale
          const vy = volTop + VOL_H - vh
          const vFill = isFeb6 ? '#C92A2A' : isFeb5 ? '#D9480F' : 'rgba(62,53,42,0.24)'

          const showDate = ['2024-01-02', '2024-01-12', '2024-01-24', '2024-02-02', '2024-02-06'].includes(b.date)

          return (
            <g key={b.date}>
              <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={wick} strokeWidth={isFeb5 || isFeb6 ? 2.4 : 1.4} />
              <rect x={cx - cw / 2} y={bodyTop} width={cw} height={bodyH} rx={1.5} fill={fill} />
              <rect x={cx - cw / 2} y={vy} width={cw} height={vh} rx={1} fill={vFill} />
              {showDate && (
                <text
                  x={cx}
                  y={H - 7}
                  textAnchor="middle"
                  fill={isFeb6 ? '#B42318' : 'rgba(55,46,36,0.72)'}
                  fontFamily="'JetBrainsMono NF', Consolas, monospace"
                  fontWeight={isFeb6 ? 700 : 400}
                  fontSize={13}
                >
                  {b.date.slice(5)}
                </text>
              )}
            </g>
          )
        })}

        <line x1={PAD_L} y1={volTop - 6} x2={W - PAD_R} y2={volTop - 6} stroke="rgba(40,34,26,0.14)" strokeWidth={1} />
        <text
          x={PAD_L}
          y={volTop + 11}
          fill="rgba(55,46,36,0.55)"
          fontFamily="'JetBrainsMono NF', Consolas, monospace"
          fontSize={11}
        >
          VOL · 成交量（亿手）
        </text>

        {/* Beat 1 callout on Feb 5 */}
        {feb5TagP > 0.02 && (
          <g opacity={feb5TagP}>
            <rect
              x={feb5Cx - 172}
              y={yOf(feb5Bar.high) - 86}
              width={186}
              height={32}
              rx={5}
              fill="#D9480F"
            />
            <text
              x={feb5Cx - 79}
              y={yOf(feb5Bar.high) - 65}
              textAnchor="middle"
              fill="#FFF8EE"
              fontFamily="'JetBrainsMono NF', 'Noto Sans SC', sans-serif"
              fontSize={14}
              fontWeight={800}
            >
              02-05 收红 +0.65%
            </text>
            <line
              x1={feb5Cx - 20}
              y1={yOf(feb5Bar.high) - 54}
              x2={feb5Cx}
              y2={yOf(feb5Bar.high) - 4}
              stroke="#D9480F"
              strokeWidth={2.5}
            />
          </g>
        )}

        {/* Beat 3 hand-drawn red circle & +3.48% callout */}
        <HandDrawnRedCircle
          cx={(feb5Cx + feb6Cx) / 2 + 2}
          cy={(yOf(feb5Bar.low) + yOf(feb6Bar.close)) / 2}
          rx={34}
          ry={72}
          startFrame={breakoutFrame + 3}
          duration={15}
        />

        {feb6TagP > 0.02 && (
          <g opacity={Math.min(1, feb6TagP)} transform={`translate(0, ${((1 - feb6TagP) * -10).toFixed(1)})`}>
            <text
              x={feb6Cx - 202}
              y={48}
              fill="#B42318"
              fontFamily="'Noto Sans SC', 'JetBrainsMono NF', sans-serif"
              fontSize={19}
              fontWeight={900}
            >
              02-06 单日反攻 +3.48%
            </text>
            <path
              d={`M ${feb6Cx - 42} 58 Q ${feb6Cx - 6} 66 ${feb6Cx - 3} ${yOf(feb6Bar.close) - 12}`}
              fill="none"
              stroke="#B42318"
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </div>
  )
}

function clampNum(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

