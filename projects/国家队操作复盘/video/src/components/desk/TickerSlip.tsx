import type { FC } from 'react'
import { interpolate, staticFile, useCurrentFrame } from 'remotion'
import { clamp, typed } from '../../lib/anim'

type TickerSlipProps = {
  enterFrame: number
  left: number
  top: number
  width: number
  rotate?: number
  zIndex?: number
  timestamp: string
  headline: string
}

export const TickerSlip: FC<TickerSlipProps> = ({
  enterFrame,
  left,
  top,
  width,
  rotate = -0.8,
  zIndex = 24,
  timestamp,
  headline,
}) => {
  const frame = useCurrentFrame()
  if (frame < enterFrame) return null

  // Stepped mechanical printer feed (8 tactile ratchet clicks over 24 frames)
  const rawP = interpolate(frame, [enterFrame, enterFrame + 24], [0, 1], clamp)
  const steppedP = Math.min(1, Math.floor(rawP * 8 + 0.999) / 8)
  const slipHeight = 104
  const offsetY = (1 - steppedP) * -slipHeight

  const line1 = typed(timestamp, frame, enterFrame + 2, 42)
  const line2 = typed(headline, frame, enterFrame + 10, 26)
  const blink = Math.floor((frame - enterFrame) / 6) % 2 === 0

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        zIndex,
        transform: `rotate(${rotate}deg)`,
        pointerEvents: 'none',
      }}
    >
      {/* Brass thermal printer slot bar */}
      <div
        style={{
          position: 'relative',
          height: 16,
          borderRadius: 4,
          background: 'linear-gradient(180deg, #4A3923 0%, #241A11 55%, #120C07 100%)',
          border: '1px solid rgba(226, 184, 108, 0.42)',
          boxShadow: '0 6px 14px rgba(0,0,0,0.65)',
          zIndex: 4,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 3,
            height: 3,
            backgroundColor: '#090604',
            borderRadius: 2,
          }}
        />
      </div>

      {/* Masked feed opening */}
      <div style={{ overflow: 'hidden', padding: '0 10px 26px', marginTop: -3 }}>
        <div
          style={{
            position: 'relative',
            transform: `translateY(${offsetY.toFixed(1)}px)`,
            background: 'linear-gradient(180deg, #EFE9DC 0%, #F7F3E8 30%, #ECE4D2 100%)',
            padding: '16px 22px 22px',
            boxShadow: '10px 14px 28px rgba(0,0,0,0.58)',
            clipPath:
              'polygon(0% 0%, 100% 0%, 100% 91%, 96% 100%, 92% 91%, 88% 100%, 84% 91%, 80% 100%, 76% 91%, 72% 100%, 68% 91%, 64% 100%, 60% 91%, 56% 100%, 52% 91%, 48% 100%, 44% 91%, 40% 100%, 36% 91%, 32% 100%, 28% 91%, 24% 100%, 20% 91%, 16% 100%, 12% 91%, 8% 100%, 4% 91%, 0% 100%)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${staticFile('img/paper-grain.png')})`,
              opacity: 0.35,
              mixBlendMode: 'multiply',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontFamily: "'JetBrainsMono NF', Consolas, monospace",
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#B42318',
              marginBottom: 6,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: '#D92D20',
                  opacity: blink ? 1 : 0.35,
                  boxShadow: '0 0 8px rgba(217,45,32,0.7)',
                }}
              />
              {line1}
            </span>
            <span style={{ color: '#6E6151', fontSize: 13 }}>LIVE WIRE</span>
          </div>
          <div
            style={{
              position: 'relative',
              fontFamily: "'Noto Sans SC', 'Microsoft YaHei', sans-serif",
              fontSize: 23,
              fontWeight: 800,
              color: '#19140F',
              letterSpacing: '0.02em',
            }}
          >
            {line2}
            {frame < enterFrame + 36 && (
              <span style={{ color: '#B42318', opacity: blink ? 1 : 0, marginLeft: 3 }}>▍</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
