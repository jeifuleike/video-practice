import type { FC, ReactNode } from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { clamp } from '../../lib/anim'

export type CameraKeyframe = {
  frame: number
  scale: number
  x: number
  y: number
  rotate?: number
}

type DeskCameraProps = {
  keyframes: CameraKeyframe[]
  shakeFrames?: number[]
  children: ReactNode
}

const DUST_MOTES = Array.from({ length: 14 }, (_, i) => ({
  x: 110 + ((i * 137) % 860),
  y: 70 + ((i * 97) % 520),
  r: 1.8 + (i % 3) * 1.1,
  speedX: 0.25 + (i % 4) * 0.12,
  speedY: 0.14 + (i % 3) * 0.09,
  phase: i * 1.3,
}))

function sampleKeyframes(keyframes: CameraKeyframe[], frame: number) {
  if (frame <= keyframes[0].frame) {
    return { scale: keyframes[0].scale, x: keyframes[0].x, y: keyframes[0].y, rotate: keyframes[0].rotate ?? 0 }
  }
  const last = keyframes[keyframes.length - 1]
  if (frame >= last.frame) {
    return { scale: last.scale, x: last.x, y: last.y, rotate: last.rotate ?? 0 }
  }
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i]
    const b = keyframes[i + 1]
    if (frame >= a.frame && frame <= b.frame) {
      const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
        ...clamp,
        easing: Easing.inOut(Easing.cubic),
      })
      return {
        scale: a.scale + (b.scale - a.scale) * t,
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        rotate: (a.rotate ?? 0) + ((b.rotate ?? 0) - (a.rotate ?? 0)) * t,
      }
    }
  }
  return { scale: last.scale, x: last.x, y: last.y, rotate: last.rotate ?? 0 }
}

export const DeskCamera: FC<DeskCameraProps> = ({ keyframes, shakeFrames = [], children }) => {
  const frame = useCurrentFrame()
  const pose = sampleKeyframes(keyframes, frame)

  // Damped tactile micro-shake on stamp / hardcover slam impacts
  let shakeX = 0
  let shakeY = 0
  let shakeRot = 0
  for (const sf of shakeFrames) {
    const dt = frame - sf
    if (dt >= 0 && dt < 10) {
      const decay = Math.exp(-dt * 0.42)
      shakeX += Math.sin(dt * 2.9) * 5.2 * decay
      shakeY += Math.cos(dt * 3.7) * 4.2 * decay
      shakeRot += Math.sin(dt * 2.3) * 0.28 * decay
    }
  }

  // Keep camera inside overscanned desk plate so black borders never enter frame
  const safeScale = Math.max(1.045, pose.scale)
  const maxPanX = ((safeScale - 1.015) * 1920) / 2
  const maxPanY = ((safeScale - 1.015) * 1080) / 2
  const clampedX = Math.max(-maxPanX, Math.min(maxPanX, pose.x)) + shakeX
  const clampedY = Math.max(-maxPanY, Math.min(maxPanY, pose.y)) + shakeY
  const totalRot = pose.rotate + shakeRot

  const lampBreath = 0.21 + 0.03 * Math.sin(frame * 0.055)

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09', overflow: 'hidden', perspective: 1800 }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '50% 50%',
          transform: `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0) scale(${safeScale.toFixed(4)}) rotate(${totalRot.toFixed(3)}deg)`,
          willChange: 'transform',
        }}
      >
        <Img
          src={staticFile('img/desk-bg.png')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        {children}

        {/* Living banker-lamp beam & floating dust motes */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(circle at 14% 21%, rgba(255,208,125,${lampBreath.toFixed(3)}) 0%, rgba(255,180,92,0.05) 38%, rgba(12,7,4,0.34) 100%)`,
            mixBlendMode: 'soft-light',
            zIndex: 60,
          }}
        />
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 61 }}
        >
          {DUST_MOTES.map((m, idx) => {
            const x = m.x + frame * m.speedX + Math.sin(frame * 0.03 + m.phase) * 14
            const y = m.y + frame * m.speedY + Math.cos(frame * 0.025 + m.phase) * 9
            const alpha = (0.14 + 0.1 * Math.sin(frame * 0.06 + m.phase)) * Math.max(0, 1 - x / 1080)
            return <circle key={idx} cx={x.toFixed(1)} cy={y.toFixed(1)} r={m.r} fill={`rgba(255, 224, 152, ${alpha.toFixed(3)})`} />
          })}
        </svg>
      </div>

      {/* Subtle screen-space cinema vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 50% 50%, transparent 62%, rgba(8,5,3,0.44) 100%)',
          zIndex: 70,
        }}
      />
    </AbsoluteFill>
  )
}
