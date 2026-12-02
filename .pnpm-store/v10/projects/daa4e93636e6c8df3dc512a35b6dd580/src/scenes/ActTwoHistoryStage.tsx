import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { accents, fields, fonts, motion } from '../../../tokens'
import { BriefingChart, type ChartBand, type ChartMarker } from '../components/BriefingChart'
import { NationalTeamHud } from '../components/NationalTeamHud'
import { historyCycleSeries, historyHoldingTrack } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

const FLIP_FRAMES = 12
const PANEL_SWAP_FRAMES = 10

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const pa = parseInt(hexA.slice(1), 16)
  const pb = parseInt(hexB.slice(1), 16)
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * c)
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * c)
  const b = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * c)
  return `rgb(${r}, ${g}, ${b})`
}

interface ActTwoHistoryStageProps {
  globalFrame: number
  schedule: FullSchedule
}

export const ActTwoHistoryStage: React.FC<ActTwoHistoryStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule

  // Smooth bone -> obsidian polarity flip inside Seg-S06 frames 0..12 while chart stays locked on 2025-12-31
  const darkBlend = interpolate(frame, [cues.fS06Start, cues.fS06Start + FLIP_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const lightBlend = 1 - darkBlend

  // Smooth right editorial panel transitions at S05 and S06 starts
  const pS05 = interpolate(frame, [cues.fS05Start, cues.fS05Start + PANEL_SWAP_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const pS06 = darkBlend

  const opS04 = interpolate(pS05, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const opS05 = Math.min(
    interpolate(pS05, [0.35, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(pS06, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  )
  const opS06 = interpolate(pS06, [0.35, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

  // Single continuous 3-year chart cursor strictly locked to voiceover (zero premature spoilers!)
  // Key indices in historyCycleSeries (len 661):
  // 11 = 2023-10-24 (Buy 1), 85 = 2024-02-06 (Buy 2), 301 = 2024-12-31 (1.05T)
  // 362 = 2025-04-07 (-7.05%), 363 = 2025-04-08 (Buy 3), 544 = 2025-12-31 (1.53T)
  // 560 = 2026-01-26 (Sell 1 -7382B), 654 = 2026-06-22 (5059 peak), 660 = 2026-06-30 (Sell 2 ~0.30T)
  const rawVis = interpolate(
    frame,
    [
      cues.fS04Start,
      cues.fBuy1Date,
      cues.fBuy2Date,
      cues.fPanicAct,
      cues.fTwoPublic,
      cues.fTrillionYearEnd,
      cues.fS05Start,
      cues.fCrash7Pct,
      cues.fQuasiFund,
      cues.fThreeRounds,
      cues.fPeak153T,
      cues.fS06Start + FLIP_FRAMES,
      cues.fSellStealth,
      cues.fOutflow15T,
      cues.fPierceBase,
    ],
    [12, 18, 86, 130, 215, 302, 302, 363, 366, 460, 545, 545, 561, 635, 661],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  )
  const visCount = Math.max(12, Math.min(661, Math.round(rawVis)))
  const curIdx = visCount - 1
  const curScale = historyHoldingTrack[curIdx]

  // Live National Team HUD anchored strictly to fact-sheet milestones
  const isSellPhase = frame >= cues.fSellStealth
  const hudTone: 'buy' | 'sell' | 'neutral' = isSellPhase ? 'sell' : curIdx < 120 ? 'neutral' : 'buy'
  // Shift phase labels at mid-transition (+6f) so Seg-S04->S05 and Seg-S05->S06 boundary frames stay pixel-identical
  const s05Mid = cues.fS05Start + 6
  const s06Mid = cues.fS06Start + 6
  const hudPeriod =
    frame < cues.fTwoPublic
      ? '2023.10–2024.02'
      : frame < s05Mid
        ? '2024年末 实报'
        : frame < cues.fPeak153T - 8
          ? '2025.04 买3亮牌'
          : frame < cues.fSellStealth
            ? '2025年末 峰仓'
            : frame < cues.fPierceBase - 8
              ? '2026.01 隐身减仓'
              : '2026上半年 落袋'
  const hudProfitLabel = isSellPhase
    ? '高位已落袋(估)'
    : curIdx < 120
      ? '抄底磨底期'
      : '持仓浮盈(估)'
  const hudProfitValue =
    curIdx < 120
      ? '浮亏 ~-4.9%'
      : frame < s05Mid
        ? '+16% · +1,400亿'
        : frame < cues.fPeak153T - 8
          ? '+14% · +1,600亿'
          : frame < cues.fSellStealth
            ? '+31% · +3,600亿'
            : frame < cues.fPierceBase - 8
              ? '单月 -7,382亿'
              : '~4,200亿'
  const hudPrefix = curScale >= 1.0 && !isSellPhase ? '' : '~'

  const hudPulse =
    frame >= cues.fTrillionYearEnd && frame < cues.fTrillionYearEnd + 18
      ? spring({ frame: frame - cues.fTrillionYearEnd, fps, config: motion.popSpring })
      : frame >= cues.fPeak153T && frame < cues.fPeak153T + 18
        ? spring({ frame: frame - cues.fPeak153T, fps, config: motion.popSpring })
        : frame >= cues.fPierceBase && frame < cues.fPierceBase + 18
          ? spring({ frame: frame - cues.fPierceBase, fps, config: motion.popSpring })
          : 0

  // Pop springs locked to voice words
  const buy1Pop = spring({ frame: frame - cues.fBuy1Date, fps, config: motion.popSpring })
  const buy2Pop = spring({ frame: frame - cues.fBuy2Date, fps, config: motion.popSpring })
  const trillionPop = spring({ frame: frame - cues.fTrillionYearEnd, fps, config: motion.popSpring })
  const crashPop = spring({ frame: frame - cues.fCrash7Pct, fps, config: motion.popSpring })
  const quasiPop = spring({ frame: frame - cues.fQuasiFund, fps, config: motion.popSpring })
  const peak153Pop = spring({ frame: frame - cues.fPeak153T, fps, config: motion.popSpring })
  const loudPop = spring({ frame: frame - cues.fBuyLoud, fps, config: motion.popSpring })
  const stealthPop = spring({ frame: frame - cues.fSellStealth, fps, config: motion.popSpring })
  const outflowPop = spring({ frame: frame - cues.fOutflow15T, fps, config: motion.popSpring })
  const piercePop = spring({ frame: frame - cues.fPierceBase, fps, config: motion.popSpring })

  // Markers strictly calibrated to fact-sheet.json prices with non-overlapping sky placement
  const markers: ChartMarker[] = [
    {
      id: 'h-buy1',
      date: '2023-10-24',
      value: 3481.76,
      kind: 'buy',
      tag: '买1 · 23.10',
      sub: frame < s05Mid ? '开盘 3482 · 公告买ETF' : undefined,
      offsetX: 6,
      offsetY: -190,
      anchor: 'start',
      progress: buy1Pop,
    },
    {
      id: 'h-buy2',
      date: '2024-02-06',
      value: 3311.69,
      kind: 'buy',
      tag: '买2 · 24.02',
      sub: frame < s05Mid ? '收 3312 · 扩大增持' : undefined,
      offsetX: 68,
      offsetY: -90,
      anchor: 'start',
      progress: buy2Pop,
    },
    {
      id: 'h-buy3',
      date: '2025-04-08',
      value: 3597.99,
      kind: 'buy',
      tag: '买3 · 25.04',
      sub: '暴跌7% · 类平准基金',
      offsetX: 18,
      offsetY: 54,
      anchor: 'start',
      progress: quasiPop,
    },
    {
      id: 'h-sell1',
      date: '2026-01-26',
      value: 4706.96,
      kind: 'sell',
      tag: '隐身卖1 · 26.01',
      sub: '零公告流出 7,382亿',
      offsetX: 84,
      offsetY: 150,
      anchor: 'end',
      progress: stealthPop,
    },
    {
      id: 'h-sell2',
      date: '2026-06-30',
      value: 4979.43,
      kind: 'sell',
      tag: '隐身卖2 · 26.06',
      sub: '抽走 1.5万亿卖穿底仓',
      offsetX: -72,
      offsetY: -16,
      anchor: 'end',
      progress: piercePop,
    },
  ]

  const bands: ChartBand[] = [
    {
      fromDate: '2025-04-02',
      toDate: '2025-04-14',
      color: 'rgba(217, 45, 32, 0.16)',
      borderColor: accents.brand,
      progress: crashPop,
    },
    {
      fromDate: '2026-01-15',
      toDate: '2026-06-30',
      color: 'rgba(56, 189, 248, 0.16)',
      borderColor: accents.sellOnDark,
      progress: Math.max(stealthPop, outflowPop),
    },
  ]

  const bgColor = lerpColor(fields.bone.ground, fields.obsidian.ground, darkBlend)
  const inkColor = lerpColor(fields.bone.ink, fields.obsidian.ink, darkBlend)
  const subInkColor = lerpColor(fields.bone.secondaryInk, fields.obsidian.secondaryInk, darkBlend)
  const dividerColor = darkBlend > 0.5 ? 'rgba(248,250,252,0.20)' : 'rgba(17,19,24,0.18)'
  const stageBorder = darkBlend > 0.5 ? 'rgba(248,250,252,0.18)' : 'rgba(17,19,24,0.18)'
  const activeStep = frame >= s06Mid ? 2 : frame >= s05Mid ? 1 : 0
  const steps = ['① 23–24 抄底', '② 25 冲顶1.53万亿', '③ 26 隐身卖穿']

  const chartProps = {
    series: historyCycleSeries,
    width: 1030,
    height: 750,
    minVal: 3000,
    maxVal: 5300,
    yTicks: [3200, 3800, 4400, 5000],
    xTickDates: ['2023-10-24', '2024-06-28', '2025-04-08', '2025-12-31', '2026-06-30'],
    xTickFormat: 'yy.mm' as const,
    drawProgress: 1,
    visibleCount: visCount,
    subPanelVisibleCount: visCount,
    bands,
    markers,
    subPanel: {
      kind: 'holding-area' as const,
      values: historyHoldingTrack,
      minVal: 0,
      maxVal: 1.75,
      height: 158,
      label: '国家队在市ETF底仓（万亿 · 公开年报+估算）',
      ticks: [
        { value: 0.3, label: '0.3' },
        { value: 1.05, label: '1.05' },
        { value: 1.53, label: '1.53' },
      ],
    },
  }

  return (
    <AbsoluteFill
      style={{
        width: 1920,
        height: 1080,
        backgroundColor: bgColor,
        fontFamily: fonts.sans,
        overflow: 'hidden',
      }}
    >
      {/* Header Strip */}
      <div style={{ padding: '26px 80px 0', boxSizing: 'border-box' }}>
        <div style={{ width: 950, height: 158, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: darkBlend > 0.5 ? accents.sellOnDark : accents.brand }}>
              ACT II
            </span>
            {steps.map((lbl, idx) => {
              const active = idx === activeStep
              return (
                <span
                  key={lbl}
                  style={{
                    fontSize: 28,
                    fontWeight: 900,
                    padding: '2px 10px',
                    backgroundColor: active
                      ? idx === 2
                        ? accents.sell
                        : accents.brand
                      : darkBlend > 0.5
                        ? 'rgba(255,255,255,0.08)'
                        : 'rgba(17,19,24,0.08)',
                    color: active ? '#FFFFFF' : subInkColor,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {lbl}
                </span>
              )
            })}
          </div>

          <div style={{ position: 'relative', height: 108, marginTop: 8, overflow: 'hidden' }}>
            {opS04 > 0.01 ? (
              <div style={{ position: 'absolute', inset: 0, opacity: opS04 }}>
                <div style={{ fontSize: 50, fontWeight: 900, color: inkColor, lineHeight: 1.1 }}>
                  专在最慌时出手 · 年底仓位<span style={{ color: accents.brand }}>破万亿</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: subInkColor, marginTop: 6 }}>
                  2023.10 与 2024.02 中央汇金两次公开公告增持宽基 ETF
                </div>
              </div>
            ) : null}
            {opS05 > 0.01 ? (
              <div style={{ position: 'absolute', inset: 0, opacity: opS05 }}>
                <div style={{ fontSize: 50, fontWeight: 900, color: inkColor, lineHeight: 1.1 }}>
                  暴跌 <span style={{ color: accents.brand }}>7%</span> 亮牌 · 底仓垒到{' '}
                  <span style={{ color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>1.53万亿</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: subInkColor, marginTop: 6 }}>
                  2025.04 首提「类平准基金」· 三轮明牌抄底全部公开
                </div>
              </div>
            ) : null}
            {opS06 > 0.01 ? (
              <div style={{ position: 'absolute', inset: 0, opacity: opS06 }}>
                <div style={{ fontSize: 50, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                  买时敲锣，卖时<span style={{ color: accents.sellOnDark }}>彻底隐身</span>！
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                  2026 上半年零公告抽走 <span style={{ color: accents.sellOnDark }}>1.5万亿</span> · 把底仓直接卖穿
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div style={{ height: 2, backgroundColor: dividerColor, marginTop: 10 }} />
      </div>

      {/* Main Two-Column Continuous Stage */}
      <div style={{ margin: '18px 80px 104px', height: 762, display: 'flex', gap: 36, alignItems: 'stretch' }}>
        {/* Left Single Continuous 3-Year Chart (crossfades light->dark smoothly at S06 without resetting a single bar!) */}
        <div
          style={{
            width: 1034,
            height: '100%',
            position: 'relative',
            borderLeft: `2px solid ${stageBorder}`,
            borderRight: `2px solid ${stageBorder}`,
            borderBottom: `2px solid ${stageBorder}`,
            borderTop: `6px solid ${darkBlend > 0.5 ? accents.sellOnDark : accents.brand}`,
            backgroundColor: darkBlend > 0.5 ? 'rgba(255,255,255,0.03)' : '#FFFFFF',
            overflow: 'hidden',
          }}
        >
          {lightBlend > 0.01 ? (
            <div style={{ position: 'absolute', inset: 0, opacity: lightBlend }}>
              <BriefingChart
                {...chartProps}
                dark={false}
                lineColor={fields.bone.ink}
                legend={[
                  { text: '沪深300（不复权）', color: fields.bone.ink },
                  { text: '下方：国家队ETF底仓规模', color: accents.brand },
                ]}
              />
            </div>
          ) : null}
          {darkBlend > 0.01 ? (
            <div style={{ position: 'absolute', inset: 0, opacity: darkBlend }}>
              <BriefingChart
                {...chartProps}
                dark={true}
                lineColor="#F8FAFC"
                legend={[
                  { text: '沪深300（不复权）', color: '#F8FAFC' },
                  { text: '下方：国家队ETF底仓规模', color: accents.sellOnDark },
                ]}
              />
            </div>
          ) : null}
        </div>

        {/* Right Editorial Panel (incremental per segment — zero repeated numbers!) */}
        <div style={{ flex: 1, position: 'relative' }}>
          {opS04 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: opS04,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${fields.bone.ink}`,
                  borderTop: `6px solid ${accents.brand}`,
                  padding: '22px 26px',
                  opacity: buy1Pop,
                  transform: `translateX(${(1 - buy1Pop) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
                  买1 · 2023-10-23 盘后公告
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, color: fields.bone.ink, marginTop: 10, lineHeight: 1.3 }}>
                  中央汇金公开买 ETF，并将继续增持
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
                  次日开盘跟进点位：3481.76
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${fields.bone.ink}`,
                  borderTop: `6px solid ${accents.brand}`,
                  padding: '22px 26px',
                  opacity: buy2Pop,
                  transform: `translateX(${(1 - buy2Pop) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
                  买2 · 2024-02-06 09:57 公告
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, color: fields.bone.ink, marginTop: 10, lineHeight: 1.3 }}>
                  微盘流动性踩踏见底，宣布扩围增持
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
                  当日收盘跟进点位：3311.69
                </div>
              </div>

              <div
                style={{
                  backgroundColor: fields.bone.ink,
                  color: '#FFFFFF',
                  padding: '22px 26px',
                  opacity: trillionPop,
                  transform: `translateY(${(1 - trillionPop) * 16}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 700, color: accents.highlight }}>
                  2024 年底公募年报实数（Wind）
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                  <span style={{ fontSize: 58, fontWeight: 900, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
                    1.05 万亿
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: accents.buyOnDark }}>底仓直接破万亿</span>
                </div>
              </div>
            </div>
          ) : null}

          {opS05 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: opS05,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${fields.bone.ink}`,
                  borderTop: `6px solid ${accents.brand}`,
                  padding: '22px 26px',
                  opacity: crashPop,
                  transform: `translateX(${(1 - crashPop) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
                  2025-04-07 · 关税冲击单日暴跌
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 10 }}>
                  <span style={{ fontSize: 64, fontWeight: 900, color: accents.brand, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    -7.05%
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: fields.bone.ink }}>沪深300收 3589</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: accents.brand,
                  color: '#FFFFFF',
                  padding: '24px 26px',
                  opacity: quasiPop,
                  transform: `scale(${0.94 + quasiPop * 0.06})`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>
                  买3 · 汇金首次明牌定位
                </div>
                <div style={{ fontSize: 44, fontWeight: 900, lineHeight: 1.2, marginTop: 8 }}>
                  发挥「类平准基金」作用
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'rgba(255,255,255,0.92)', marginTop: 10 }}>
                  次日开盘 3597.99 · 单季再扫超 2,000 亿
                </div>
              </div>

              <div
                style={{
                  backgroundColor: fields.bone.ink,
                  color: '#FFFFFF',
                  padding: '22px 26px',
                  opacity: peak153Pop,
                  transform: `translateY(${(1 - peak153Pop) * 16}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 700, color: accents.highlight }}>
                  2025 年末三轮明牌齐仓（Wind 实数）
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                  <span style={{ fontSize: 62, fontWeight: 900, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
                    1.53 万亿
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: accents.buyOnDark }}>浮盈 ~3,600亿</span>
                </div>
              </div>
            </div>
          ) : null}

          {opS06 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: opS06,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  opacity: Math.max(loudPop, stealthPop),
                  transform: `translateY(${(1 - Math.max(loudPop, stealthPop)) * 16}px)`,
                }}
              >
                <div
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    borderTop: `6px solid ${accents.buyOnDark}`,
                    padding: '18px 20px',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.buyOnDark }}>买时敲锣</div>
                  <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>三次公开官宣</div>
                </div>
                <div
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(56, 189, 248, 0.16)',
                    borderTop: `6px solid ${accents.sellOnDark}`,
                    padding: '18px 20px',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>卖时隐身</div>
                  <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>零卖出公告</div>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderTop: `6px solid ${accents.sellOnDark}`,
                  padding: '22px 26px',
                  opacity: outflowPop,
                  transform: `translateX(${(1 - outflowPop) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>
                  2026 上半年 · NIFD 14 只高占比 ETF
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 10 }}>
                  <span style={{ fontSize: 64, fontWeight: 900, color: accents.sellOnDark, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    -1.5 万亿
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>1月先流 7,382亿</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(2, 132, 199, 0.22)',
                  border: `2px solid ${accents.sellOnDark}`,
                  padding: '22px 26px',
                  opacity: piercePop,
                  transform: `translateY(${(1 - piercePop) * 16}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>
                  6月末头部 300ETF 份额直接卖穿底仓
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                  <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
                    1.53万亿 → <span style={{ color: accents.sellOnDark }}>~0.30万亿</span>
                  </span>
                  <span style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>仅剩 18%–21%</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <NationalTeamHud
        lightBlend={lightBlend}
        period={hudPeriod}
        scaleTrillion={curScale}
        scalePrefix={hudPrefix}
        scaleSuffix="万亿"
        profitLabel={hudProfitLabel}
        profitValue={hudProfitValue}
        tone={hudTone}
        pulse={hudPulse}
      />
    </AbsoluteFill>
  )
}
