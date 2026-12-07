import React from 'react'
import { AbsoluteFill } from 'remotion'
import { fonts, phoneTheme } from '../../../tokens'
import { PhoneShell } from '../components/PhoneShell'
import { PnlCalendar } from '../components/PnlCalendar'
import { etf510300Data } from '../data/marketData'

const btA = etf510300Data.backtests.allInFollowSell
const btB = etf510300Data.backtests.tranchesFollowSell
const btBHold = etf510300Data.backtests.tranchesHoldDec01
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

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

    {/* Left Phone Visual Anchor */}
    <PhoneShell left={110} top={68} width={510} height={944} timeStr="15:00">
      <div style={{ padding: '10px 22px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 26, fontWeight: 900, color: phoneTheme.inkOnScreen }}>510300.SH 收益日历</span>
        <span
          style={{
            fontSize: 19,
            fontWeight: 800,
            padding: '3px 10px',
            borderRadius: 8,
            backgroundColor: '#FEECEE',
            color: '#C82333',
          }}
        >
          10万实算
        </span>
      </div>
      <div
        style={{
          margin: '8px 18px',
          padding: '18px 22px',
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
        }}
      >
        <div style={{ fontSize: 20, color: '#64748B', fontWeight: 700 }}>一把打满 vs 分三笔买 · 最深浮亏</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
          <span style={{ fontSize: 46, fontWeight: 900, color: phoneTheme.downOnLight }}>−¥{fmt(Math.abs(btA.worstPnlYuan))}</span>
          <span style={{ fontSize: 24, color: '#94A3B8', fontWeight: 800 }}>vs</span>
          <span style={{ fontSize: 46, fontWeight: 900, color: '#0F7A4D' }}>−¥{fmt(Math.abs(btB.worstPnlYuan))}</span>
        </div>
      </div>
      <div style={{ margin: '6px 18px 0', padding: '16px 0 14px', borderRadius: 20, backgroundColor: '#FFFFFF' }}>
        <PnlCalendar dailyPnl={btA.dailyPnl} revealMonths={12} />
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
        <div style={{ fontSize: 82, fontWeight: 900, lineHeight: 1.15, marginTop: 16, color: phoneTheme.goldOnDark }}>
          10万实算它三年买卖点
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
          <div style={{ fontSize: 28, fontWeight: 800, color: '#FCA5A5' }}>分三笔买 + 跟着卖</div>
          <div style={{ fontSize: 72, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>¥{fmt(btB.endValYuan)}</div>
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
          <div style={{ fontSize: 72, fontWeight: 900, color: '#CBD5E1', marginTop: 8 }}>¥{fmt(btBHold.endValYuan)}</div>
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
      <div style={{ fontSize: 66, fontWeight: 900, color: phoneTheme.goldOnDark, marginTop: 22, lineHeight: 1.2 }}>
        10万复盘它三年买卖点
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
        <span style={{ fontSize: 38, fontWeight: 900 }}>打满 vs 分仓绿几天</span>
        <span style={{ fontSize: 72, fontWeight: 900, color: phoneTheme.downOnDark }}>
          {btA.underwaterDays} vs {btB.underwaterDays}天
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
        <span style={{ fontSize: 38, fontWeight: 900 }}>跟着卖 vs 死拿</span>
        <span style={{ fontSize: 68, fontWeight: 900, color: phoneTheme.goldOnDark }}>14.7万 vs 12.6万</span>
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
