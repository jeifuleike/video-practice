import { Audio } from '@remotion/media'
import type { FC, ReactNode } from 'react'
import { Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame } from 'remotion'
import type { OhlcBar } from '../../data/desk20sData'
import { clamp } from '../../lib/anim'
import type { SubtitleCue } from '../../lib/captions'
import type { ChapterSchedule } from '../../lib/fullTimeline'
import { HandDrawnRedCircle, RubberStamp } from './HandAnnotation'

export const MONO = "'JetBrainsMono NF', Consolas, monospace"
export const SANS = "'Noto Sans SC', 'Microsoft YaHei', sans-serif"
export const SERIF = "'SimSun', 'Noto Sans SC', serif"

export const TORN_CLIP =
  'polygon(0% 2%, 7% 0%, 15% 2%, 24% 0%, 35% 2%, 47% 0%, 58% 2%, 69% 0%, 81% 2%, 91% 0%, 100% 2%, 100% 97%, 93% 100%, 84% 97%, 73% 100%, 62% 98%, 50% 100%, 39% 97%, 27% 100%, 16% 98%, 6% 100%, 0% 97%)'

export const GRID_PAPER_BG =
  'linear-gradient(rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(155deg, #F8F3E6 0%, #ECE1CB 100%)'

const emphasize = (text: string, em: string[] = []): ReactNode[] => {
  if (!em.length) return [text]
  const pat = new RegExp(`(${em.map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return text.split(pat).map((part, i) =>
    em.includes(part) ? (
      <span key={i} style={{ color: '#FFD166', fontWeight: 800 }}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export const DeskSubtitles: FC<{ cues: SubtitleCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame()
  const cue = cues.find(c => frame >= c.from && frame < c.from + c.duration)
  if (!cue) return null
  const enterOp = interpolate(frame, [cue.from, cue.from + 4], [0, 1], clamp)
  const exitOp = interpolate(frame, [cue.from + cue.duration - 4, cue.from + cue.duration], [1, 0], clamp)

  return (
    <div
      style={{
        position: 'absolute',
        left: 110,
        right: 110,
        bottom: 20,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 95,
        opacity: Math.min(enterOp, exitOp),
      }}
    >
      <div
        style={{
          maxWidth: 1500,
          padding: '8px 26px 10px',
          borderRadius: 8,
          backgroundColor: 'rgba(18, 13, 10, 0.89)',
          border: '1px solid rgba(245, 195, 88, 0.30)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.58)',
          color: '#FBF5E9',
          fontFamily: SANS,
          fontSize: 31,
          fontWeight: 600,
          lineHeight: 1.32,
          letterSpacing: '0.025em',
          textAlign: 'center',
        }}
      >
        {emphasize(cue.text, cue.em)}
      </div>
    </div>
  )
}

// 3D-hinged Manila dossier folder cover flipping open at the start of each chapter
export const FolderChapterCover: FC<{
  caseCode: string
  period: string
  title: string
  subtitle: string
}> = ({ caseCode, period, title, subtitle }) => {
  const frame = useCurrentFrame()
  if (frame > 28) return null
  const openP = interpolate(frame, [10, 26], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) })
  const rotY = interpolate(openP, [0, 1], [0, -108])
  const op = interpolate(frame, [21, 27], [1, 0], clamp)

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 88,
        perspective: 2200,
        pointerEvents: 'none',
        opacity: op,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 76,
          right: 110,
          bottom: 76,
          transformOrigin: 'left center',
          transform: `rotateY(${rotY.toFixed(2)}deg)`,
          background: 'linear-gradient(155deg, #D9BE8F 0%, #C7A672 55%, #B5905A 100%)',
          borderRadius: '4px 14px 14px 4px',
          border: '2px solid rgba(92, 66, 32, 0.45)',
          boxShadow: '26px 32px 72px rgba(0,0,0,0.72), inset 0 2px 0 rgba(255,244,218,0.45)',
          padding: '84px 96px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {/* Manila folder top tab */}
        <div
          style={{
            position: 'absolute',
            left: 84,
            top: -42,
            width: 360,
            height: 44,
            background: 'linear-gradient(180deg, #DFC698 0%, #D5B988 100%)',
            borderRadius: '12px 12px 0 0',
            border: '2px solid rgba(92, 66, 32, 0.42)',
            borderBottom: 'none',
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 24,
            fontFamily: MONO,
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: '0.12em',
            color: '#4B3418',
          }}
        >
          {caseCode} · {period}
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${staticFile('img/paper-grain.png')})`,
            opacity: 0.45,
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
          }}
        />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div
            style={{
              display: 'inline-block',
              border: '3px solid #912018',
              color: '#912018',
              fontFamily: MONO,
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: '0.16em',
              padding: '6px 18px',
              marginBottom: 28,
            }}
          >
            {caseCode} // {period}
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 96,
              fontWeight: 900,
              color: '#1E150D',
              letterSpacing: '0.03em',
              lineHeight: 1.08,
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: 22,
              fontFamily: SANS,
              fontSize: 30,
              fontWeight: 600,
              color: '#48341E',
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
    </div>
  )
}

export type FoleyCue = {
  at: number
  sfx:
    | 'folder-flip'
    | 'paper-drop'
    | 'paper-slide'
    | 'paper-sweep'
    | 'tape-stick'
    | 'pin-click'
    | 'ticker-feed'
    | 'marker-stroke'
    | 'stamp-slam'
    | 'whoosh-pan'
    | 'thump-low'
  vol?: number
  dur?: number
}

export const DeskChapterAudio: FC<{
  schedule: ChapterSchedule
  foleys: FoleyCue[]
  duckAt?: number[]
  bedFile?: string
}> = ({ schedule, foleys, duckAt = [], bedFile = 'audio/sfx-desk/desk-bed-long.wav' }) => {
  const { lines, duration } = schedule
  const bedVol = (f: number) => {
    const fadeIn = interpolate(f, [0, 14], [0, 1], clamp)
    const fadeOut = interpolate(f, [duration - 16, duration - 1], [1, 0], clamp)
    let duck = 1
    for (const df of duckAt) {
      if (f >= df - 6 && f <= df + 18) {
        duck = Math.min(duck, interpolate(f, [df - 6, df, df + 18], [1, 0.52, 1], clamp))
      }
    }
    return fadeIn * fadeOut * duck * 0.27
  }

  return (
    <>
      <Audio src={staticFile(bedFile)} volume={bedVol} />
      {lines.map(
        l =>
          l.audio && (
            <Sequence key={l.id} from={l.from} durationInFrames={l.duration}>
              <Audio src={staticFile(l.audio)} volume={1.0} />
            </Sequence>
          ),
      )}
      {foleys.map((item, idx) => (
        <Sequence key={`${item.sfx}-${item.at}-${idx}`} from={Math.max(0, item.at)} durationInFrames={item.dur ?? 24}>
          <Audio src={staticFile(`audio/sfx-desk/${item.sfx}.wav`)} volume={item.vol ?? 0.5} />
        </Sequence>
      ))}
    </>
  )
}

export type ChartMilestone = {
  date: string
  label: string
  atFrame: number
  color?: string
  dy?: number
  dx?: number
  circleAt?: number
}

export const DeskOhlcChart: FC<{
  kicker: string
  title: string
  bars: OhlcBar[]
  gridLevels: number[]
  labelDates: string[]
  revealSegments: Array<{ fromFrame: number; toFrame: number; fromIdx: number; toIdx: number }>
  highlightDates?: Record<string, string>
  milestones?: ChartMilestone[]
  stampText?: string
  stampFrame?: number
  width?: number
  height?: number
}> = ({
  kicker,
  title,
  bars,
  gridLevels,
  labelDates,
  revealSegments,
  highlightDates = {},
  milestones = [],
  stampText,
  stampFrame,
  width = 702,
  height = 384,
}) => {
  const frame = useCurrentFrame()
  const PAD_L = 52
  const PAD_R = 20
  const PAD_T = 22
  const PAD_B = 28
  const VOL_H = 74
  const plotW = width - PAD_L - PAD_R
  const priceH = height - PAD_T - PAD_B - VOL_H - 18
  const minP = Math.min(...bars.map(b => b.low), ...gridLevels) - 20
  const maxP = Math.max(...bars.map(b => b.high), ...gridLevels) + 20
  const maxV = Math.max(...bars.map(b => b.volume)) * 1.12
  const step = plotW / bars.length
  const yOf = (p: number) => PAD_T + ((maxP - p) / (maxP - minP)) * priceH
  const volTop = PAD_T + priceH + 18

  let revealFloat = 0
  for (const seg of revealSegments) {
    if (frame >= seg.fromFrame) {
      const val = interpolate(frame, [seg.fromFrame, seg.toFrame], [seg.fromIdx, seg.toIdx], {
        ...clamp,
        easing: Easing.out(Easing.quad),
      })
      revealFloat = Math.max(revealFloat, val)
    }
  }

  const linePts = bars
    .map((b, i) => {
      if (i + 1 > Math.ceil(revealFloat)) return null
      return `${(PAD_L + i * step + step / 2).toFixed(1)},${yOf(b.close).toFixed(1)}`
    })
    .filter(Boolean)
    .join(' ')

  return (
    <div style={{ position: 'relative', padding: '28px 34px 20px' }}>
      {[115, 260, 405].map(hy => (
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

      {stampText && stampFrame !== undefined && <RubberStamp text={stampText} slamFrame={stampFrame} right={34} top={20} />}

      <div style={{ borderBottom: '2px solid #262019', paddingBottom: 9, marginBottom: 10 }}>
        <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.12em', color: '#6B5D4D' }}>{kicker}</div>
        <div style={{ fontFamily: SANS, fontSize: 24, fontWeight: 900, color: '#1F1912', marginTop: 2, paddingRight: 150 }}>
          {title}
        </div>
      </div>

      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {gridLevels.map(gp => {
          const y = yOf(gp)
          return (
            <g key={gp}>
              <line x1={PAD_L} y1={y} x2={width - PAD_R} y2={y} stroke="rgba(40,34,26,0.13)" strokeDasharray="4 6" strokeWidth={1} />
              <text x={PAD_L - 10} y={y + 4} textAnchor="end" fill="rgba(55,46,36,0.65)" fontFamily={MONO} fontSize={13}>
                {gp}
              </text>
            </g>
          )
        })}

        {linePts && <polyline points={linePts} fill="none" stroke="rgba(34,29,24,0.30)" strokeWidth={1.6} />}

        {bars.map((b, i) => {
          const s = Math.max(0, Math.min(1, revealFloat - i))
          if (s <= 0.02) return null
          const cx = PAD_L + i * step + step / 2
          const isUp = b.close >= b.open
          const hiColor = highlightDates[b.date]
          const yOpen = yOf(b.open)
          const yClose = yOf(b.open + (b.close - b.open) * s)
          const yHigh = yOf(b.open + (b.high - b.open) * s)
          const yLow = yOf(b.open + (b.low - b.open) * s)
          const bodyTop = Math.min(yOpen, yClose)
          const bodyH = Math.max(2, Math.abs(yClose - yOpen))
          const cw = Math.max(3.5, Math.min(11, step * 0.6))
          const fill = hiColor ?? (isUp ? '#2B2620' : '#8E8474')
          const vh = (b.volume / maxV) * VOL_H * s
          const vy = volTop + VOL_H - vh
          const vFill = hiColor ?? 'rgba(62,53,42,0.24)'
          const showLbl = labelDates.includes(b.date)

          return (
            <g key={b.date}>
              <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={fill} strokeWidth={hiColor ? 2.2 : 1.2} />
              <rect x={cx - cw / 2} y={bodyTop} width={cw} height={bodyH} rx={1} fill={fill} />
              <rect x={cx - cw / 2} y={vy} width={cw} height={vh} rx={1} fill={vFill} />
              {showLbl && (
                <text
                  x={cx}
                  y={height - 7}
                  textAnchor="middle"
                  fill={hiColor ?? 'rgba(55,46,36,0.72)'}
                  fontFamily={MONO}
                  fontWeight={hiColor ? 700 : 400}
                  fontSize={12}
                >
                  {b.date.slice(5)}
                </text>
              )}
            </g>
          )
        })}

        <line x1={PAD_L} y1={volTop - 6} x2={width - PAD_R} y2={volTop - 6} stroke="rgba(40,34,26,0.14)" strokeWidth={1} />
        <text x={PAD_L} y={volTop + 11} fill="rgba(55,46,36,0.55)" fontFamily={MONO} fontSize={11}>
          VOL · 成交量（亿手）
        </text>

        {milestones.map((m, idx) => {
          const barIdx = bars.findIndex(b => b.date === m.date)
          if (barIdx < 0 || frame < m.atFrame) return null
          const bar = bars[barIdx]
          const cx = PAD_L + barIdx * step + step / 2
          const cy = yOf(bar.close)
          const p = spring({ frame: frame - m.atFrame, fps: 30, config: { damping: 14, stiffness: 190 } })
          const col = m.color ?? '#B42318'
          const lx = Math.max(PAD_L + 6, Math.min(width - 210, cx + (m.dx ?? -70)))
          const ly = Math.max(16, Math.min(volTop - 44, cy + (m.dy ?? -54)))
          return (
            <g key={idx}>
              {m.circleAt !== undefined && (
                <HandDrawnRedCircle cx={cx} cy={cy} rx={22} ry={34} startFrame={m.circleAt} duration={14} />
              )}
              <g opacity={Math.min(1, p)}>
                <line x1={cx} y1={cy} x2={lx + 84} y2={ly + 24} stroke={col} strokeWidth={2} strokeDasharray="4 4" />
                <circle cx={cx} cy={cy} r={4.5} fill={col} />
                <rect x={lx} y={ly} width={174} height={28} rx={4} fill={col} />
                <text x={lx + 87} y={ly + 19} textAnchor="middle" fill="#FFF8EE" fontFamily={SANS} fontSize={13} fontWeight={800}>
                  {m.label}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
