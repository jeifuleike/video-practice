import type { FC, ReactNode } from 'react'
import { Easing, interpolate, spring, useCurrentFrame } from 'remotion'
import { clamp } from '../../lib/anim'

// 8fps boiling-line deterministic micro-jitter for hand-crafted editorial feel
const boil = (frame: number, seed: number, amp = 1.1) => {
  const step = Math.floor(frame / 4)
  const v = Math.sin(step * 12.9898 + seed * 78.233) * 43758.5453
  return ((v - Math.floor(v)) * 2 - 1) * amp
}

export const HighlighterSweep: FC<{
  startFrame: number
  duration?: number
  children: ReactNode
}> = ({ startFrame, duration = 16, children }) => {
  const frame = useCurrentFrame()
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  })
  const pct = (p * 100).toFixed(1)
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline',
        padding: '2px 5px',
        fontWeight: p > 0.15 ? 900 : 700,
        color: '#120E09',
        backgroundImage:
          'linear-gradient(104deg, rgba(255,235,59,0.28) 0%, rgba(255,232,48,0.88) 4%, rgba(255,238,66,0.92) 96%, rgba(255,235,59,0.32) 100%)',
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${pct}% 92%`,
        backgroundPosition: '0% 60%',
        borderRadius: 4,
        WebkitBoxDecorationBreak: 'clone',
        boxDecorationBreak: 'clone',
      }}
    >
      {children}
    </span>
  )
}

export const HandDrawnRedCircle: FC<{
  cx: number
  cy: number
  rx: number
  ry: number
  startFrame: number
  duration?: number
}> = ({ cx, cy, rx, ry, startFrame, duration = 16 }) => {
  const frame = useCurrentFrame()
  if (frame < startFrame) return null
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  })
  const perim = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)
  const dashOffset = perim * (1 - p)
  const jx = boil(frame, 1, 0.9)
  const jy = boil(frame, 2, 0.9)

  return (
    <g transform={`translate(${jx.toFixed(2)}, ${jy.toFixed(2)}) rotate(-7 ${cx} ${cy})`}>
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="#C92A2A"
        strokeWidth={4.2}
        strokeLinecap="round"
        strokeDasharray={perim}
        strokeDashoffset={dashOffset}
      />
      <ellipse
        cx={cx + 1.5}
        cy={cy - 1}
        rx={rx + 2}
        ry={ry - 2}
        fill="none"
        stroke="rgba(201, 42, 42, 0.45)"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeDasharray={perim}
        strokeDashoffset={Math.min(perim, dashOffset + perim * 0.14)}
      />
    </g>
  )
}

export const HandDrawnClueArrow: FC<{
  startFrame: number
  duration?: number
  fromX: number
  fromY: number
  toX: number
  toY: number
}> = ({ startFrame, duration = 18, fromX, fromY, toX, toY }) => {
  const frame = useCurrentFrame()
  if (frame < startFrame) return null
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  })
  const headP = interpolate(frame, [startFrame + duration - 5, startFrame + duration + 3], [0, 1], clamp)
  const midX = (fromX + toX) / 2
  const midY = Math.min(fromY, toY) - 46
  const pathD = `M ${fromX} ${fromY} Q ${midX} ${midY} ${toX} ${toY}`
  const approxLen = 360
  const jx = boil(frame, 7, 1.0)
  const jy = boil(frame, 9, 1.0)

  return (
    <svg
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, zIndex: 42, pointerEvents: 'none' }}
    >
      <defs>
        <filter id="deskPenShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000" floodOpacity="0.48" />
        </filter>
      </defs>
      <g transform={`translate(${jx.toFixed(2)}, ${jy.toFixed(2)})`} filter="url(#deskPenShadow)">
        <circle cx={fromX} cy={fromY} r={7 * Math.min(1, p * 4)} fill="#D92D20" />
        <path
          d={pathD}
          fill="none"
          stroke="#D92D20"
          strokeWidth={4.6}
          strokeLinecap="round"
          strokeDasharray={`${approxLen}`}
          strokeDashoffset={approxLen * (1 - p)}
        />
        <path
          d={`M ${toX + 22} ${toY - 12} L ${toX - 2} ${toY + 2} L ${toX + 20} ${toY + 15}`}
          fill="none"
          stroke="#D92D20"
          strokeWidth={4.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={headP}
        />
      </g>
    </svg>
  )
}

export const RubberStamp: FC<{
  text: string
  slamFrame: number
  right?: number
  top?: number
}> = ({ text, slamFrame, right = 34, top = 24 }) => {
  const frame = useCurrentFrame()
  if (frame < slamFrame) return null
  const p = spring({
    frame: frame - slamFrame,
    fps: 30,
    config: { damping: 12, stiffness: 260, mass: 0.7 },
  })
  const scale = interpolate(p, [0, 1], [2.1, 1])
  const opacity = interpolate(frame, [slamFrame, slamFrame + 3], [0, 0.88], clamp)

  return (
    <div
      style={{
        position: 'absolute',
        right,
        top,
        opacity,
        transform: `rotate(7deg) scale(${scale.toFixed(3)})`,
        border: '3.5px solid rgba(185, 36, 36, 0.86)',
        outline: '1.5px solid rgba(185, 36, 36, 0.45)',
        outlineOffset: 3,
        color: 'rgba(185, 36, 36, 0.92)',
        backgroundColor: 'rgba(185, 36, 36, 0.05)',
        padding: '5px 15px',
        fontFamily: "'Noto Sans SC', 'Microsoft YaHei', sans-serif",
        fontWeight: 900,
        fontSize: 18,
        letterSpacing: '0.16em',
        borderRadius: 3,
        pointerEvents: 'none',
        zIndex: 25,
      }}
    >
      {text}
    </div>
  )
}

