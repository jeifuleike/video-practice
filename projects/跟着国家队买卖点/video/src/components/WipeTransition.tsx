import React from 'react'
import { AbsoluteFill, Easing, interpolate } from 'remotion'
import { accents } from '../../../tokens'

export const TRANSITION_FRAMES = 14

export function transitionProgress(frame: number, centerFrame: number, duration = TRANSITION_FRAMES): number {
  const half = duration / 2
  return interpolate(frame, [centerFrame - half, centerFrame + half], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
}

interface ClipRevealProps {
  progress: number
  direction: 'left' | 'up'
  edgeColor?: string
  children: React.ReactNode
}

export const ClipReveal: React.FC<ClipRevealProps> = ({
  progress,
  direction,
  edgeColor = accents.brand,
  children,
}) => {
  if (progress <= 0) return null
  const active = progress < 1
  const pct = (1 - progress) * 100
  const clipPath = active
    ? direction === 'left'
      ? `inset(0 0 0 ${pct.toFixed(3)}%)`
      : `inset(${pct.toFixed(3)}% 0 0 0)`
    : undefined

  const shift = active
    ? direction === 'left'
      ? `translateX(${((1 - progress) * 72).toFixed(1)}px) scale(${(1 + (1 - progress) * 0.025).toFixed(4)})`
      : `translateY(${((1 - progress) * 56).toFixed(1)}px) scale(${(1 + (1 - progress) * 0.025).toFixed(4)})`
    : undefined

  return (
    <AbsoluteFill style={{ clipPath, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: shift, transformOrigin: '50% 50%' }}>{children}</AbsoluteFill>
      {active ? (
        direction === 'left' ? (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${pct.toFixed(3)}%`,
              width: 10,
              backgroundColor: edgeColor,
              pointerEvents: 'none',
            }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${pct.toFixed(3)}%`,
              height: 10,
              backgroundColor: edgeColor,
              pointerEvents: 'none',
            }}
          />
        )
      ) : null}
    </AbsoluteFill>
  )
}
