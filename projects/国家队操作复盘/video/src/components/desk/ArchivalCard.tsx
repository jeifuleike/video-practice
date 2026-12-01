import type { CSSProperties, FC, ReactNode } from 'react'
import { Easing, interpolate, spring, staticFile, useCurrentFrame } from 'remotion'
import { clamp } from '../../lib/anim'

export type TapeSpec = {
  left?: number
  right?: number
  top?: number
  bottom?: number
  width?: number
  rotate: number
  delay?: number
}

export type PinSpec = {
  left: number
  top: number
  delay?: number
}

export type ArchivalCardProps = {
  enterFrame: number
  enterType: 'drop' | 'slideRight' | 'slideLeft' | 'slideBottom' | 'pop'
  exitFrame?: number
  exitType?: 'sweepRight' | 'sweepLeft' | 'sweepDown'
  left: number
  top: number
  width: number
  height?: number
  rotate?: number
  zIndex?: number
  dim?: number
  tapes?: TapeSpec[]
  pin?: PinSpec
  showGrain?: boolean
  surfaceStyle?: CSSProperties
  children: ReactNode
}

export const ArchivalCard: FC<ArchivalCardProps> = ({
  enterFrame,
  enterType,
  exitFrame,
  exitType = 'sweepRight',
  left,
  top,
  width,
  height,
  rotate = 0,
  zIndex = 10,
  dim = 0,
  tapes = [],
  pin,
  showGrain = true,
  surfaceStyle,
  children,
}) => {
  const frame = useCurrentFrame()
  if (frame < enterFrame) return null

  const enterP = spring({
    frame: frame - enterFrame,
    fps: 30,
    config:
      enterType === 'drop'
        ? { damping: 14, stiffness: 155, mass: 0.92 }
        : enterType === 'pop'
          ? { damping: 13, stiffness: 185, mass: 0.8 }
          : { damping: 16, stiffness: 135, mass: 0.9 },
  })

  let tx = 0
  let ty = 0
  let sc = 1
  let rot = rotate
  let rx = 0
  let opacity = interpolate(frame, [enterFrame, enterFrame + 5], [0, 1], clamp)
  let shadowX = 18
  let shadowY = 24
  let shadowBlur = 42
  let shadowAlpha = 0.6

  if (enterType === 'drop') {
    sc = interpolate(enterP, [0, 1], [1.22, 1])
    ty = interpolate(enterP, [0, 1], [-68, 0])
    rx = interpolate(enterP, [0, 1], [13, 0])
    rot = rotate + interpolate(enterP, [0, 1], [rotate >= 0 ? 4.5 : -4.5, 0])
    shadowX = interpolate(enterP, [0, 1], [48, 18])
    shadowY = interpolate(enterP, [0, 1], [72, 24])
    shadowBlur = interpolate(enterP, [0, 1], [86, 42])
    shadowAlpha = interpolate(enterP, [0, 1], [0.35, 0.62])
  } else if (enterType === 'slideRight') {
    tx = interpolate(enterP, [0, 1], [540, 0])
    ty = interpolate(enterP, [0, 1], [-22, 0])
    rot = rotate + interpolate(enterP, [0, 1], [7, 0])
  } else if (enterType === 'slideLeft') {
    tx = interpolate(enterP, [0, 1], [-520, 0])
    rot = rotate + interpolate(enterP, [0, 1], [-6, 0])
  } else if (enterType === 'slideBottom') {
    ty = interpolate(enterP, [0, 1], [260, 0])
    rot = rotate + interpolate(enterP, [0, 1], [-5, 0])
  } else if (enterType === 'pop') {
    sc = interpolate(enterP, [0, 1], [0.76, 1])
    ty = interpolate(enterP, [0, 1], [42, 0])
    rot = rotate + interpolate(enterP, [0, 1], [-4, 0])
  }

  // Exit desk-sweep physics
  if (exitFrame !== undefined && frame >= exitFrame) {
    const exitP = interpolate(frame, [exitFrame, exitFrame + 14], [0, 1], {
      ...clamp,
      easing: Easing.in(Easing.cubic),
    })
    if (exitP >= 1) return null
    if (exitType === 'sweepRight') {
      tx += exitP * 920
      ty += exitP * 65
      rot += exitP * 11
    } else if (exitType === 'sweepLeft') {
      tx -= exitP * 920
      ty += exitP * 40
      rot -= exitP * 10
    } else {
      ty += exitP * 520
      rot += exitP * 7
    }
    opacity *= 1 - exitP * 0.9
  }

  const filterParts: string[] = []
  if (dim > 0.01) {
    filterParts.push(`brightness(${(1 - dim * 0.16).toFixed(3)})`)
    filterParts.push(`saturate(${(1 - dim * 0.14).toFixed(3)})`)
  }

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        zIndex,
        opacity,
        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`,
        transformOrigin: '50% 50%',
        filter: filterParts.length ? filterParts.join(' ') : undefined,
        willChange: 'transform, opacity',
      }}
    >
      {/* Card body with dynamic physical drop shadow */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: height ? '100%' : 'auto',
          boxShadow: `${shadowX.toFixed(1)}px ${shadowY.toFixed(1)}px ${shadowBlur.toFixed(1)}px rgba(0,0,0,${shadowAlpha.toFixed(2)}), 0 3px 9px rgba(0,0,0,0.34)`,
          ...surfaceStyle,
        }}
      >
        {/* Warm lamp-side bevel highlight */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            boxShadow: 'inset 1.5px 1.5px 0 rgba(255, 245, 222, 0.45), inset -1px -1px 0 rgba(40, 28, 16, 0.18)',
            zIndex: 18,
          }}
        />
        {showGrain && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage: `url(${staticFile('img/paper-grain.png')})`,
              backgroundRepeat: 'repeat',
              opacity: 0.42,
              mixBlendMode: 'multiply',
              zIndex: 19,
            }}
          />
        )}
        <div style={{ position: 'relative', zIndex: 2 }}>{children}</div>
      </div>

      {/* Animated frosted masking tape strips */}
      {tapes.map((tp, idx) => {
        const startF = enterFrame + (tp.delay ?? 9 + idx * 5)
        if (frame < startF) return null
        const swipe = interpolate(frame, [startF, startF + 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
        const clipRight = ((1 - swipe) * 100).toFixed(1)
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: tp.left,
              right: tp.right,
              top: tp.top,
              bottom: tp.bottom,
              width: tp.width ?? 124,
              height: 30,
              transform: `rotate(${tp.rotate}deg)`,
              background:
                'linear-gradient(90deg, rgba(242,230,196,0.52) 0%, rgba(247,238,210,0.68) 50%, rgba(236,222,184,0.50) 100%)',
              borderTop: '1px solid rgba(255,255,255,0.28)',
              borderBottom: '1px solid rgba(120,96,64,0.24)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
              clipPath: `inset(0 ${clipRight}% 0 0)`,
              pointerEvents: 'none',
              zIndex: 30,
            }}
          />
        )
      })}

      {/* Animated 3D brass pushpin dropping and pressing down */}
      {pin && frame >= enterFrame + (pin.delay ?? 10) && (() => {
        const pf = enterFrame + (pin.delay ?? 10)
        const p = spring({ frame: frame - pf, fps: 30, config: { damping: 14, stiffness: 220, mass: 0.65 } })
        const pinScale = interpolate(p, [0, 1], [1.65, 1])
        const pinOpacity = interpolate(frame, [pf, pf + 3], [0, 1], clamp)
        const shOffset = interpolate(p, [0, 1], [16, 4])
        const shBlur = interpolate(p, [0, 1], [18, 8])
        return (
          <div
            style={{
              position: 'absolute',
              left: pin.left,
              top: pin.top,
              width: 24,
              height: 24,
              borderRadius: '50%',
              opacity: pinOpacity,
              transform: `scale(${pinScale.toFixed(3)})`,
              background: 'radial-gradient(circle at 34% 30%, #FFF0B8 0%, #D49E32 52%, #6E4A10 100%)',
              boxShadow: `${shOffset.toFixed(1)}px ${(shOffset * 1.25).toFixed(1)}px ${shBlur.toFixed(1)}px rgba(0,0,0,0.62), inset 0 1px 2px rgba(255,255,255,0.6)`,
              pointerEvents: 'none',
              zIndex: 32,
            }}
          />
        )
      })()}
    </div>
  )
}
