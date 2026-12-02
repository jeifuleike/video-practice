import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { accents, fields, fonts, motion } from '../../../tokens'
import { BriefingChart, type ChartMarker } from '../components/BriefingChart'
import { earlySeries } from '../data/marketData'

export interface EarlyBuysCues {
  startFrame: number
  endFrame: number
  fPanicBand: number
  fBuy1Pop: number
  fBuy2Pop: number
  fSummaryLock: number
}

export const S02EarlyBuys: React.FC<{ cues: EarlyBuysCues }> = ({ cues }) => {
  const globalFrame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const local = Math.max(0, globalFrame - cues.startFrame)

  // Smooth continuous curve motion from start of S02 through post-buy2 rebound (zero static frames)
  const drawProgress = interpolate(
    globalFrame,
    [cues.startFrame, cues.fBuy1Pop, cues.fBuy2Pop, cues.endFrame],
    [0.14, 0.36, 0.72, 1.0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  )

  const panicBand = interpolate(globalFrame, [cues.fPanicBand - 4, cues.fPanicBand + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const buy1Pop = spring({ frame: globalFrame - cues.fBuy1Pop, fps, config: motion.popSpring })
  const buy2Pop = spring({ frame: globalFrame - cues.fBuy2Pop, fps, config: motion.popSpring })
  const summaryPop = spring({ frame: globalFrame - cues.fSummaryLock, fps, config: motion.popSpring })
  const headerSlide = spring({ frame: local, fps, config: motion.popSpring })

  // Calibrated buy-1 (3481.76 open) and buy-2 (3311.69 close) with staggered placements (defects #2 & #3 fixed)
  const markers: ChartMarker[] = [
    {
      id: 'buy-1',
      date: '2023-10-24',
      value: 3481.76,
      kind: 'buy',
      tag: '买1 · 3481.76',
      sub: '2023-10-24 开盘',
      offsetX: 8,
      offsetY: 92,
      anchor: 'start',
      progress: buy1Pop,
    },
    {
      id: 'buy-2',
      date: '2024-02-06',
      value: 3311.69,
      kind: 'buy',
      tag: '买2 · 3311.69',
      sub: '2024-02-06 收盘',
      offsetX: 24,
      offsetY: 54,
      anchor: 'start',
      progress: buy2Pop,
    },
  ]

  return (
    <AbsoluteFill
      style={{
        width: 1920,
        height: 1080,
        backgroundColor: fields.bone.ground,
        padding: '40px 80px 150px 80px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        fontFamily: fonts.sans,
        color: fields.bone.ink,
      }}
    >
      {/* Header & Headline */}
      <div style={{ transform: `translateY(${(1 - headerSlide) * 14}px)`, opacity: headerSlide }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `2px solid ${fields.bone.ink}`, paddingBottom: 12 }}>
          <span style={{ fontSize: 28, fontWeight: 900, color: accents.brand }}>ACT II · 明牌买点证据链（前两买）</span>
          <span style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, fontFamily: fonts.mono }}>CSI 300 · 2023.09 — 2024.04</span>
        </div>
        <div style={{ marginTop: 14, fontSize: 60, fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
          明牌买点：专在市场<span style={{ color: accents.brand }}>最慌的时候</span>出手
        </div>
      </div>

      {/* 2-column magazine grid: unobstructed chart left (1120px) + stacked announcement cards right (600px) */}
      <div style={{ display: 'flex', gap: 40, width: 1760, height: 556, marginTop: 6, alignItems: 'center' }}>
        <div style={{ width: 1120, height: 556 }}>
          <BriefingChart
            series={earlySeries}
            width={1120}
            height={556}
            minVal={2960}
            maxVal={3920}
            yTicks={[3200, 3400, 3600, 3800]}
            xTickDates={['2023-09-15', '2023-10-24', '2023-12-15', '2024-02-06', '2024-03-29']}
            drawProgress={drawProgress}
            bands={[
              {
                fromDate: '2023-10-18',
                toDate: '2024-02-07',
                label: '全网恐慌下行区',
                color: fields.bone.supportBand,
                borderColor: accents.brand,
                progress: panicBand,
              },
            ]}
            markers={markers}
          />
        </div>

        <div style={{ width: 600, display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: `2px solid ${fields.bone.ink}`,
              borderTop: `6px solid ${accents.brand}`,
              padding: '22px 26px',
              opacity: buy1Pop,
              transform: `translateX(${(1 - buy1Pop) * 24}px)`,
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
              买1 · 2023-10-23 盘后公告
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.ink, marginTop: 8, lineHeight: 1.35 }}>
              中央汇金公开买入 ETF，并将继续增持
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
              次日开盘跟进：3481.76 点
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: `2px solid ${fields.bone.ink}`,
              borderTop: `6px solid ${accents.brand}`,
              padding: '22px 26px',
              opacity: buy2Pop,
              transform: `translateX(${(1 - buy2Pop) * 24}px)`,
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
              买2 · 2024-02-06 09:57 公告
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.ink, marginTop: 8, lineHeight: 1.35 }}>
              微盘踩踏见底，宣布扩大 ETF 增持范围
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
              当日收盘跟进：3311.69 点
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Summary Strip (strictly above y=920 safe zone) */}
      <div
        style={{
          backgroundColor: fields.bone.ink,
          color: fields.bone.ground,
          padding: '14px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: summaryPop,
          transform: `translateY(${(1 - summaryPop) * 18}px)`,
        }}
      >
        <span style={{ fontSize: 32, fontWeight: 900 }}>
          两次公开扫货「大盘篮子」宽基 ETF · 买点全部明牌
        </span>
        <span
          style={{
            backgroundColor: accents.brand,
            color: '#FFFFFF',
            padding: '4px 18px',
            fontSize: 28,
            fontWeight: 900,
          }}
        >
          跟进价已校准
        </span>
      </div>
    </AbsoluteFill>
  )
}
