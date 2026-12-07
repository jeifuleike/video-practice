import React from 'react'
import { AbsoluteFill } from 'remotion'
import { fonts, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { ProfitCurveChart } from '../components/ProfitCurveChart'
import { etf510300Data } from '../data/marketData'

const btA = etf510300Data.backtests.allInFollowSell
const btPyr = etf510300Data.backtests.pyramid235FollowSell
const btPyrHold = etf510300Data.backtests.pyramid235HoldDec01
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const lossCutPct = Math.round((1 - Math.abs(btPyr.worstPnlYuan) / Math.abs(btA.worstPnlYuan)) * 100)
const extraProfit = btPyr.profitYuan - btA.profitYuan
const pyrBuyDates = btPyr.trades.buys.map(b => b.date)

export const Cover16x9: React.FC = () => (
  <AbsoluteFill
    style={{
      width: 1920,
      height: 1080,
      background: phoneTheme.stageGradient,
      fontFamily: fonts.sans,
      fontVariantNumeric: 'tabular-nums',
      overflow: 'hidden',
      color: '#FFFFFF',
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: -120,
        top: -120,
        width: 1100,
        height: 1100,
        background: 'radial-gradient(circle, rgba(229,56,59,0.22) 0%, rgba(229,56,59,0) 64%)',
      }}
    />

    {/* Left Phone Visual Anchor: 2-3-5 Pyramid Real-Time Profit Curve */}
    <PhoneShell left={106} top={64} width={520} height={952} timeStr="15:00">
      <div style={{ padding: '8px 22px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <span style={{ fontSize: 25, fontWeight: 900, color: phoneTheme.inkOnScreen }}>510300.SH 收益曲线</span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 800,
            padding: '3px 10px',
            borderRadius: 8,
            backgroundColor: '#FEECEE',
            color: '#C82333',
          }}
        >
          2-3-5 条件单
        </span>
      </div>
      <div
        style={{
          margin: '8px 18px',
          padding: '16px 20px',
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, color: '#64748B', fontWeight: 700 }}>
          <span>一把打满 vs 2-3-5 最深浮亏</span>
          <span style={{ color: '#0F7A4D', fontWeight: 900 }}>少亏 {lossCutPct}%</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
          <span style={{ fontSize: 44, fontWeight: 900, color: phoneTheme.downOnLight }}>−¥{fmt(Math.abs(btA.worstPnlYuan))}</span>
          <span style={{ fontSize: 22, color: '#94A3B8', fontWeight: 800 }}>vs</span>
          <span style={{ fontSize: 44, fontWeight: 900, color: '#0F7A4D' }}>−¥{fmt(Math.abs(btPyr.worstPnlYuan))}</span>
        </div>
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: `1px solid ${phoneTheme.dividerOnScreen}`,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 18,
            fontWeight: 700,
            color: '#64748B',
          }}
        >
          <span>
            跟卖 <b style={{ color: phoneTheme.upOnLight }}>¥{fmt(btPyr.endValYuan)}</b>
          </span>
          <span>
            较打满 <b style={{ color: phoneTheme.upOnLight }}>+¥{fmt(extraProfit)}</b>
          </span>
        </div>
      </div>
      <div
        style={{
          margin: '4px 18px 14px',
          padding: '14px 10px 10px',
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          boxShadow: '0 4px 14px rgba(15,23,42,0.05)',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px', fontSize: 17, fontWeight: 800, color: '#475569' }}>
          <span>3年实盘盈亏 · 10万本金</span>
          <span style={{ color: '#A37416' }}>┅ ¥0 回本线</span>
        </div>
        <ProfitCurveChart
          idPrefix="cover-pyr"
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
          width={436}
          height={430}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px', fontSize: 17, fontWeight: 700, color: '#64748B' }}>
          <span>红虚线 = 跟着卖</span>
          <span>灰虚线 = 漏卖死拿</span>
        </div>
      </div>
    </PhoneShell>

    {/* Right Bold Headline & Real Data Contrasts */}
    <div
      style={{
        position: 'absolute',
        left: 696,
        top: 86,
        right: 90,
        bottom: 86,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            backgroundColor: phoneTheme.upOnLight,
            color: '#FFFFFF',
            padding: '10px 26px',
            borderRadius: 12,
            fontSize: 34,
            fontWeight: 900,
          }}
        >
          国家队 3 年买卖点复盘
        </span>
        <span style={{ fontFamily: fonts.mono, fontSize: 30, fontWeight: 800, color: phoneTheme.goldOnDark }}>
          2023.10 — 2026.12
        </span>
      </div>

      <div>
        <div style={{ fontSize: 126, fontWeight: 900, lineHeight: 1.08, letterSpacing: '-3px', color: '#FFFFFF' }}>
          连国家队都会<span style={{ color: phoneTheme.downOnDark }}>被套</span>？
        </div>
        <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.15, marginTop: 18, color: phoneTheme.goldOnDark, whiteSpace: 'nowrap' }}>
          2-3-5 条件单 · 少亏69% 多赚1万+
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24 }}>
        <div
          style={{
            flex: 1,
            padding: '24px 28px',
            borderRadius: 22,
            backgroundColor: 'rgba(229,56,59,0.16)',
            borderTop: `8px solid ${phoneTheme.upOnDark}`,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: '#FCA5A5' }}>2-3-5 条件单 + 跟着卖</div>
          <div style={{ fontSize: 72, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>¥{fmt(btPyr.endValYuan)}</div>
        </div>
        <div
          style={{
            flex: 1,
            padding: '24px 28px',
            borderRadius: 22,
            backgroundColor: 'rgba(255,255,255,0.06)',
            borderTop: `8px solid ${phoneTheme.silentInk}`,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: '#CBD5E1' }}>漏看卖点死拿</div>
          <div style={{ fontSize: 72, fontWeight: 900, color: '#CBD5E1', marginTop: 8 }}>¥{fmt(btPyrHold.endValYuan)}</div>
        </div>
      </div>

      <div
        style={{
          padding: '22px 32px',
          borderRadius: 18,
          backgroundColor: 'rgba(255,255,255,0.05)',
          borderLeft: `6px solid ${phoneTheme.goldOnDark}`,
          fontSize: 38,
          fontWeight: 900,
          color: '#F8FAFC',
        }}
      >
        买时连弹公告推送 · 卖时 <span style={{ color: phoneTheme.goldOnDark }}>0 条推送</span>
      </div>
    </div>
  </AbsoluteFill>
)

export const Cover3x4: React.FC = () => (
  <AbsoluteFill
    style={{
      width: 1080,
      height: 1440,
      background: phoneTheme.stageGradient,
      fontFamily: fonts.sans,
      fontVariantNumeric: 'tabular-nums',
      padding: '74px 66px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      color: '#FFFFFF',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span
        style={{
          backgroundColor: phoneTheme.upOnLight,
          color: '#FFFFFF',
          padding: '10px 26px',
          borderRadius: 12,
          fontSize: 36,
          fontWeight: 900,
        }}
      >
        国家队 3 年真实账本
      </span>
      <span style={{ fontFamily: fonts.mono, fontSize: 30, fontWeight: 800, color: phoneTheme.goldOnDark }}>510300.SH</span>
    </div>

    <div>
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-2px' }}>
        连国家队
        <br />
        都会<span style={{ color: phoneTheme.downOnDark }}>被套</span>？
      </div>
      <div style={{ fontSize: 54, fontWeight: 900, color: phoneTheme.goldOnDark, marginTop: 22, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
        2-3-5 条件单：少亏69% 多赚1万+
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div
        style={{
          padding: '28px 34px',
          borderRadius: 24,
          backgroundColor: 'rgba(34,197,126,0.14)',
          borderLeft: `10px solid ${phoneTheme.downOnDark}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <span style={{ fontSize: 36, fontWeight: 900, whiteSpace: 'nowrap' }}>打满 vs 2-3-5 水下</span>
        <span style={{ fontSize: 66, fontWeight: 900, color: phoneTheme.downOnDark, whiteSpace: 'nowrap' }}>
          {btA.underwaterDays} vs {btPyr.underwaterDays}天
        </span>
      </div>
      <div
        style={{
          padding: '28px 34px',
          borderRadius: 24,
          backgroundColor: 'rgba(229,56,59,0.16)',
          borderLeft: `10px solid ${phoneTheme.upOnDark}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <span style={{ fontSize: 36, fontWeight: 900, whiteSpace: 'nowrap' }}>跟着卖 vs 死拿</span>
        <span style={{ fontSize: 60, fontWeight: 900, color: phoneTheme.goldOnDark, whiteSpace: 'nowrap' }}>15.9万 vs 13.6万</span>
      </div>
    </div>

    <div
      style={{
        padding: '28px 34px',
        borderRadius: 20,
        backgroundColor: '#F3F5F8',
        color: '#11161E',
        fontSize: 44,
        fontWeight: 900,
        textAlign: 'center',
      }}
    >
      买时连弹推送 · 卖时 <span style={{ color: phoneTheme.upOnLight }}>0 条推送</span>
    </div>
  </AbsoluteFill>
)
