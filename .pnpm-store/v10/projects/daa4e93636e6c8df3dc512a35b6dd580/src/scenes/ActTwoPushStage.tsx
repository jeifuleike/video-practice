import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { fonts, motion, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { findBarIndex, historyCycleSeries, historyHoldingTrack } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

interface ActTwoPushStageProps {
  globalFrame: number
  schedule: FullSchedule
}

const BUY_PUSHES = [
  { date: '2023.10.23', tag: '买1', text: '中央汇金：买入 ETF，并将继续增持', sub: '沪深300 3482 · 首轮护盘启动' },
  { date: '2024.02.06', tag: '买2', text: '中央汇金：扩大 ETF 增持范围', sub: '盘中 09:57 官宣 · 年末仓位破 1.05 万亿' },
  { date: '2025.04.07', tag: '买3', text: '中央汇金：发挥类平准基金作用', sub: '单日暴跌 -7.05% 亮牌 · 年末垒至 1.53 万亿' },
] as const

const BUY_INDICES = [
  { id: 'b1', idx: findBarIndex(historyCycleSeries, '2023-10-24'), label: '买1' },
  { id: 'b2', idx: findBarIndex(historyCycleSeries, '2024-02-06'), label: '买2' },
  { id: 'b3', idx: findBarIndex(historyCycleSeries, '2025-04-08'), label: '买3' },
]
const SELL_START_IDX = findBarIndex(historyCycleSeries, '2026-01-15')
const PEAK_IDX = findBarIndex(historyCycleSeries, '2026-06-22')
const END_2025_IDX = findBarIndex(historyCycleSeries, '2025-12-31')
const X_TICKS = ['2023-10-24', '2024-06-28', '2025-04-08', '2026-06-30'].map(d => ({
  label: d.slice(2, 7).replace('-', '.'),
  idx: findBarIndex(historyCycleSeries, d),
}))

export const ActTwoPushStage: React.FC<ActTwoPushStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule

  // Smooth transition into S04 quiet mode centered at +6f so Seg-S03->S04 boundary frame stays pixel-identical
  const quietBlend = interpolate(frame, [cues.fS04Start + 2, cues.fS04Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const inS04 = quietBlend > 0.5

  // Word-synced rapid ding-ding-ding push reveals in S03 (0.45s apart)
  const p1 = spring({ frame: frame - cues.fDingPush1, fps, config: motion.popSpring })
  const p2 = spring({ frame: frame - cues.fDingPush2, fps, config: motion.popSpring })
  const p3 = spring({ frame: frame - cues.fDingPush3, fps, config: motion.popSpring })
  const pushAnims = [p1, p2, p3]

  // Word-synced quiet sell reveals in S04
  const zeroBoxPop = spring({ frame: frame - cues.fPhoneQuiet, fps, config: motion.popSpring })
  const piercePop = spring({ frame: frame - cues.fPierceBase, fps, config: motion.popSpring })

  // Continuous 30fps float cursor across 3-year CSI 300 & synced National Team holdings (661 bars)
  // Locks cleanly at END_2025_IDX (544 -> 545 bars) across Seg-S03 -> Seg-S04 seam!
  const visFloat = interpolate(
    frame,
    [
      cues.fS03Start,
      cues.fHistPanic,
      cues.fDingPush1,
      cues.fDingPush2,
      cues.fDingPush3,
      cues.fPeak153T + 14,
      cues.fS04Start + 10,
      cues.fZeroNotice,
      cues.fPierceBase + 8,
      cues.fOutflow15T + 12,
    ],
    [16, 40, 95, 220, 390, END_2025_IDX + 1, END_2025_IDX + 1, SELL_START_IDX + 6, 628, historyCycleSeries.length],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  )
  const fullN = Math.max(2, Math.min(historyCycleSeries.length, Math.floor(visFloat)))
  const frac = fullN < historyCycleSeries.length ? visFloat - fullN : 0
  const curBar = historyCycleSeries[fullN - 1]
  const nextBar = historyCycleSeries[Math.min(historyCycleSeries.length - 1, fullN)]
  const liveClose = curBar.close + (nextBar.close - curBar.close) * frac
  const liveScale =
    historyHoldingTrack[fullN - 1] +
    (historyHoldingTrack[Math.min(historyHoldingTrack.length - 1, fullN)] - historyHoldingTrack[fullN - 1]) * frac
  const pierced = inS04 && liveScale < 0.62

  // Shared X-axis coordinates inside Phone (432px SVG width) so CSI 300 top chart & Holdings bottom area align 1:1!
  const svgW = 432
  const padL = 46
  const padR = 16
  const iw = svgW - padL - padR
  const xAt = (i: number) => padL + (i / (historyCycleSeries.length - 1)) * iw

  // Top Chart: CSI 300 (3050..5200)
  const priceH = 224
  const priceTop = 14
  const priceBot = priceH - 18
  const yPrice = (v: number) => priceTop + ((5200 - v) / (5200 - 3050)) * (priceBot - priceTop)

  const pricePts: [number, number][] = []
  for (let i = 0; i < fullN; i++) {
    if (i === 0 || i === fullN - 1 || i % 3 === 0 || i === BUY_INDICES[0].idx || i === BUY_INDICES[1].idx || i === BUY_INDICES[2].idx || i === PEAK_IDX) {
      pricePts.push([xAt(i), yPrice(historyCycleSeries[i].close)])
    }
  }
  if (frac > 0.001 && fullN < historyCycleSeries.length) {
    pricePts.push([xAt(fullN - 1 + frac), yPrice(liveClose)])
  }
  const pricePath = pricePts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const priceTip = pricePts[pricePts.length - 1]

  // Bottom Chart: National Team Holdings (0..1.68 Trillion RMB), EXACT same X-axis!
  const holdH = 166
  const holdTop = 12
  const holdBot = holdH - 30
  const yHold = (v: number) => holdTop + ((1.68 - v) / 1.68) * (holdBot - holdTop)

  const holdPts: [number, number][] = []
  for (let i = 0; i < fullN; i++) {
    if (i === 0 || i === fullN - 1 || i % 4 === 0 || i === END_2025_IDX || i === SELL_START_IDX) {
      holdPts.push([xAt(i), yHold(historyHoldingTrack[i])])
    }
  }
  if (frac > 0.001 && fullN < historyCycleSeries.length) {
    holdPts.push([xAt(fullN - 1 + frac), yHold(liveScale)])
  }
  const holdLinePath = holdPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const holdAreaPath = `${holdLinePath} L${holdPts[holdPts.length - 1][0].toFixed(1)},${holdBot.toFixed(1)} L${holdPts[0][0].toFixed(1)},${holdBot.toFixed(1)} Z`

  const sellZoneX = xAt(SELL_START_IDX)
  const sellZoneW = Math.max(0, priceTip[0] - sellZoneX)
  const yBaseFloor = yHold(0.62)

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
      {/* Subtle warm red glow in S03 -> vanishes completely in S04 quiet mode */}
      <div
        style={{
          position: 'absolute',
          left: -140,
          top: -160,
          width: 1100,
          height: 1100,
          background: `radial-gradient(circle, rgba(229,56,59,${0.18 * (1 - quietBlend)}) 0%, rgba(229,56,59,0) 62%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Left Phone: 3-Year CSI 300 Chart + Synced National Team Holdings Area */}
      <PhoneShell
        left={phoneTheme.singlePhone.left}
        top={phoneTheme.singlePhone.top}
        width={phoneTheme.singlePhone.width}
        height={phoneTheme.singlePhone.height}
        timeStr={inS04 ? '15:00' : '09:57'}
        darkScreen={inS04}
      >
        {/* Compact Notification Header inside Phone */}
        <div
          style={{
            margin: '8px 18px 0',
            padding: '12px 18px',
            borderRadius: 16,
            backgroundColor: inS04 ? 'rgba(255,255,255,0.04)' : '#171A21',
            borderLeft: inS04 ? '2px dashed rgba(148,163,184,0.45)' : '2px solid transparent',
            borderRight: inS04 ? '2px dashed rgba(148,163,184,0.45)' : '2px solid transparent',
            borderTop: inS04 ? '2px dashed rgba(148,163,184,0.45)' : '2px solid transparent',
            borderBottom: inS04 ? '2px dashed rgba(148,163,184,0.45)' : '2px solid transparent',
            color: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          {!inS04 ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 21, fontWeight: 800 }}>
                <b style={{ color: phoneTheme.upOnDark }}>●</b> 已弹 {frame >= cues.fDingPush3 ? 3 : frame >= cues.fDingPush2 ? 2 : frame >= cues.fDingPush1 ? 1 : 0} 条增持公告
              </span>
              <span style={{ fontFamily: fonts.mono, fontSize: 18, color: '#9BA6B8' }}>明牌买</span>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 21, fontWeight: 800, color: '#CBD5E1' }}>○ 2026 上半年无卖出公告</span>
              <span style={{ fontFamily: fonts.mono, fontSize: 18, color: phoneTheme.goldOnDark, fontWeight: 800 }}>0 条推送</span>
            </div>
          )}
        </div>

        {/* Top Chart Card: 3-Year CSI 300 Real Index Curve */}
        <div
          style={{
            margin: '12px 18px 0',
            padding: '14px 16px 8px',
            borderRadius: 22,
            backgroundColor: inS04 ? '#1B202B' : phoneTheme.cardBg,
            boxShadow: '0 4px 16px rgba(15,23,42,0.07)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 4px 4px' }}>
            <div>
              <span style={{ fontSize: 22, fontWeight: 900, color: inS04 ? '#F8FAFC' : phoneTheme.inkOnScreen }}>沪深300 走势</span>{' '}
              <span style={{ fontFamily: fonts.mono, fontSize: 17, color: '#94A3B8' }}>{curBar.date.slice(0, 7).replace('-', '.')}</span>
            </div>
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 26,
                fontWeight: 900,
                color: inS04 ? phoneTheme.goldOnDark : phoneTheme.upOnLight,
              }}
            >
              {liveClose.toFixed(0)}
            </span>
          </div>

          <svg width={svgW} height={priceH} style={{ display: 'block' }}>
            {[3200, 4000, 4800].map(v => (
              <g key={v}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={yPrice(v)}
                  y2={yPrice(v)}
                  stroke={inS04 ? 'rgba(248,250,252,0.09)' : '#E2E8F0'}
                  strokeWidth={1}
                />
                <text
                  x={padL - 7}
                  y={yPrice(v) + 5}
                  textAnchor="end"
                  fontSize={15}
                  fontWeight={700}
                  fill="#94A3B8"
                  style={{ fontFamily: fonts.mono }}
                >
                  {v}
                </text>
              </g>
            ))}

            {/* High-zone stealth sell shading in S04 */}
            {inS04 && sellZoneW > 2 ? (
              <g>
                <rect x={sellZoneX} y={priceTop} width={sellZoneW} height={priceBot - priceTop} fill="rgba(148,163,184,0.14)" />
                <line x1={sellZoneX} x2={sellZoneX} y1={priceTop} y2={priceBot} stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="4 4" />
              </g>
            ) : null}

            {/* Main CSI 300 line */}
            <path d={pricePath} fill="none" stroke={inS04 ? '#E2E8F0' : '#1E293B'} strokeWidth={2.8} strokeLinejoin="round" />

            {/* 3 Public Buy Markers right at panic valleys */}
            {BUY_INDICES.map((b, i) => {
              if (fullN <= b.idx) return null
              const cx = xAt(b.idx)
              const cy = yPrice(historyCycleSeries[b.idx].close)
              const dy = i === 1 ? 26 : i === 0 ? -18 : 26
              return (
                <g key={b.id}>
                  <circle cx={cx} cy={cy} r={10} fill={phoneTheme.upOnLight} opacity={0.22} />
                  <circle cx={cx} cy={cy} r={5} fill={phoneTheme.upOnLight} stroke="#FFFFFF" strokeWidth={2} />
                  <rect x={cx - 22} y={cy + dy - 16} width={44} height={22} rx={6} fill={phoneTheme.upOnLight} />
                  <text x={cx} y={cy + dy} textAnchor="middle" fontSize={14} fontWeight={900} fill="#FFFFFF">
                    {b.label}
                  </text>
                </g>
              )
            })}

            {/* Peak callout in S04 */}
            {inS04 && fullN > PEAK_IDX ? (
              <g>
                <circle cx={xAt(PEAK_IDX)} cy={yPrice(historyCycleSeries[PEAK_IDX].close)} r={5} fill={phoneTheme.goldOnDark} stroke="#1B202B" strokeWidth={2} />
                <text
                  x={xAt(PEAK_IDX) - 10}
                  y={yPrice(historyCycleSeries[PEAK_IDX].close) + 5}
                  textAnchor="end"
                  fontSize={16}
                  fontWeight={900}
                  fill={phoneTheme.goldOnDark}
                >
                  高位 5060
                </text>
              </g>
            ) : null}

            {/* Active tip */}
            <circle cx={priceTip[0]} cy={priceTip[1]} r={4.5} fill={inS04 ? phoneTheme.goldOnDark : phoneTheme.upOnLight} stroke="#FFFFFF" strokeWidth={1.8} />
          </svg>
        </div>

        {/* Bottom Synced Card: National Team ETF Holdings Track (1:1 aligned X-axis -> instant divergence visual!) */}
        <div
          style={{
            margin: '12px 18px 16px',
            padding: '14px 16px 10px',
            borderRadius: 22,
            backgroundColor: inS04 ? '#1B202B' : phoneTheme.cardBg,
            boxShadow: '0 4px 16px rgba(15,23,42,0.07)',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 4px' }}>
            <span style={{ fontSize: 21, fontWeight: 900, color: inS04 ? '#CBD5E1' : phoneTheme.inkOnScreen }}>
              国家队在市 ETF 规模
            </span>
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 34,
                fontWeight: 900,
                color: inS04 ? (pierced ? phoneTheme.downOnDark : '#E2E8F0') : phoneTheme.upOnLight,
              }}
            >
              {liveScale < 0.9 ? '~' : ''}
              {liveScale.toFixed(2)}
              <span style={{ fontSize: 20 }}>万亿</span>
            </span>
          </div>

          <svg width={svgW} height={holdH} style={{ display: 'block' }}>
            <defs>
              <linearGradient id="act2-hold-red" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E5383B" stopOpacity="0.40" />
                <stop offset="100%" stopColor="#E5383B" stopOpacity="0.04" />
              </linearGradient>
              <linearGradient id="act2-hold-drop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C57E" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#22C57E" stopOpacity="0.04" />
              </linearGradient>
            </defs>

            {[0.5, 1.0, 1.5].map(v => (
              <g key={v}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={yHold(v)}
                  y2={yHold(v)}
                  stroke={inS04 ? 'rgba(248,250,252,0.08)' : '#E2E8F0'}
                  strokeWidth={1}
                />
                <text
                  x={padL - 7}
                  y={yHold(v) + 5}
                  textAnchor="end"
                  fontSize={15}
                  fontWeight={700}
                  fill="#94A3B8"
                  style={{ fontFamily: fonts.mono }}
                >
                  {v.toFixed(1)}
                </text>
              </g>
            ))}

            {inS04 && sellZoneW > 2 ? (
              <rect x={sellZoneX} y={holdTop} width={sellZoneW} height={holdBot - holdTop} fill="rgba(34,197,126,0.12)" />
            ) : null}

            <path d={holdAreaPath} fill={inS04 ? 'url(#act2-hold-drop)' : 'url(#act2-hold-red)'} />
            <path
              d={holdLinePath}
              fill="none"
              stroke={inS04 ? phoneTheme.downOnDark : phoneTheme.upOnLight}
              strokeWidth={3}
              strokeLinejoin="round"
            />

            {/* Huijin baseline threshold pierced in S04 */}
            {inS04 ? (
              <g>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={yBaseFloor}
                  y2={yBaseFloor}
                  stroke={phoneTheme.upOnDark}
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                />
                <text x={padL + 6} y={yBaseFloor - 6} fontSize={15} fontWeight={800} fill={phoneTheme.upOnDark}>
                  汇金年报底仓线（已跌穿）
                </text>
              </g>
            ) : null}

            {/* Synced X-axis ticks */}
            {X_TICKS.map((t, i) => (
              <text
                key={t.label}
                x={xAt(t.idx)}
                y={holdH - 6}
                textAnchor={i === 0 ? 'start' : i === X_TICKS.length - 1 ? 'end' : 'middle'}
                fontSize={15}
                fontWeight={700}
                fill="#94A3B8"
                style={{ fontFamily: fonts.mono }}
              >
                {t.label}
              </text>
            ))}
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '0 4px',
              fontSize: 18,
              fontWeight: 800,
              color: inS04 ? '#94A3B8' : phoneTheme.subInkOnScreen,
            }}
          >
            <span>{inS04 ? '指数冲上 5060 · 仓位反向卖穿' : '大盘越慌 · 国家队买得越猛'}</span>
            <span style={{ color: inS04 ? phoneTheme.downOnDark : phoneTheme.upOnLight }}>
              {inS04 ? '抽走 ~1.5万亿' : '峰值 1.53万亿'}
            </span>
          </div>
        </div>
      </PhoneShell>

      {/* Right Stage: Push Notifications Stack (S03) -> 0 Push Silent Contrast (S04) */}
      <div style={{ position: 'absolute', left: 756, top: 64, width: 1030 }}>
        <div style={{ fontFamily: fonts.mono, fontSize: 26, color: phoneTheme.goldOnDark, fontWeight: 800 }}>
          {!inS04 ? 'ACT II · 前三年规律（2023.10 — 2025.12）' : 'ACT II · 2026 上半年反转（隐身撤退）'}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 80,
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '-2px',
            color: '#F8FAFC',
          }}
        >
          {!inS04 ? (
            <>
              买的时候，<span style={{ color: phoneTheme.upOnDark }}>连弹推送</span>
            </>
          ) : (
            <>
              卖的时候，<span style={{ color: phoneTheme.silentInk }}>彻底静音</span>
            </>
          )}
        </div>

        {/* 3 Official Buy Push Cards */}
        <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 18, width: 980 }}>
          {BUY_PUSHES.map((push, idx) => {
            const anim = pushAnims[idx]
            const dimmed = inS04 ? 0.32 : 1
            return (
              <div
                key={push.date}
                style={{
                  padding: '20px 28px',
                  borderRadius: 22,
                  backgroundColor: phoneTheme.pushBg,
                  color: '#0F172A',
                  boxShadow: '0 12px 28px rgba(0,0,0,0.34)',
                  borderLeft: `7px solid ${phoneTheme.upOnLight}`,
                  borderTop: '1px solid rgba(255,255,255,0.3)',
                  borderRight: '1px solid rgba(255,255,255,0.3)',
                  borderBottom: '1px solid rgba(255,255,255,0.3)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  opacity: anim * dimmed,
                  transform: `translateY(${(1 - anim) * 26}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 22, color: '#475569', fontWeight: 700 }}>
                    <b style={{ color: phoneTheme.upOnLight }}>●</b> 公告推送 · {push.tag}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 32, fontWeight: 900, color: '#0F172A' }}>{push.text}</div>
                  <div style={{ marginTop: 4, fontSize: 22, color: '#64748B', fontWeight: 700 }}>{push.sub}</div>
                </div>
                <div style={{ fontFamily: fonts.mono, fontSize: 24, fontWeight: 800, color: '#64748B', whiteSpace: 'nowrap' }}>
                  {push.date}
                </div>
              </div>
            )
          })}

          {/* Signature Dashed Silent Sell Card */}
          <div
            style={{
              marginTop: 8,
              padding: '26px 32px',
              borderRadius: 22,
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderLeft: `3px dashed ${phoneTheme.silentBorder}`,
              borderRight: `3px dashed ${phoneTheme.silentBorder}`,
              borderTop: `3px dashed ${phoneTheme.silentBorder}`,
              borderBottom: `3px dashed ${phoneTheme.silentBorder}`,
              opacity: zeroBoxPop,
              transform: `scale(${0.94 + zeroBoxPop * 0.06})`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 38, fontWeight: 900, color: '#F8FAFC' }}>
                卖的时候（2026 上半年）：<span style={{ color: phoneTheme.goldOnDark }}>0 条推送</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: phoneTheme.downOnDark }}>抽走 ~1.5 万亿</div>
            </div>
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid rgba(148,163,184,0.22)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 26,
                fontWeight: 700,
                color: '#CBD5E1',
                opacity: piercePop,
              }}
            >
              <span>1 月净流出 7,382 亿</span>
              <span style={{ color: phoneTheme.goldOnDark }}>头部 300ETF 份额仅剩底仓 18%–21%</span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  )
}
