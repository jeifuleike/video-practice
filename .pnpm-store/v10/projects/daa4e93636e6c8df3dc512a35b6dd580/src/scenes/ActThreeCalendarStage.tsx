import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { fonts, motion, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { ProfitCurveChart } from '../components/ProfitCurveChart'
import { etf510300Data } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

interface ActThreeCalendarStageProps {
  globalFrame: number
  schedule: FullSchedule
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const fmtSigned = (n: number) => `${n >= 0 ? '+' : '−'}¥${fmt(Math.abs(n))}`

const btA = etf510300Data.backtests.allInFollowSell
const btAHold = etf510300Data.backtests.allInHoldDec01
const btDca = etf510300Data.backtests.dca10000FollowSell
const btDcaHold = etf510300Data.backtests.dca10000HoldDec01

// First-year slices (2023-10-24 .. 2024-10-24, 243 bars) for vivid underwater depth comparison in S05
const yrA = btA.dailyPnl.filter(([d]) => d <= '2024-10-24')
const yrDca = btDca.dailyPnl.filter(([d]) => d <= '2024-10-24')
const dcaBuyDates = btDca.trades.buys.map(b => b.date)

export const ActThreeCalendarStage: React.FC<ActThreeCalendarStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule
  const lossCutPct = Math.round((1 - Math.abs(btDca.worstPnlYuan) / Math.abs(btA.worstPnlYuan)) * 100)
  const lostProfit = btDca.profitYuan - btDcaHold.profitYuan
  const lostProfitPct = Math.round((lostProfit / btDca.profitYuan) * 100)
  const lostProfitA = btA.profitYuan - btAHold.profitYuan

  // Phase flip: S05 zooms into first-year underwater struggle; S06 zooms out to full 3-year cycle + blind-hold crash!
  const inFullCycle = frame >= cues.fS06Start + 6
  const phoneBPop = spring({ frame: frame - (cues.fTranchesBuy - 10), fps, config: motion.popSpring })
  const cutBadgePop = spring({ frame: frame - cues.fTranches3150, fps, config: motion.popSpring })

  // S05 first-year live cursors (smooth 30fps glide across 243 trading days, pausing cleanly at worst trough & end of year)
  const visYrA = interpolate(frame, [cues.fAllInBuy - 6, cues.fAllIn108, cues.fAllIn9044 + 18], [10, 140, yrA.length], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  })
  const visYrDca = interpolate(frame, [cues.fTranchesBuy - 6, cues.fTranches3150, cues.fTranches77 + 16], [10, 218, yrDca.length], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  })

  // S06 full-cycle cursors (2023-10-24 -> 2026-06-30 follow sell, then -> 2026-12-01 blind-hold divergence)
  const visFullFollow = interpolate(frame, [cues.fS06Start + 6, cues.fSell147k + 10], [yrA.length, btDca.dailyPnl.length], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const visFullHold = interpolate(frame, [cues.fMissSell, cues.fLost21k + 12], [btDca.dailyPnl.length, btDcaHold.dailyPnl.length], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })

  // Live daily readout helper
  const readLive = (arr: [string, number][], vis: number) => {
    const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(vis) - 1))
    return { date: arr[idx][0], pnl: arr[idx][1] }
  }

  const liveA = inFullCycle
    ? frame >= cues.fMissSell + 12
      ? readLive(btAHold.dailyPnl, visFullHold)
      : readLive(btA.dailyPnl, visFullFollow)
    : readLive(yrA, visYrA)
  const liveDca = inFullCycle
    ? frame >= cues.fMissSell + 12
      ? readLive(btDcaHold.dailyPnl, visFullHold)
      : readLive(btDca.dailyPnl, visFullFollow)
    : readLive(yrDca, visYrDca)

  // S06 right-panel pops
  const sellCardPop = spring({ frame: frame - (cues.fS06Start + 4), fps, config: motion.popSpring })
  const sellValCount = Math.round(
    interpolate(frame, [cues.fCycle32m, cues.fSell147k + 16], [100000, btDca.endValYuan], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const holdPop = spring({ frame: frame - cues.fMissSell, fps, config: motion.popSpring })
  const holdValCount = Math.round(
    interpolate(frame, [cues.fMdd22 - 4, cues.fLost21k + 14], [btDca.endValYuan, btDcaHold.endValYuan], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const lostBadgePop = spring({ frame: frame - cues.fLost21k, fps, config: motion.popSpring })
  const streakGlow = interpolate(frame, [cues.fStreak50 - 4, cues.fStreak50 + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const yrStreakGlow = interpolate(visYrDca, [65, 95], [0, 0.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const showHoldDiv = inFullCycle && frame >= cues.fMissSell
  const inHoldReadout = inFullCycle && frame >= cues.fMissSell + 12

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
      {/* Left Phone: Plan A (All-in 100k on 2023-10-24) with Live Daily PnL Curve */}
      <PhoneShell
        left={phoneTheme.dualPhoneLeft.left}
        top={phoneTheme.dualPhoneLeft.top}
        width={phoneTheme.dualPhoneLeft.width}
        height={phoneTheme.dualPhoneLeft.height}
        timeStr="09:30"
      >
        <div style={{ padding: '4px 22px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 25, fontWeight: 900, color: phoneTheme.inkOnScreen }}>实时收益曲线</span>
          <span style={{ fontSize: 19, fontWeight: 800, padding: '3px 12px', borderRadius: 8, backgroundColor: '#E2F7EE', color: '#0F7A4D' }}>
            一把打满 10万
          </span>
        </div>

        {/* Live Daily PnL Account Card */}
        <div style={{ margin: '10px 16px', padding: '16px 20px', borderRadius: 20, backgroundColor: phoneTheme.cardBg, boxShadow: '0 4px 14px rgba(15,23,42,0.06)', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, color: '#64748B', fontWeight: 700 }}>
            <span>23.10.24 一次买满</span>
            <span style={{ fontFamily: fonts.mono, color: inHoldReadout ? '#475569' : '#64748B' }}>
              {inHoldReadout ? `死拿 ${liveA.date.slice(2).replaceAll('-', '.')}` : liveA.date.replaceAll('-', '.')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
            <div style={{ fontSize: 50, fontWeight: 900, lineHeight: 1, color: liveA.pnl >= 0 ? phoneTheme.upOnLight : phoneTheme.downOnLight }}>
              {fmtSigned(liveA.pnl)}
            </div>
            <div style={{ fontFamily: fonts.mono, fontSize: 22, fontWeight: 900, color: liveA.pnl >= 0 ? phoneTheme.upOnLight : phoneTheme.downOnLight }}>
              {liveA.pnl >= 0 ? '+' : '−'}
              {(Math.abs(liveA.pnl) / 1000).toFixed(1)}%
            </div>
          </div>
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${phoneTheme.dividerOnScreen}`, display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: '#64748B' }}>
            {inHoldReadout ? (
              <>
                <span>
                  跟卖 <b style={{ color: phoneTheme.upOnLight }}>+¥{fmt(btA.profitYuan)}</b>
                </span>
                <span>
                  死拿少赚 <b style={{ color: '#475569' }}>−¥{fmt(lostProfitA)}</b>
                </span>
              </>
            ) : (
              <>
                <span>
                  最深 <b style={{ color: phoneTheme.downOnLight }}>−¥{fmt(Math.abs(btA.worstPnlYuan))}</b>
                </span>
                <span>首年水下 {btA.underwaterDays} 天</span>
              </>
            )}
          </div>
        </div>

        {/* Live Daily Profit Curve Card */}
        <div style={{ margin: '0 16px 14px', padding: '14px 10px 12px', borderRadius: 20, backgroundColor: phoneTheme.cardBg, boxShadow: '0 4px 14px rgba(15,23,42,0.05)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px 4px', fontSize: 18, fontWeight: 800, color: '#475569' }}>
            <span>{inFullCycle ? '3年实时累计盈亏（元）' : '首年每日实时盈亏（元）'}</span>
            <span style={{ color: '#A37416' }}>┅ ¥0 回本线</span>
          </div>
          <ProfitCurveChart
            idPrefix="phone-a"
            series={inFullCycle ? btA.dailyPnl : yrA}
            visibleFloat={inFullCycle ? visFullFollow : visYrA}
            holdSeries={showHoldDiv ? btAHold.dailyPnl : undefined}
            holdVisibleFloat={showHoldDiv ? visFullHold : 0}
            minVal={inFullCycle ? -12000 : -11000}
            maxVal={inFullCycle ? 58000 : 25000}
            yTicks={inFullCycle ? [-10000, 0, 20000, 40000, 55000] : [-10000, -5000, 0, 10000, 20000]}
            xTickDates={inFullCycle ? ['2023-10-24', '2024-10-08', '2025-10-09', '2026-12-01'] : ['2023-10-24', '2024-02-06', '2024-06-03', '2024-10-24']}
            worstPin={{ date: btA.worstDate, pnl: btA.worstPnlYuan, label: '最深 -9,044' }}
            width={406}
            height={366}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 10px 0', fontSize: 17, fontWeight: 700, color: '#64748B' }}>
            <span>
              <b style={{ color: phoneTheme.downOnLight }}>■</b> 绿区亏钱 · <b style={{ color: phoneTheme.upOnLight }}>■</b> 红区赚钱
            </span>
            <span>{showHoldDiv ? '虚线 = 漏卖死拿' : '每日盈亏带'}</span>
          </div>
        </div>
      </PhoneShell>

      {/* Center Phone: Plan B (Monthly 5,000 DCA x 20 = 100k) with Live Daily PnL Curve */}
      <PhoneShell
        left={phoneTheme.dualPhoneRight.left}
        top={phoneTheme.dualPhoneRight.top}
        width={phoneTheme.dualPhoneRight.width}
        height={phoneTheme.dualPhoneRight.height}
        timeStr="09:30"
        opacity={Math.max(0.18, phoneBPop)}
        translateY={(1 - phoneBPop) * 24}
      >
        <div style={{ padding: '4px 22px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 25, fontWeight: 900, color: phoneTheme.inkOnScreen }}>实时收益曲线</span>
          <span style={{ fontSize: 19, fontWeight: 800, padding: '3px 12px', borderRadius: 8, backgroundColor: '#FEECEE', color: '#C82333' }}>
            月定投 1万 × 10期
          </span>
        </div>

        {/* Live Daily PnL Account Card */}
        <div style={{ margin: '10px 16px', padding: '16px 20px', borderRadius: 20, backgroundColor: phoneTheme.cardBg, boxShadow: '0 4px 14px rgba(15,23,42,0.06)', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, color: '#64748B', fontWeight: 700 }}>
            <span>每月24日定投 ¥10,000</span>
            <span style={{ fontFamily: fonts.mono, color: inHoldReadout ? '#475569' : '#64748B' }}>
              {inHoldReadout ? `死拿 ${liveDca.date.slice(2).replaceAll('-', '.')}` : liveDca.date.replaceAll('-', '.')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
            <div style={{ fontSize: 50, fontWeight: 900, lineHeight: 1, color: liveDca.pnl >= 0 ? phoneTheme.upOnLight : phoneTheme.downOnLight }}>
              {fmtSigned(liveDca.pnl)}
            </div>
            <div style={{ fontFamily: fonts.mono, fontSize: 22, fontWeight: 900, color: liveDca.pnl >= 0 ? phoneTheme.upOnLight : phoneTheme.downOnLight }}>
              {liveDca.pnl >= 0 ? '+' : '−'}
              {(Math.abs(liveDca.pnl) / 1000).toFixed(1)}%
            </div>
          </div>
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${phoneTheme.dividerOnScreen}`, display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: '#64748B' }}>
            {inHoldReadout ? (
              <>
                <span>
                  跟卖 <b style={{ color: phoneTheme.upOnLight }}>+¥{fmt(btDca.profitYuan)}</b>
                </span>
                <span>
                  死拿少赚 <b style={{ color: '#475569' }}>−¥{fmt(lostProfit)}</b>
                </span>
              </>
            ) : (
              <>
                <span>
                  最深 <b style={{ color: phoneTheme.downOnLight }}>−¥{fmt(Math.abs(btDca.worstPnlYuan))}</b>
                </span>
                <span style={{ color: streakGlow > 0.3 ? '#C82333' : '#64748B' }}>连绿 {btDca.maxConsecUnderwaterDays} 天</span>
              </>
            )}
          </div>
        </div>

        {/* Live Daily Profit Curve Card */}
        <div style={{ margin: '0 16px 14px', padding: '14px 10px 12px', borderRadius: 20, backgroundColor: phoneTheme.cardBg, boxShadow: '0 4px 14px rgba(15,23,42,0.05)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px 4px', fontSize: 18, fontWeight: 800, color: '#475569' }}>
            <span>{inFullCycle ? '3年实时累计盈亏（元）' : '首年每日实时盈亏（元）'}</span>
            <span style={{ color: '#D97706' }}>● 每次定投 1万</span>
          </div>
          <ProfitCurveChart
            idPrefix="phone-b"
            series={inFullCycle ? btDca.dailyPnl : yrDca}
            visibleFloat={inFullCycle ? visFullFollow : visYrDca}
            holdSeries={showHoldDiv ? btDcaHold.dailyPnl : undefined}
            holdVisibleFloat={showHoldDiv ? visFullHold : 0}
            buyDates={dcaBuyDates}
            minVal={inFullCycle ? -12000 : -11000}
            maxVal={inFullCycle ? 58000 : 25000}
            yTicks={inFullCycle ? [-10000, 0, 20000, 40000, 55000] : [-10000, -5000, 0, 10000, 20000]}
            xTickDates={inFullCycle ? ['2023-10-24', '2024-10-08', '2025-10-09', '2026-12-01'] : ['2023-10-24', '2024-02-06', '2024-06-03', '2024-10-24']}
            worstPin={{ date: btDca.worstDate, pnl: btDca.worstPnlYuan, label: '最深 -7,357' }}
            streakRange={btDca.maxConsecUnderwaterRange}
            streakStrength={inFullCycle ? streakGlow : yrStreakGlow}
            width={406}
            height={366}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 10px 0', fontSize: 17, fontWeight: 700, color: '#64748B' }}>
            <span>{showHoldDiv ? '红线跟卖 · 灰虚线死拿' : '黄带 = 连绿 53 天'}</span>
            <span>不用猜底 · 总投 10 万</span>
          </div>
        </div>
      </PhoneShell>

      {/* Right Editorial Conclusion Panel */}
      <div style={{ position: 'absolute', left: 1150, top: 52, width: 694 }}>
        <div style={{ fontFamily: fonts.mono, fontSize: 25, color: phoneTheme.goldOnDark, letterSpacing: '0.6px', fontWeight: 800 }}>
          华泰柏瑞沪深300ETF (510300.SH) · 10 万实算
        </div>
        <div style={{ marginTop: 8, fontSize: 58, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-1px' }}>
          一把打满 vs <span style={{ color: phoneTheme.goldOnDark }}>月定投 1 万</span>
        </div>

        {/* Card ①: Buy Method (All-in vs Monthly 10,000 DCA) */}
        <div
          style={{
            marginTop: 26,
            padding: '22px 28px',
            borderRadius: 22,
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderLeft: '1.5px solid rgba(34,197,126,0.38)',
            borderRight: '1.5px solid rgba(34,197,126,0.38)',
            borderTop: '1.5px solid rgba(34,197,126,0.38)',
            borderBottom: '1.5px solid rgba(34,197,126,0.38)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, color: '#9BA6B8', fontWeight: 800 }}>
            <span style={{ whiteSpace: 'nowrap' }}>① 买法：不用猜底，浮亏更浅还多赚</span>
            <span style={{ color: phoneTheme.downOnDark, opacity: cutBadgePop, whiteSpace: 'nowrap' }}>最深少亏 {lossCutPct}%</span>
          </div>
          <div style={{ display: 'flex', gap: 28, marginTop: 16, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 24, color: '#94A3B8', fontWeight: 700 }}>一把打满 10 万</div>
              <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.05, color: phoneTheme.downOnDark, marginTop: 4 }}>
                −¥{fmt(Math.abs(btA.worstPnlYuan))}
              </div>
              <div style={{ fontSize: 21, color: '#94A3B8', marginTop: 6, whiteSpace: 'nowrap' }}>
                水下 {btA.underwaterDays} 天 · 连绿 {btA.maxConsecUnderwaterDays} 天
              </div>
            </div>
            <div style={{ width: 2, height: 118, backgroundColor: 'rgba(255,255,255,0.12)' }} />
            <div style={{ flex: 1, opacity: Math.max(0.2, phoneBPop) }}>
              <div style={{ fontSize: 24, color: '#94A3B8', fontWeight: 700 }}>每月定投 1 万 × 10期</div>
              <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.05, color: phoneTheme.downSoftOnDark, marginTop: 4 }}>
                −¥{fmt(Math.abs(btDca.worstPnlYuan))}
              </div>
              <div
                style={{
                  fontSize: 21,
                  color: streakGlow > 0.3 ? phoneTheme.goldOnDark : '#94A3B8',
                  fontWeight: streakGlow > 0.3 ? 800 : 600,
                  marginTop: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                水下 {btDca.underwaterDays} 天 · 连绿 {btDca.maxConsecUnderwaterDays} 天
              </div>
            </div>
          </div>
        </div>

        {/* Card ②: Sell Method (DCA Follow-Sell vs Blind Hold) */}
        <div
          style={{
            marginTop: 20,
            padding: '22px 28px',
            borderRadius: 22,
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderLeft: '1.5px solid rgba(255,77,79,0.38)',
            borderRight: '1.5px solid rgba(255,77,79,0.38)',
            borderTop: '1.5px solid rgba(255,77,79,0.38)',
            borderBottom: '1.5px solid rgba(255,77,79,0.38)',
            opacity: sellCardPop,
            transform: `translateY(${(1 - sellCardPop) * 20}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, color: '#9BA6B8', fontWeight: 800 }}>
            <span style={{ whiteSpace: 'nowrap' }}>② 卖法：定投 10 万落差</span>
            <span style={{ color: '#CBD5E1', opacity: lostBadgePop, whiteSpace: 'nowrap' }}>
              少赚 ¥{fmt(lostProfit)}（丢 {lostProfitPct}% 利润）
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 16 }}>
            <div>
              <div style={{ fontSize: 23, color: '#94A3B8', fontWeight: 700 }}>26.01 / 06 跟着卖（+49.4%）</div>
              <div style={{ fontSize: 58, fontWeight: 900, marginTop: 4, color: phoneTheme.upOnDark }}>
                ¥{fmt(sellValCount)}
              </div>
            </div>
            <div style={{ textAlign: 'right', opacity: holdPop }}>
              <div style={{ fontSize: 23, color: '#94A3B8', fontWeight: 700 }}>漏卖死拿到 26.12（−22.2%）</div>
              <div style={{ fontSize: 58, fontWeight: 900, color: '#CBD5E1', marginTop: 4 }}>¥{fmt(holdValCount)}</div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 18, fontSize: 23, color: '#8392A5', fontWeight: 600, lineHeight: 1.45 }}>
          口径：510300.SH 前复权含分红、不含佣金 · 每月24日定投 ¥10,000 × 10 期 = ¥100,000（截至 2026-12-01）
        </div>
      </div>
    </AbsoluteFill>
  )
}
