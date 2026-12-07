import React from 'react'
import { fonts, phoneTheme } from '../../../tokens'

export interface PhoneShellProps {
  left: number
  top?: number
  width?: number
  height?: number
  timeStr?: string
  darkScreen?: boolean
  opacity?: number
  scale?: number
  translateX?: number
  translateY?: number
  children: React.ReactNode
}

export const PhoneShell: React.FC<PhoneShellProps> = ({
  left,
  top = phoneTheme.singlePhone.top,
  width = phoneTheme.singlePhone.width,
  height = phoneTheme.singlePhone.height,
  timeStr = '15:00',
  darkScreen = false,
  opacity = 1,
  scale = 1,
  translateX = 0,
  translateY = 0,
  children,
}) => {
  const { radius, inset } = phoneTheme.singlePhone
  const { width: islandW, height: islandH, top: islandTop } = phoneTheme.islandSize
  const statusColor = darkScreen ? '#E2E8F0' : phoneTheme.inkOnScreen

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        borderRadius: radius,
        backgroundColor: phoneTheme.bezel,
        boxShadow: `0 36px 86px rgba(0,0,0,0.65), 0 0 0 2px ${phoneTheme.bezelBorder}, inset 0 0 0 9px ${phoneTheme.bezel}`,
        opacity,
        transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
        transformOrigin: 'center center',
        fontFamily: fonts.sans,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: inset,
          right: inset,
          bottom: inset,
          left: inset,
          borderRadius: radius - 12,
          overflow: 'hidden',
          backgroundColor: darkScreen ? '#12151C' : phoneTheme.screenBg,
          color: darkScreen ? '#F8FAFC' : phoneTheme.inkOnScreen,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Compact Dynamic Island */}
        <div
          style={{
            position: 'absolute',
            top: islandTop,
            left: '50%',
            transform: 'translateX(-50%)',
            width: islandW,
            height: islandH,
            borderRadius: 16,
            backgroundColor: phoneTheme.island,
            zIndex: 8,
          }}
        />
        {/* Clean Status Bar (generous padding, zero collision with Dynamic Island) */}
        <div
          style={{
            height: 58,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            padding: '0 32px 6px',
            fontSize: 21,
            fontWeight: 800,
            color: statusColor,
          }}
        >
          <span>{timeStr}</span>
          <span>5G ▮▮▮</span>
        </div>

        {/* Screen Body */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
