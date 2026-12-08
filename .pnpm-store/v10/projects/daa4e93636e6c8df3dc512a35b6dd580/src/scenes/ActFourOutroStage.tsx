import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { fonts, motion, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { ProfitCurveChart } from '../components/ProfitCurveChart'
import { etf510300Data } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

interface ActFourOutroStageProps {
  globalFrame: number
  schedule: FullSchedule
}

export const ActFourOutroStage: React.FC<ActFourOutroStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule
  const btPyr = etf510300Data.backtests.pyramid235FollowSell
  const btPyrHold = etf510300Data.backtests.pyramid235HoldDec01
  const pyrBuyDates = btPyr.trades.buys.map(b => b.date)

  // Smooth S07 -> S08 flip centered after fS08Start so Seg-S07->S08 seam stays pixel-identical
  const s08Blend = interpolate(frame, [cues.fS08Start + 2, cues.fS08Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opS07 = interpolate(s08Blend, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const opS08 = interpolate(s08Blend, [0.4, 0.95], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

  // S07 word-locked reveals
  const buyCheck = spring({ frame: frame - cues.fBuySignal, fps, config: motion.popSpring })
  const sellCheck = spring({ frame: frame - cues.fSellSignal, fps, config: motion.popSpring })

  // S08 word-locked reveals
  const nowRedPop = spring({ frame: frame - cues.fNowRed, fps, config: motion.popSpring })
  const hookPop = spring({ frame: frame - cues.fWillFollow, fps, config: motion.popSpring })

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
      {/* Subtle warm ambient glow returning on S08 */}
      <div
        style={{
          position: 'absolute',
          left: -140,
          top: -160,
          width: 1100,
          height: 1100,
          background: `radial-gradient(circle, rgba(229,56,59,${0.18 * opS08}) 0%, rgba(229,56,59,0) 62%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Left Single Phone: S07 Checklist -> S08 Mirror Callback (Just Flipped Red + Green Calendar) */}
      <PhoneShell
        left={phoneTheme.singlePhone.left}
        top={phoneTheme.singlePhone.top}
        width={phoneTheme.singlePhone.width}
        height={phoneTheme.singlePhone.height}
        timeStr="15:00"
      >
        <div style={{ position: 'relative', flex: 1 }}>
          {/* S07 Phone Screen: Two Public Signals Memo */}
          {opS07 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: opS07,
                padding: '10px 18px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 6px' }}>
                <span style={{ fontSize: 26, fontWeight: 900, color: phoneTheme.inkOnScreen }}>公开信号备忘</span>
                <span
                  style={{
                    fontSize: 19,
                    fontWeight: 800,
                    backgroundColor: '#E2E8F0',
                    color: '#334155',
                    padding: '3px 12px',
                    borderRadius: 8,
                  }}
                >
                  公开可查
                </span>
              </div>

              {/* Buy Signal Memo Card */}
              <div
                style={{
                  flex: 1,
                  padding: '22px 22px',
                  borderRadius: 22,
                  backgroundColor: phoneTheme.cardBg,
                  boxShadow: '0 4px 16px rgba(15,23,42,0.06)',
                  borderTop: `6px solid ${phoneTheme.upOnLight}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: Math.max(0.25, buyCheck),
                  transform: `translateY(${(1 - buyCheck) * 14}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 22, fontWeight: 900, color: phoneTheme.upOnLight }}>信号 ① · 买点</span>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: phoneTheme.upOnLight,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 20,
                      fontWeight: 900,
                    }}
                  >
                    ✓
                  </span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: phoneTheme.inkOnScreen, lineHeight: 1.25 }}>
                  恐慌官宣 + 宽基放量
                </div>
                <div style={{ fontSize: 21, color: '#475569', fontWeight: 700, lineHeight: 1.45 }}>
                  汇金公告增持或高层稳市定调
                  <br />
                  核心宽基 ETF 放量净申购
                </div>
                <div
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    backgroundColor: '#FEECEE',
                    color: '#C82333',
                    fontFamily: fonts.mono,
                    fontSize: 19,
                    fontWeight: 800,
                  }}
                >
                  23.10 · 24.02 · 25.04 · 26.11
                </div>
              </div>

              {/* Sell Signal Memo Card */}
              <div
                style={{
                  flex: 1,
                  padding: '22px 22px',
                  borderRadius: 22,
                  backgroundColor: phoneTheme.cardBg,
                  boxShadow: '0 4px 16px rgba(15,23,42,0.06)',
                  borderTop: `6px solid ${phoneTheme.downOnLight}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: Math.max(0.25, sellCheck),
                  transform: `translateY(${(1 - sellCheck) * 14}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 22, fontWeight: 900, color: phoneTheme.downOnLight }}>信号 ② · 卖点</span>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: phoneTheme.downOnLight,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 20,
                      fontWeight: 900,
                    }}
                  >
                    ✓
                  </span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: phoneTheme.inkOnScreen, lineHeight: 1.25 }}>
                  高位赎回 + 跌穿底仓
                </div>
                <div style={{ fontSize: 21, color: '#475569', fontWeight: 700, lineHeight: 1.45 }}>
                  零卖出公告但高位持续净流出
                  <br />
                  重仓宽基总份额跌穿年报底仓
                </div>
                <div
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    backgroundColor: '#E2F7EE',
                    color: '#0F7A4D',
                    fontFamily: fonts.mono,
                    fontSize: 19,
                    fontWeight: 800,
                  }}
                >
                  26.01 −7,382亿 · H1 −1.5万亿
                </div>
              </div>
            </div>
          ) : null}

          {/* S08 Phone Screen: Mirror Callback (Act I Just Flipped Red + Act III Green Calendar) */}
          {opS08 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: opS08,
                padding: '6px 16px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* Top Callback Pill echoing S02 */}
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 18,
                  backgroundColor: '#171A21',
                  color: '#FFFFFF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 18, color: '#9BA6B8' }}>11.27 国家队本轮新仓</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: phoneTheme.upOnDark, marginTop: 2 }}>
                    +10.1亿 · 才刚翻红
                  </div>
                </div>
                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: 8,
                    backgroundColor: 'rgba(255,77,79,0.22)',
                    color: '#FCA5A5',
                    fontFamily: fonts.mono,
                    fontSize: 20,
                    fontWeight: 800,
                  }}
                >
                  +0.18%
                </span>
              </div>

              {/* Mirror Curve Card echoing S05-S06 */}
              <div
                style={{
                  padding: '16px 14px 12px',
                  borderRadius: 20,
                  backgroundColor: phoneTheme.cardBg,
                  boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 6px' }}>
                  <span style={{ fontSize: 22, fontWeight: 900, color: phoneTheme.inkOnScreen }}>2-3-5 实时收益曲线</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: phoneTheme.downOnLight }}>首年水下 51 天</span>
                </div>
                <ProfitCurveChart
                  idPrefix="outro-pyr"
                  series={btPyr.dailyPnl}
                  visibleFloat={btPyr.dailyPnl.length}
                  holdSeries={btPyrHold.dailyPnl}
                  holdVisibleFloat={btPyrHold.dailyPnl.length}
                  buyDates={pyrBuyDates}
                  minVal={-12000}
                  maxVal={70000}
                  yTicks={[-10000, 0, 20000, 40000, 65000]}
                  xTickDates={['2023-10-24', '2024-10-08', '2025-10-09', '2026-12-01']}
                  worstPin={{ date: btPyr.worstDate, pnl: btPyr.worstPnlYuan, label: '最深 -2,802' }}
                  streakRange={btPyr.maxConsecUnderwaterRange}
                  streakStrength={0.85}
                  width={436}
                  height={480}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 6px', fontSize: 17, fontWeight: 700, color: '#64748B' }}>
                  <span>
                    跟卖 <b style={{ color: phoneTheme.upOnLight }}>¥159,261</b>
                  </span>
                  <span>黄带 = 连绿 24 天 · 拿满 32 月</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </PhoneShell>

      {/* Right Stage S07: Two Public Signals */}
      {opS07 > 0.01 ? (
        <div style={{ position: 'absolute', left: 756, top: 82, width: 1030, opacity: opS07 }}>
          <div style={{ fontFamily: fonts.mono, fontSize: 26, color: phoneTheme.goldOnDark, fontWeight: 800 }}>
            ACT IV · 普通人能自己查到的两条锚点
          </div>
          <div style={{ marginTop: 10, fontSize: 78, fontWeight: 900, lineHeight: 1.08, letterSpacing: '-2px' }}>
            不用猜点位，<span style={{ color: phoneTheme.goldOnDark }}>盯两条公开信号</span>
          </div>

          <div style={{ marginTop: 42, display: 'flex', flexDirection: 'column', gap: 26, width: 980 }}>
            <div
              style={{
                padding: '30px 36px',
                borderRadius: 24,
                backgroundColor: 'rgba(229,56,59,0.12)',
                borderLeft: `8px solid ${phoneTheme.upOnDark}`,
                borderTop: '1.5px solid rgba(255,77,79,0.34)',
                borderRight: '1.5px solid rgba(255,77,79,0.34)',
                borderBottom: '1.5px solid rgba(255,77,79,0.34)',
                opacity: Math.max(0.22, buyCheck),
                transform: `translateY(${(1 - buyCheck) * 20}px)`,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#FCA5A5' }}>信号 ① · 看买点（明牌敲锣）</div>
              <div style={{ marginTop: 10, fontSize: 52, fontWeight: 900, color: '#FFFFFF' }}>
                恐慌官宣 + 宽基放量增份额
              </div>
            </div>

            <div
              style={{
                padding: '30px 36px',
                borderRadius: 24,
                backgroundColor: 'rgba(34,197,126,0.10)',
                borderLeft: `8px solid ${phoneTheme.downOnDark}`,
                borderTop: '1.5px solid rgba(34,197,126,0.34)',
                borderRight: '1.5px solid rgba(34,197,126,0.34)',
                borderBottom: '1.5px solid rgba(34,197,126,0.34)',
                opacity: Math.max(0.22, sellCheck),
                transform: `translateY(${(1 - sellCheck) * 20}px)`,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#86EFAC' }}>信号 ② · 看卖点（零公告隐身）</div>
              <div style={{ marginTop: 10, fontSize: 52, fontWeight: 900, color: '#FFFFFF' }}>
                高位持续赎回 + 份额跌穿底仓
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Right Stage S08: Mirror Closing Thesis & Interactive Comment Hook */}
      {opS08 > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 756,
            top: 84,
            width: 1030,
            height: 836,
            opacity: opS08,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontFamily: fonts.mono, fontSize: 26, color: phoneTheme.goldOnDark, fontWeight: 800 }}>
              FINALE · 这轮刚翻红，剧本还在演
            </div>
            <div
              style={{
                marginTop: 16,
                fontSize: 84,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: '-2px',
                color: '#FFFFFF',
                opacity: Math.max(0.25, nowRedPop),
                transform: `translateY(${(1 - nowRedPop) * 18}px)`,
              }}
            >
              盯紧<span style={{ color: phoneTheme.goldOnDark }}>公开份额</span>，
              <br />
              挂好 <span style={{ color: phoneTheme.downOnDark }}>2-3-5 条件单</span>
            </div>
          </div>

          {/* Comment Engagement Box */}
          <div
            style={{
              padding: '32px 38px',
              borderRadius: 26,
              backgroundColor: 'rgba(229,56,59,0.16)',
              borderLeft: `8px solid ${phoneTheme.upOnDark}`,
              borderTop: `2px solid ${phoneTheme.goldOnDark}`,
              borderRight: `2px solid ${phoneTheme.goldOnDark}`,
              borderBottom: `2px solid ${phoneTheme.goldOnDark}`,
              opacity: hookPop,
              transform: `scale(${0.94 + hookPop * 0.06})`,
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
              挂好 2-3-5 条件单，
              <br />
              你敢熬过绿灯拿两三年吗？
            </div>
            <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 26, color: '#CBD5E1', fontWeight: 700 }}>把你的仓位节奏打在评论区</span>
              <span
                style={{
                  backgroundColor: phoneTheme.goldOnDark,
                  color: '#0E1015',
                  padding: '10px 28px',
                  borderRadius: 12,
                  fontSize: 30,
                  fontWeight: 900,
                }}
              >
                评论区聊聊 →
              </span>
            </div>
          </div>

          {/* Compliance Footer (strictly above bottom subtitle bar) */}
          <div style={{ fontSize: 25, fontWeight: 600, color: '#8B9BB0', lineHeight: 1.45 }}>
            历史复盘与公开口径估算，不构成投资建议 · 510300.SH 前复权含分红、不含佣金 · 2-3-5 盘中触价条件单（截至 2026-12-01）
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
