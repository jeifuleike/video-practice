import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { fonts, motion, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { heroRound4Pairs, round4UnderwaterDays } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

interface ActOnePhoneStageProps {
  globalFrame: number
  schedule: FullSchedule
}

const TOP_ETFS = [
  { name: '华泰柏瑞沪深300', code: '510300', maxYi: 1343 },
  { name: '易方达沪深300', code: '510310', maxYi: 799 },
  { name: '华夏科创50', code: '588000', maxYi: 763 },
] as const

export const ActOnePhoneStage: React.FC<ActOnePhoneStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule

  // Smooth S01 -> S02 right-stage swap (centered after fS02Start so Seg-S01->S02 boundary is pixel-identical)
  const s02Swap = interpolate(frame, [cues.fS02Start + 2, cues.fS02Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opS01Right = interpolate(s02Swap, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const opS02Right = interpolate(s02Swap, [0.4, 0.95], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

  // Continuous 30fps float cursor over heroRound4Pairs (34 bars: 0..32 = 10-13..11-26, 33 = 11-27 breakout)
  // Strictly locks at 33.0 (bar index 32 = 11-26) across Seg-S01 -> Seg-S02 boundary (ZERO spoiler!)
  const visFloat =
    frame < cues.fBigCandle - 2
      ? interpolate(
          frame,
          [0, cues.fBuyStart, cues.fStillDrop, cues.fAddPos, cues.fGreen45, cues.fTrappedQ - 4],
          [5, 8, 16, 23, 31, 33],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 34

  // 11-27 breakout candle grows from open 3909.08 on "大阳线", reaches near 4055 on "拉起来", crosses 4056 right on "翻红"
  const brkGrow = interpolate(frame, [cues.fBigCandle - 2, cues.fCrossCost + 6, cues.fFlipRed - 2, cues.fFlipRed + 10], [0.05, 0.84, 0.94, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })

  const fullCount = Math.min(34, Math.max(2, Math.floor(visFloat)))
  const dayFrac = fullCount < 33 ? visFloat - Math.floor(visFloat) : 0
  const curIdx = Math.min(33, fullCount - 1)
  const nextIdx = Math.min(32, curIdx + 1)
  const cur = heroRound4Pairs[curIdx]
  const next = heroRound4Pairs[nextIdx]

  const isBreakout = curIdx === 33
  const liveAvgCost = isBreakout
    ? cur.state.avgCost
    : cur.state.avgCost + (next.state.avgCost - cur.state.avgCost) * dayFrac
  const liveCostSum = isBreakout
    ? cur.state.costSumYi
    : cur.state.costSumYi + (next.state.costSumYi - cur.state.costSumYi) * dayFrac
  const liveScaleT = isBreakout
    ? cur.state.hudScaleTrillion
    : cur.state.hudScaleTrillion + (next.state.hudScaleTrillion - cur.state.hudScaleTrillion) * dayFrac
  const liveClose = isBreakout
    ? cur.bar.open + (cur.bar.close - cur.bar.open) * brkGrow
    : cur.bar.close + (next.bar.close - cur.bar.close) * dayFrac
  const livePnlPct = ((liveClose - liveAvgCost) / liveAvgCost) * 100
  const livePnlYi = liveCostSum * (livePnlPct / 100)
  const flippedRed = isBreakout && livePnlPct >= 0

  // Smooth in-flow push banner expansion on S02 "国常会快讯" (zero overlap with tabs!)
  const pushReveal = spring({ frame: frame - cues.fCouncilPush, fps, config: motion.pushSlideSpring })
  const bannerMaxH = pushReveal * 94
  const bannerMarginTop = pushReveal * 6

  // Right-side word-locked pops
  const daysCount = Math.round(
    interpolate(frame, [cues.fAddPos, cues.fGreen45 + 16], [12, round4UnderwaterDays], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const green45Pop = spring({ frame: frame - cues.fGreen45, fps, config: motion.popSpring })
  const trappedPop = spring({ frame: frame - cues.fTrappedQ, fps, config: motion.popSpring })
  const flipRedPop = spring({ frame: frame - cues.fFlipRed, fps, config: motion.popSpring })
  const bridgePop = spring({ frame: frame - cues.fThreeYearsBridge, fps, config: motion.popSpring })

  // Warm red ambient glow behind phone once flipped red
  const redAuraOp = interpolate(frame, [cues.fFlipRed - 4, cues.fFlipRed + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // Mini K-line inside phone (432 x 180)
  const mw = 432
  const mh = 180
  const allVals = heroRound4Pairs.flatMap(p => [p.bar.high, p.bar.low, p.state.avgCost])
  const lo = Math.min(...allVals) - 18
  const hi = Math.max(...allVals) + 18
  const step = mw / heroRound4Pairs.length
  const cw = step * 0.56
  const sx = (i: number) => step * (i + 0.5)
  const sy = (v: number) => 10 + ((hi - v) / (hi - lo)) * (mh - 20)

  const costPoints = heroRound4Pairs
    .slice(0, fullCount)
    .map((p, i) => `${sx(i).toFixed(1)},${sy(p.state.avgCost).toFixed(1)}`)
    .join(' ')

  const etfFillRatio = interpolate(visFloat, [5, 33, 34], [0.22, 0.96, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const pnlCol = flippedRed ? phoneTheme.upOnLight : phoneTheme.downOnLight
  const pnlSign = livePnlYi >= 0 ? '+' : '−'
  const pctSign = livePnlPct >= 0 ? '+' : '−'

  const crossRing = interpolate(frame, [cues.fCrossCost, cues.fCrossCost + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <AbsoluteFill
      style={{
        width: 1920,
        height: 1080,
        background: phoneTheme.stageGradient,
        fontFamily: fonts.sans,
        overflow: 'hidden',
        color: '#F8FAFC',
      }}
    >
      {/* Ambient glow behind phone: subtle cool emerald when underwater -> warm red when flipped */}
      <div
        style={{
          position: 'absolute',
          left: -140,
          top: -160,
          width: 1100,
          height: 1100,
          background: `radial-gradient(circle, rgba(18,154,97,${0.14 * (1 - redAuraOp)}) 0%, rgba(18,154,97,0) 62%)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -140,
          top: -160,
          width: 1100,
          height: 1100,
          background: `radial-gradient(circle, rgba(229,56,59,${0.24 * redAuraOp}) 0%, rgba(229,56,59,0) 62%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Left Single Phone: National Team Round-4 Holdings Account */}
      <PhoneShell
        left={phoneTheme.singlePhone.left}
        top={phoneTheme.singlePhone.top}
        width={phoneTheme.singlePhone.width}
        height={phoneTheme.singlePhone.height}
        timeStr="15:00"
      >
        {/* In-flow Notification Banner (pushes content smoothly on S02, zero overlap) */}
        <div
          style={{
            maxHeight: bannerMaxH,
            marginTop: bannerMarginTop,
            marginLeft: 18,
            marginRight: 18,
            overflow: 'hidden',
            opacity: pushReveal,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              padding: '13px 18px',
              borderRadius: 18,
              backgroundColor: phoneTheme.pushDarkBg,
              color: '#FFFFFF',
              boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, color: '#9BA6B8' }}>
              <span>
                <b style={{ color: phoneTheme.upOnDark }}>●</b> 国常会快讯
              </span>
              <span style={{ fontFamily: fonts.mono }}>12:24</span>
            </div>
            <div style={{ marginTop: 4, fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>
              加力发挥国家队稳市作用
            </div>
          </div>
        </div>

        {/* App Tabs */}
        <div
          style={{
            padding: '14px 24px 6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 22, fontSize: 24, fontWeight: 800, color: '#94A3B8' }}>
            <span
              style={{
                color: phoneTheme.inkOnScreen,
                borderBottom: `3.5px solid ${flippedRed ? phoneTheme.upOnLight : phoneTheme.downOnLight}`,
                paddingBottom: 4,
              }}
            >
              持仓
            </span>
            <span>自选</span>
            <span>行情</span>
          </div>
          <span
            style={{
              fontSize: 19,
              fontWeight: 800,
              backgroundColor: phoneTheme.badgeEstBg,
              color: phoneTheme.badgeEstInk,
              padding: '3px 12px',
              borderRadius: 8,
            }}
          >
            公开口径估算
          </span>
        </div>

        {/* Main PnL Card */}
        <div
          style={{
            margin: '8px 18px 0',
            padding: '18px 22px',
            borderRadius: 22,
            backgroundColor: phoneTheme.cardBg,
            boxShadow: '0 4px 16px rgba(15,23,42,0.06)',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 20,
              color: phoneTheme.subInkOnScreen,
              fontWeight: 700,
            }}
          >
            <span>国家队 · 本轮新仓浮盈亏</span>
            <span style={{ fontFamily: fonts.mono }}>{cur.bar.date.slice(5).replace('-', '.')} 收盘</span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginTop: 8,
            }}
          >
            <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1, color: pnlCol }}>
              {pnlSign}
              {Math.abs(livePnlYi).toFixed(1)}
              <span style={{ fontSize: 30 }}>亿</span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 900, color: pnlCol }}>
              {pctSign}
              {Math.abs(livePnlPct).toFixed(2)}%
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: `1px solid ${phoneTheme.dividerOnScreen}`,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 21,
              color: phoneTheme.subInkOnScreen,
              fontWeight: 700,
            }}
          >
            {flippedRed ? (
              <span>
                昨日 <b style={{ color: phoneTheme.downOnLight }}>−198.9亿</b>
              </span>
            ) : (
              <span>
                持续买入 <b style={{ color: phoneTheme.downOnLight }}>水下承压</b>
              </span>
            )}
            <span>
              总在市 <b style={{ color: phoneTheme.inkOnScreen }}>~{liveScaleT.toFixed(2)}万亿</b>
            </span>
          </div>
        </div>

        {/* Mini K-line + Gold Cost Line Card */}
        <div
          style={{
            margin: '12px 18px 0',
            padding: '12px 14px 10px',
            borderRadius: 22,
            backgroundColor: phoneTheme.cardBg,
            boxShadow: '0 4px 14px rgba(15,23,42,0.05)',
            flexShrink: 0,
          }}
        >
          <svg width={mw} height={mh} style={{ display: 'block' }}>
            {heroRound4Pairs.slice(0, fullCount).map((p, i) => {
              const x = sx(i)
              const isBrk = i === 33
              const cVal = isBrk ? p.bar.open + (p.bar.close - p.bar.open) * brkGrow : p.bar.close
              const hVal = isBrk ? p.bar.open + (p.bar.high - p.bar.open) * brkGrow : p.bar.high
              const lVal = isBrk ? p.bar.open + (p.bar.low - p.bar.open) * brkGrow : p.bar.low
              const yo = sy(p.bar.open)
              const yc = sy(cVal)
              const col = cVal >= p.bar.open ? phoneTheme.upOnLight : phoneTheme.downOnLight
              return (
                <g key={p.bar.date}>
                  <line x1={x} x2={x} y1={sy(hVal)} y2={sy(lVal)} stroke={col} strokeWidth={isBrk ? 2.6 : 2} />
                  <rect
                    x={x - cw / 2}
                    y={Math.min(yo, yc)}
                    width={cw}
                    height={Math.max(2.5, Math.abs(yc - yo))}
                    fill={col}
                  />
                </g>
              )
            })}
            <polyline
              points={costPoints}
              fill="none"
              stroke={phoneTheme.costOnLight}
              strokeWidth={2.6}
              strokeDasharray="6 4"
            />
            {crossRing > 0 && crossRing < 1 ? (
              <circle
                cx={sx(33)}
                cy={sy(heroRound4Pairs[33].state.avgCost)}
                r={6 + crossRing * 22}
                fill="none"
                stroke={phoneTheme.upOnLight}
                strokeWidth={2.5}
                opacity={1 - crossRing}
              />
            ) : null}
          </svg>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '4px 6px 0',
              fontSize: 19,
              fontWeight: 700,
            }}
          >
            <span style={{ color: '#A37416' }}>┅ 本轮估算成本 {liveAvgCost.toFixed(0)}</span>
            <span style={{ color: flippedRed ? phoneTheme.upOnLight : phoneTheme.downOnLight }}>
              {flippedRed ? '11.27 +4.17%' : `11.${cur.bar.date.slice(8)} ${cur.bar.close.toFixed(0)}`}
            </span>
          </div>
        </div>

        {/* Top 3 Core ETFs Card */}
        <div
          style={{
            margin: '12px 18px 0',
            padding: '10px 22px',
            borderRadius: 22,
            backgroundColor: phoneTheme.cardBg,
            boxShadow: '0 4px 14px rgba(15,23,42,0.05)',
            flexShrink: 0,
          }}
        >
          {TOP_ETFS.map((etf, idx) => (
            <div
              key={etf.code}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: idx < 2 ? '1px solid #F1F5F9' : 'none',
              }}
            >
              <div>
                <span style={{ fontSize: 22, fontWeight: 800, color: phoneTheme.inkOnScreen }}>{etf.name}</span>{' '}
                <span style={{ fontFamily: fonts.mono, fontSize: 18, color: '#94A3B8' }}>{etf.code}</span>
              </div>
              <span style={{ fontFamily: fonts.mono, fontSize: 22, fontWeight: 800, color: phoneTheme.upOnLight }}>
                +{Math.round(etf.maxYi * etfFillRatio).toLocaleString('en-US')}亿
              </span>
            </div>
          ))}
        </div>
      </PhoneShell>

      {/* Right Stage S01: Underwater 45 Days + Question Hook */}
      {opS01Right > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 756,
            top: 96,
            width: 1040,
            opacity: opS01Right,
          }}
        >
          <div style={{ fontFamily: fonts.mono, fontSize: 28, color: phoneTheme.silentInk, fontWeight: 700 }}>
            2026.09 — 11.26 · 国家队本轮护盘估算
          </div>
          <div
            style={{
              marginTop: 22,
              fontSize: 82,
              fontWeight: 900,
              lineHeight: 1.12,
              color: '#F8FAFC',
              letterSpacing: '-2px',
            }}
          >
            越买越跌，
            <br />
            账上绿了{' '}
            <span
              style={{
                color: phoneTheme.downOnDark,
                fontSize: 112,
                display: 'inline-block',
                transform: `scale(${0.92 + green45Pop * 0.08})`,
              }}
            >
              {daysCount}
            </span>{' '}
            天
          </div>

          <div
            style={{
              marginTop: 52,
              display: 'flex',
              gap: 24,
              opacity: Math.max(0.25, green45Pop),
            }}
          >
            <div
              style={{
                flex: 1,
                padding: '24px 28px',
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderLeft: `6px solid ${phoneTheme.downOnDark}`,
                borderTop: '1.5px solid rgba(255,255,255,0.10)',
                borderRight: '1.5px solid rgba(255,255,255,0.10)',
                borderBottom: '1.5px solid rgba(255,255,255,0.10)',
              }}
            >
              <div style={{ fontSize: 26, color: phoneTheme.silentInk, fontWeight: 700 }}>截至 11.26 估算浮亏</div>
              <div style={{ marginTop: 10, fontSize: 64, fontWeight: 900, color: phoneTheme.downOnDark, lineHeight: 1 }}>
                {pnlSign}
                {Math.abs(livePnlYi).toFixed(1)}
                <span style={{ fontSize: 32 }}>亿</span>
              </div>
              <div style={{ marginTop: 10, fontSize: 19, color: '#8392A5', fontWeight: 700 }}>
                上交所7只核心宽基实算 · 全市场等比超260亿
              </div>
            </div>
            <div
              style={{
                flex: 1,
                padding: '24px 28px',
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderLeft: `6px solid ${phoneTheme.goldOnDark}`,
                borderTop: '1.5px solid rgba(255,255,255,0.10)',
                borderRight: '1.5px solid rgba(255,255,255,0.10)',
                borderBottom: '1.5px solid rgba(255,255,255,0.10)',
              }}
            >
              <div style={{ fontSize: 26, color: phoneTheme.silentInk, fontWeight: 700 }}>本轮总在市估算</div>
              <div style={{ marginTop: 10, fontSize: 64, fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
                ~{liveScaleT.toFixed(2)}
                <span style={{ fontSize: 32 }}>万亿</span>
              </div>
            </div>
          </div>

          {/* Core Opening Question */}
          <div
            style={{
              marginTop: 52,
              padding: '32px 40px',
              borderRadius: 24,
              backgroundColor: 'rgba(245, 200, 91, 0.10)',
              borderLeft: `8px solid ${phoneTheme.goldOnDark}`,
              borderTop: '2px solid rgba(245, 200, 91, 0.35)',
              borderRight: '2px solid rgba(245, 200, 91, 0.35)',
              borderBottom: '2px solid rgba(245, 200, 91, 0.35)',
              opacity: trappedPop,
              transform: `translateY(${(1 - trappedPop) * 24}px)`,
            }}
          >
            <div style={{ fontSize: 68, fontWeight: 900, color: phoneTheme.goldOnDark, lineHeight: 1.15 }}>
              连国家队，也会被套吗？
            </div>
          </div>
        </div>
      ) : null}

      {/* Right Stage S02: Council Push Suspense -> 11-27 Flip Red (ZERO premature spoiler!) + Bridge */}
      {opS02Right > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 756,
            top: 72,
            width: 1030,
            opacity: opS02Right,
          }}
        >
          {/* Phase 1 (before fFlipRed): Show 11-27 State Council push without spoiling "才刚翻红" */}
          {frame < cues.fFlipRed + 6 ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 20,
                width: 980,
                opacity: interpolate(frame, [cues.fS02Start + 4, cues.fCouncilPush + 4, cues.fFlipRed - 6, cues.fFlipRed + 2], [0.25, 1, 1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              <div style={{ fontFamily: fonts.mono, fontSize: 28, color: phoneTheme.goldOnDark, fontWeight: 800 }}>
                2026.11.27 · 12:24 突发快讯
              </div>
              <div
                style={{
                  marginTop: 22,
                  padding: '34px 40px',
                  borderRadius: 24,
                  backgroundColor: phoneTheme.pushBg,
                  color: '#0F172A',
                  boxShadow: '0 18px 42px rgba(0,0,0,0.42)',
                  borderLeft: `8px solid ${phoneTheme.upOnLight}`,
                  transform: `translateY(${(1 - pushReveal) * 24}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#475569', fontWeight: 700 }}>
                  <span>
                    <b style={{ color: phoneTheme.upOnLight }}>●</b> 国常会快讯
                  </span>
                  <span style={{ fontFamily: fonts.mono }}>12:24</span>
                </div>
                <div style={{ marginTop: 12, fontSize: 52, fontWeight: 900, color: '#0F172A', lineHeight: 1.2 }}>
                  加力发挥国家队稳市作用
                </div>
                <div style={{ marginTop: 14, fontSize: 26, color: '#64748B', fontWeight: 700 }}>
                  午后半小时核心宽基放量 300 亿 · 指数拔起冲击 4056 成本线
                </div>
              </div>
            </div>
          ) : null}

          {/* Phase 2 (from fFlipRed onward): Flip Red Reveal + Bridge to 3-Year History */}
          {frame >= cues.fFlipRed - 4 ? (
            <div style={{ opacity: flipRedPop }}>
              <div style={{ fontSize: 36, fontWeight: 800, color: '#9BA6B8' }}>
                泡了 <span style={{ color: phoneTheme.downOnDark, fontSize: 44, fontWeight: 900 }}>{round4UnderwaterDays}</span>{' '}
                天绿，终于等到这一根
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 158,
                  fontWeight: 900,
                  lineHeight: 1.02,
                  letterSpacing: '-5px',
                  color: phoneTheme.upOnDark,
                  transform: `scale(${0.92 + flipRedPop * 0.08})`,
                  transformOrigin: 'left center',
                }}
              >
                才刚翻红
              </div>

              {/* 11-27 Key Flip Strip */}
              <div
                style={{
                  marginTop: 38,
                  padding: '24px 30px',
                  borderRadius: 22,
                  backgroundColor: 'rgba(255, 77, 79, 0.12)',
                  borderLeft: `7px solid ${phoneTheme.upOnDark}`,
                  borderTop: '1.5px solid rgba(255, 77, 79, 0.35)',
                  borderRight: '1.5px solid rgba(255, 77, 79, 0.35)',
                  borderBottom: '1.5px solid rgba(255, 77, 79, 0.35)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 26, color: '#CBD5E1', fontWeight: 700 }}>11.27 单日 +4.17% 穿破 4056 成本线</div>
                  <div style={{ marginTop: 6, fontSize: 42, fontWeight: 900, color: '#FFFFFF' }}>
                    <span style={{ color: phoneTheme.downOnDark }}>−198.9亿</span> →{' '}
                    <span style={{ color: phoneTheme.upOnDark }}>+10.1亿（+0.18%）</span>
                  </div>
                </div>
                <div style={{ fontFamily: fonts.mono, fontSize: 26, fontWeight: 800, color: phoneTheme.goldOnDark }}>
                  刚刚过线
                </div>
              </div>

              {/* Bridge Card to Act II */}
              <div
                style={{
                  marginTop: 38,
                  padding: '28px 34px',
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderLeft: `7px solid ${phoneTheme.goldOnDark}`,
                  borderTop: '1.5px solid rgba(255,255,255,0.14)',
                  borderRight: '1.5px solid rgba(255,255,255,0.14)',
                  borderBottom: '1.5px solid rgba(255,255,255,0.14)',
                  opacity: bridgePop,
                  transform: `translateY(${(1 - bridgePop) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 38, fontWeight: 900, color: '#F8FAFC' }}>
                  这套路，前三年完整演过一遍 <span style={{ color: phoneTheme.goldOnDark }}>→</span>
                </div>
                <div style={{ marginTop: 16, display: 'flex', gap: 16 }}>
                  {['2023.10 买1', '2024.02 买2', '2025.04 买3', '2026 H1 隐身卖'].map((lbl, idx) => (
                    <span
                      key={lbl}
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 24,
                        fontWeight: 800,
                        padding: '6px 16px',
                        borderRadius: 10,
                        backgroundColor: idx < 3 ? 'rgba(229,56,59,0.22)' : 'rgba(148,163,184,0.18)',
                        color: idx < 3 ? '#FCA5A5' : '#CBD5E1',
                      }}
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
