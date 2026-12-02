import React from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { accents, fields, fonts, motion } from '../../../tokens'
import { BriefingChart, type ChartMarker } from '../components/BriefingChart'
import { NationalTeamHud } from '../components/NationalTeamHud'
import { Subtitles } from '../components/Subtitles'
import {
  fullPreIgnitionHoldingTrack,
  fullPreIgnitionSeries,
  round4AvgCosts,
  round4DailyFlows,
  round4Series,
  round4States,
} from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'
import { buildSampleSchedule, type SampleSchedule } from '../lib/sampleTimeline'

const ZOOM_FRAMES = 12
const PANEL_SWAP_FRAMES = 10

function smoothProgress(frame: number, centerFrame: number, spanFrames: number): number {
  const half = spanFrames / 2
  return interpolate(frame, [centerFrame - half, centerFrame + half], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
}

function outFade(p: number): number {
  return interpolate(p, [0, 0.38], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
}

function inFade(p: number): number {
  return interpolate(p, [0.3, 0.78], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
}

function formatPnlLine(pnlPct: number, pnlYi: number): string {
  const sign = pnlPct >= 0 ? '+' : ''
  const yiRound = Math.round(pnlYi)
  const yiSign = yiRound >= 0 ? '+' : ''
  return `${sign}${pnlPct.toFixed(1)}% · ${yiSign}${yiRound}亿`
}

export interface ActOneStageProps {
  globalFrame?: number
  scheduleOverride?: SampleSchedule | FullSchedule
  includeAudio?: boolean
  includeSubtitles?: boolean
}

export const ActOneStage: React.FC<ActOneStageProps> = ({
  globalFrame,
  scheduleOverride,
  includeAudio = true,
  includeSubtitles = true,
}) => {
  const current = useCurrentFrame()
  const frame = globalFrame ?? current
  const { fps } = useVideoConfig()
  const schedule = scheduleOverride ?? buildSampleSchedule()
  const { cues, s02StartFrame, s03StartFrame } = schedule
  const actOneEndFrame = 1125

  // Single optical zoom S01->S02; S02->S03 keeps the SAME 60-day K-line locked and swaps only the right editorial column
  const z1 = smoothProgress(frame, s02StartFrame, ZOOM_FRAMES)
  const pSwap = smoothProgress(frame, s03StartFrame, PANEL_SWAP_FRAMES)
  const activeLens = z1 >= 0.45 ? 1 : 0

  // Continuous float 60-day K-line cursor paced evenly for calm +0% narration (30fps sub-bar glide, locked at 57.0 across Seg-S02->S03 seam)
  const rawVisCount =
    frame < cues.fCandle417
      ? interpolate(
          frame,
          [s02StartFrame - 4, s02StartFrame + 6, cues.fDays57, cues.fAmount6759, cues.fLoss4, cues.fSpeed3x, s03StartFrame - 10],
          [4, 6, 16, 35, 49, 56, 57],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : frame < cues.fReversal
        ? 58
        : frame < cues.fThreeTimes - 48
          ? interpolate(frame, [cues.fReversal, cues.fReversal + 12], [58, 59], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : interpolate(frame, [cues.fThreeTimes - 48, cues.fThreeTimes - 36], [59, 60], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
  const round4VisibleFloat = Math.max(4, Math.min(60, rawVisCount))
  // 11-27 inflow bar glides up smoothly on "猛砸300亿", while 11-27 giant candle waits for "4.17%巨阳"
  const s03FlowLeadFloat = interpolate(frame, [cues.fVolume300 - 2, cues.fVolume300 + 8], [57, 58], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const round4SubVisibleFloat =
    frame >= cues.fVolume300 - 2 && round4VisibleFloat < 58 ? Math.max(round4VisibleFloat, s03FlowLeadFloat) : round4VisibleFloat
  const curIdx = Math.min(59, Math.max(0, Math.floor(round4VisibleFloat) - 1))
  const nextIdx = Math.min(59, curIdx + 1)
  const dayFrac = curIdx < 59 ? round4VisibleFloat - Math.floor(round4VisibleFloat) : 0

  // 11-27 giant candle climbs smoothly from open 3909.08 and pierces 4055.58 cost line right on "穿破"
  const s03CandleGrow = interpolate(frame, [cues.fCandle417 - 2, cues.fCandle417 + 62], [0.06, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // Smooth 30fps live National Team HUD & cost metrics interpolated continuously between adjacent trading days
  const curState = round4States[curIdx]
  const nextState = round4States[nextIdx]
  const curBar = round4Series[curIdx]
  const nextBar = round4Series[nextIdx]
  const liveAvgCost = curState.avgCost + (nextState.avgCost - curState.avgCost) * dayFrac
  const liveCostSumYi = curState.costSumYi + (nextState.costSumYi - curState.costSumYi) * dayFrac
  const liveHudScale = curState.hudScaleTrillion + (nextState.hudScaleTrillion - curState.hudScaleTrillion) * dayFrac
  const liveClose =
    curIdx === 57 && s03CandleGrow < 1
      ? curBar.open + (curBar.close - curBar.open) * s03CandleGrow
      : curBar.close + (nextBar.close - curBar.close) * dayFrac
  const livePnlPct = ((liveClose - liveAvgCost) / liveAvgCost) * 100
  const livePnlYi = liveCostSumYi * (livePnlPct / 100)
  const hasFlippedProfit = curIdx >= 57 && livePnlPct >= 0

  const s01HudScale = interpolate(frame, [0, cues.fStealthBand, cues.fBig8000 + 18], [0.76, 0.8, 1.01], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const hudScale = activeLens === 0 ? s01HudScale : liveHudScale
  const hudTone: 'buy' | 'sell' | 'neutral' =
    activeLens === 0 ? 'buy' : hasFlippedProfit ? 'buy' : curIdx <= 15 ? 'neutral' : 'sell'
  const hudPeriod =
    activeLens === 0
      ? '2026.09–11.26'
      : curIdx === 57
        ? hasFlippedProfit
          ? '2026-11-27 穿成本'
          : '2026-11-27 拉升中'
        : curIdx === 58
          ? '2026-11-30 反转'
          : curIdx === 59
            ? '2026-12-01 站稳'
            : `${curState.date} 护盘`
  const hudSuffix = activeLens === 0 ? '万亿' : curIdx >= 57 ? '万亿+' : '万亿'
  const hudProfitLabel =
    activeLens === 0
      ? '上轮已落袋(估)'
      : hasFlippedProfit
        ? '本轮新仓转盈(估)'
        : curIdx <= 15
          ? '本轮建仓初期'
          : '本轮新仓浮亏(估)'
  const hudProfitValue =
    activeLens === 0
      ? '~4,200亿'
      : curIdx <= 15
        ? '0.0% · 建仓中'
        : formatPnlLine(livePnlPct, livePnlYi)

  const fCostBreak = cues.fCandle417 + 58
  const hudPulse =
    frame >= cues.fReversal && frame < cues.fReversal + 18
      ? spring({ frame: frame - cues.fReversal, fps, config: motion.popSpring })
      : frame >= fCostBreak && frame < fCostBreak + 18
        ? spring({ frame: frame - fCostBreak, fps, config: motion.popSpring })
        : frame >= cues.fLoss4 && frame < cues.fLoss4 + 18
          ? spring({ frame: frame - cues.fLoss4, fps, config: motion.popSpring })
          : frame >= cues.fBig8000 && frame < cues.fBig8000 + 18
            ? spring({ frame: frame - cues.fBig8000, fps, config: motion.popSpring })
            : 0

  // Lens 1 (S01: 3-year panorama stopping strictly at 2026-11-26 — ZERO spoiler of 11-27!)
  const s01BandProg = interpolate(frame, [cues.fStealthBand - 6, cues.fStealthBand + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const s01Big8000Pop = spring({ frame: frame - cues.fBig8000, fps, config: motion.popSpring })
  const s01QuestionPop = spring({ frame: frame - cues.fQuestionSlam, fps, config: motion.popSpring })
  const s01BuyRowPop = spring({ frame: frame - cues.fReviewPreview, fps, config: motion.popSpring })
  const s01SellRowPop = spring({ frame: frame - cues.fContrastSlam, fps, config: motion.popSpring })
  const s01CurveDraw = interpolate(frame, [0, cues.fBig8000 + 10, s02StartFrame], [0.76, 0.995, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const s01Markers: ChartMarker[] = [
    {
      id: 's01-stealth-1126',
      date: '2026-11-26',
      value: 3900.55,
      kind: 'buy',
      tag: '跌回3900仍在买',
      sub: '持仓重回 ~1.01万亿',
      offsetX: -34,
      offsetY: 64,
      anchor: 'end',
      progress: s01Big8000Pop,
    },
  ]

  // Lens 2 (S02 + S03 unified 60-day K-line + gold weighted cost line + aligned daily flow bars)
  const s02AmountCount = interpolate(frame, [cues.fDays57, cues.fAmount6759 + 18], [800, 6759.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const s02AmountPop = spring({ frame: frame - cues.fAmount6759, fps, config: motion.popSpring })
  const s02LossPop = spring({ frame: frame - cues.fLoss4, fps, config: motion.popSpring })
  const s02BaseBarProg = interpolate(frame, [s02StartFrame - 4, s02StartFrame + 20], [18, 33], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const s02SpeedBarProg = interpolate(frame, [cues.fSpeed3x - 4, cues.fSpeed3x + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const s02SpeedPop = spring({ frame: frame - cues.fSpeed3x, fps, config: motion.popSpring })

  const s03QuotePop = spring({ frame: frame - (s03StartFrame - 2), fps, config: motion.popSpring })
  const s03VolPop = spring({ frame: frame - (cues.fVolume300 - 4), fps, config: motion.popSpring })
  const s03CandlePop = spring({ frame: frame - cues.fCandle417, fps, config: motion.popSpring })
  const s03ReversalPop = spring({ frame: frame - cues.fReversal, fps, config: motion.popSpring })
  const s03BridgePop = spring({ frame: frame - (cues.fThreeTimes - 4), fps, config: motion.popSpring })

  // Marker swaps cleanly in upper-right open sky: underwater defense low -> cost-line breakout reversal
  const lowMarkerIn = spring({ frame: frame - (cues.fSpeed3x - 20), fps, config: motion.popSpring })
  const lowMarkerOut = interpolate(frame, [cues.fCandle417 - 8, cues.fCandle417 + 4], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const round4Markers: ChartMarker[] = [
    {
      id: 'r4-low-1125',
      date: '2026-11-25',
      value: 3898.24,
      kind: 'sell',
      tag: '越跌越买 · 浮亏-3.9%',
      sub: '低点 3898 · 成本 4058',
      offsetX: -24,
      offsetY: -222,
      anchor: 'end',
      progress: lowMarkerIn * lowMarkerOut,
    },
    {
      id: 'r4-break-1127',
      date: '2026-11-27',
      value: 4063.06,
      kind: 'mega',
      tag: '11-27 巨阳 +4.17%',
      sub: '穿破 4056 成本线 → 转盈',
      offsetX: -18,
      offsetY: -172,
      anchor: 'end',
      progress: s03CandlePop,
    },
  ]

  // Left stage has ONLY 2 chart states: S01 panorama -> ONE continuous 60-day K-line for S02+S03
  const op0 = outFade(z1)
  const opChartR4 = inFade(z1)
  // Right editorial panel & header smoothly swap once at Bar 10 while left K-line never resets
  const opPanel1 = z1 > 0 && pSwap < 1 ? Math.min(inFade(z1), outFade(pSwap)) : 0
  const opPanel2 = inFade(pSwap)

  const chartScale0 = 1 + z1 * 0.28
  const chartScaleR4 = 0.91 + z1 * 0.09

  const panelY0 = -z1 * 24
  const panelY1 = pSwap > 0 ? -pSwap * 20 : (1 - z1) * 24
  const panelY2 = (1 - pSwap) * 20

  const zoomPulseActive = z1 > 0.15 && z1 < 0.85
  const stageTopAccent =
    hasFlippedProfit
      ? accents.brand
      : activeLens === 1 && curIdx > 15
        ? accents.sellOnDark
        : zoomPulseActive
          ? accents.highlight
          : accents.buyOnDark
  const subtleDrift = interpolate(frame, [0, actOneEndFrame], [1, 1.012], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const lenses = ['① 3年全景', '② 60天护盘与反转']
  const s02DrawdownPct = Math.min(0, curIdx <= 56 ? livePnlPct : -3.93)
  const s02DrawdownYi = Math.min(0, curIdx <= 56 ? livePnlYi : -201.8)
  const lossBarPct = Math.min(100, (Math.abs(s02DrawdownPct) / 4.5) * 100)
  const lossHeadlineActive = frame >= cues.fLoss4
  const breakoutHeadlineActive = frame >= cues.fCandle417

  return (
    <AbsoluteFill
      style={{
        width: 1920,
        height: 1080,
        backgroundColor: fields.obsidian.ground,
        fontFamily: fonts.sans,
        overflow: 'hidden',
      }}
    >
      {includeAudio ? <Audio src={staticFile('audio/sample-mix.wav')} /> : null}

      {/* Fixed Header Strip (x=80..1030 leaves right side open for persistent NationalTeamHud) */}
      <div style={{ padding: '26px 80px 0', boxSizing: 'border-box' }}>
        <div style={{ width: 950, height: 158, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: accents.buyOnDark }}>ACT I</span>
            {lenses.map((lbl, idx) => {
              const active = idx === activeLens
              return (
                <span
                  key={lbl}
                  style={{
                    fontSize: 28,
                    fontWeight: 900,
                    padding: '2px 12px',
                    backgroundColor: active ? accents.highlight : 'rgba(255,255,255,0.06)',
                    color: active ? fields.obsidian.ground : '#94A3B8',
                  }}
                >
                  {lbl}
                </span>
              )
            })}
          </div>

          <div style={{ position: 'relative', height: 108, marginTop: 8, overflow: 'hidden' }}>
            {op0 > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: op0,
                  transform: `translateY(${panelY0.toFixed(1)}px)`,
                }}
              >
                <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                  两月悄悄砸进 <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>8,000亿</span>！
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                  股票型 ETF 净申购 <span style={{ color: accents.highlight }}>&gt;8,000亿</span> · 宽基蓝筹 4,000亿
                </div>
              </div>
            ) : null}
            {opPanel1 > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: opPanel1,
                  transform: `translateY(${panelY1.toFixed(1)}px)`,
                }}
              >
                {lossHeadlineActive ? (
                  <>
                    <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                      越跌越买 · 浮亏近 <span style={{ color: accents.sellOnDark, fontVariantNumeric: 'tabular-nums' }}>4%</span>
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                      57天宽基扫走 <span style={{ color: accents.buyOnDark }}>6,759.6亿</span> · 沪7只官数 5,149.5亿（43天净流入）
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                      57天狂扫 <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>6,759.6亿</span>！
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                      9只核心宽基 · 沪7只官数 <span style={{ color: accents.buyOnDark }}>5,149.5亿</span>（43天净流入）
                    </div>
                  </>
                )}
              </div>
            ) : null}
            {opPanel2 > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: opPanel2,
                  transform: `translateY(${panelY2.toFixed(1)}px)`,
                }}
              >
                {breakoutHeadlineActive ? (
                  <>
                    <div style={{ fontSize: 50, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                      <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>4.17%</span> 巨阳穿成本 · 反转盈利！
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                      收 4063.06 穿破 <span style={{ color: accents.highlight }}>4056 成本线</span> · 前三年早演过 3 遍
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 50, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                      11-27 亮牌稳市 · 午后猛砸 <span style={{ color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>300亿</span>
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                      国常会 285 字定调 · 宽基半小时放量 <span style={{ color: accents.buyOnDark }}>3.6 倍</span>
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ height: 2, backgroundColor: 'rgba(248,250,252,0.20)', marginTop: 10 }} />
      </div>

      {/* Fixed Two-Column Continuous Stage */}
      <div
        style={{
          margin: '18px 80px 104px',
          height: 762,
          display: 'flex',
          gap: 36,
          alignItems: 'stretch',
        }}
      >
        {/* Left Fixed Chart Frame: S01 Panorama -> Single Continuous 60-Day K-Line */}
        <div
          style={{
            width: 1034,
            height: '100%',
            position: 'relative',
            overflow: 'hidden',
            backgroundColor: 'rgba(255,255,255,0.028)',
            borderLeft: '1.5px solid rgba(248,250,252,0.14)',
            borderRight: '1.5px solid rgba(248,250,252,0.14)',
            borderBottom: '1.5px solid rgba(248,250,252,0.14)',
            borderTop: `4px solid ${stageTopAccent}`,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `scale(${subtleDrift.toFixed(4)})`,
              transformOrigin: '50% 50%',
            }}
          >
            {op0 > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: op0,
                  transform: `scale(${chartScale0.toFixed(4)})`,
                  transformOrigin: '92% 48%',
                }}
              >
                <BriefingChart
                  series={fullPreIgnitionSeries}
                  width={1010}
                  height={726}
                  minVal={3000}
                  maxVal={5250}
                  yTicks={[3200, 4000, 4800]}
                  xTickDates={['2023-10-24', '2024-09-24', '2025-09-01', '2026-11-26']}
                  xTickFormat="yy.mm"
                  dark
                  lineColor="#F8FAFC"
                  legend={[{ text: '沪深300（3年全景）', color: '#F8FAFC' }]}
                  drawProgress={s01CurveDraw}
                  bands={[
                    {
                      fromDate: '2026-09-01',
                      toDate: '2026-11-26',
                      label: '近两月 >8,000亿',
                      labelAnchor: 'end',
                      color: 'rgba(239, 68, 68, 0.24)',
                      borderColor: accents.buyOnDark,
                      progress: s01BandProg,
                    },
                  ]}
                  markers={s01Markers}
                  subPanel={{
                    kind: 'holding-area',
                    values: fullPreIgnitionHoldingTrack,
                    minVal: 0,
                    maxVal: 2.18,
                    height: 146,
                    label: '国家队在市ETF持仓节奏（万亿·估）',
                    ticks: [
                      { value: 1.5, label: '1.5万' },
                      { value: 0, label: '0' },
                    ],
                    callouts: [
                      { date: '2025-12-31', text: '1.53万亿', anchor: 'end', offsetX: -6 },
                      { date: '2026-11-26', text: '~1.01万亿', anchor: 'end', offsetX: 0 },
                    ],
                  }}
                />
              </div>
            ) : null}

            {opChartR4 > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: opChartR4,
                  transform: `scale(${chartScaleR4.toFixed(4)})`,
                  transformOrigin: '50% 50%',
                }}
              >
                <BriefingChart
                  series={round4Series}
                  width={1010}
                  height={726}
                  minVal={3820}
                  maxVal={4720}
                  yTicks={[3900, 4200, 4500]}
                  xTickDates={['2026-09-01', '2026-10-09', '2026-11-03', '2026-11-27']}
                  xTickFormat="mm-dd"
                  dark
                  plotType="candles"
                  drawProgress={1}
                  visibleCount={round4VisibleFloat}
                  subPanelVisibleCount={round4SubVisibleFloat}
                  highlightCandleDate="2026-11-27"
                  highlightCandleProgress={s03CandleGrow}
                  legend={[
                    { text: '沪深300 日K线', color: '#F8FAFC' },
                    { text: '持仓成本线(估)', color: accents.highlight },
                    { text: '日护盘流入', color: accents.buyOnDark },
                  ]}
                  overlayLine={{
                    values: round4AvgCosts,
                    color: accents.highlight,
                    dashed: true,
                    startIndex: 2,
                    showUnderWaterShade: true,
                    showRightTag: true,
                  }}
                  markers={round4Markers}
                  subPanel={{
                    kind: 'flow-bars',
                    values: round4DailyFlows,
                    minVal: -160,
                    maxVal: 860,
                    height: 158,
                    label: '上交所7只宽基每日净申购（亿·官方清算份额实算）',
                    ticks: [
                      { value: 600, label: '+600' },
                      { value: 0, label: '0' },
                    ],
                    highlightDates: ['2026-11-03', '2026-11-20', '2026-11-25', '2026-11-27'],
                    callouts: [
                      { date: '2026-11-03', text: '+607亿', anchor: 'middle', offsetX: 0 },
                      { date: '2026-11-20', text: '+597亿', anchor: 'end', offsetX: -12 },
                      { date: '2026-11-27', text: '+259亿', color: accents.highlight, anchor: 'end', offsetX: 34, offsetY: -28 },
                    ],
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Fixed Editorial Card Column (in-place smooth vertical swap) */}
        <div style={{ flex: 1, height: '100%', position: 'relative', overflow: 'hidden' }}>
          {/* Beat 1 Cards: Core Question + Contrast Preview */}
          {op0 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: op0,
                transform: `translateY(${panelY0.toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.045)',
                  borderTop: `5px solid ${accents.brand}`,
                  padding: '24px 28px',
                  transform: `scale(${1 + Math.max(0, s01QuestionPop) * 0.02})`,
                  transformOrigin: 'left center',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.buyOnDark }}>核心追问 · 信号真伪</div>
                <div
                  style={{
                    fontSize: 68,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.1,
                    marginTop: 12,
                    letterSpacing: '-0.02em',
                  }}
                >
                  这算明确
                  <br />
                  <span style={{ color: accents.highlight }}>买入信号</span>吗？
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 900,
                    color: '#E2E8F0',
                    opacity: s01BuyRowPop,
                    transform: `translateY(${(1 - s01BuyRowPop) * 14}px)`,
                  }}
                >
                  翻完前三年复盘 · 答案很反差
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: 'rgba(255,255,255,0.055)',
                    borderLeft: `6px solid ${accents.buyOnDark}`,
                    padding: '16px 24px',
                    opacity: s01BuyRowPop,
                    transform: `translateX(${(1 - s01BuyRowPop) * 20}px)`,
                  }}
                >
                  <span style={{ fontSize: 38, fontWeight: 900, color: accents.buyOnDark }}>明牌买</span>
                  <span style={{ fontSize: 30, fontWeight: 700, color: '#F8FAFC' }}>3 次恐慌发公告</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: 'rgba(255,255,255,0.055)',
                    borderLeft: `6px solid ${accents.sellOnDark}`,
                    padding: '16px 24px',
                    opacity: s01SellRowPop,
                    transform: `translateX(${(1 - s01SellRowPop) * 20}px)`,
                  }}
                >
                  <span style={{ fontSize: 38, fontWeight: 900, color: accents.sellOnDark }}>隐身卖</span>
                  <span style={{ fontSize: 30, fontWeight: 700, color: '#F8FAFC' }}>零公告抽 1.5 万亿</span>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    borderTop: `4px solid ${accents.highlight}`,
                    padding: '14px 20px',
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: s01SellRowPop,
                    transform: `translateY(${(1 - s01SellRowPop) * 12}px)`,
                  }}
                >
                  跟卖实算年化 <span style={{ color: accents.highlight, fontWeight: 900 }}>19%–20%</span> · 漏卖死拿{' '}
                  <span style={{ color: accents.buyOnDark, fontWeight: 900 }}>6.74%</span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Beat 2 Cards: 57-Day Counter + Underwater Floating Loss + 3x Speed Race */}
          {opPanel1 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: opPanel1,
                transform: `translateY(${panelY1.toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderTop: `5px solid ${accents.buyOnDark}`,
                  padding: '18px 24px',
                  transform: `scale(${1 + Math.max(0, s02AmountPop - 0.9) * 0.14})`,
                  transformOrigin: 'left center',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk }}>
                  9只核心宽基 · 57日净申购
                </div>
                <div
                  style={{
                    fontSize: 68,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.04,
                    marginTop: 4,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {s02AmountCount.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  <span style={{ fontSize: 42, color: accents.buyOnDark, marginLeft: 8 }}>亿</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                  43天净流入 · 峰值单日 <span style={{ color: accents.highlight }}>+607亿</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.08)',
                  borderTop: `5px solid ${accents.sellOnDark}`,
                  padding: '18px 24px',
                  opacity: Math.max(curIdx > 15 ? 0.62 : 0.35, s02LossPop),
                  transform: `translateX(${(1 - s02LossPop) * 16}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>越跌越买 · 浮亏承压</span>
                  <span style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1', fontVariantNumeric: 'tabular-nums' }}>
                    成本 {Math.round(liveAvgCost)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                  <span style={{ fontSize: 56, fontWeight: 900, color: accents.sellOnDark, lineHeight: 1 }}>
                    {s02DrawdownPct.toFixed(2)}%
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>
                    浮亏约 {Math.round(s02DrawdownYi)}亿
                  </span>
                </div>
                <div style={{ height: 12, backgroundColor: 'rgba(255,255,255,0.10)', marginTop: 12, overflow: 'hidden' }}>
                  <div style={{ width: `${lossBarPct}%`, height: '100%', backgroundColor: accents.sellOnDark }} />
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1', marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
                  指数 4611 → {Math.round(liveClose)} · 仍在水下硬接筹码
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderTop: `5px solid ${accents.highlight}`,
                  padding: '16px 24px',
                  transform: `scale(${1 + Math.max(0, s02SpeedPop) * 0.02})`,
                  transformOrigin: 'right center',
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, color: accents.highlight }}>
                  {frame >= cues.fSpeed3x ? '日均吸筹飙至 924 前 3 倍！' : '吸筹节奏对比：924前 vs 本轮'}
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, fontWeight: 700, color: '#94A3B8' }}>
                    <span>2024年924前 · 176天</span>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>1.0x 日均</span>
                  </div>
                  <div style={{ height: 18, marginTop: 6, backgroundColor: '#1E293B' }}>
                    <div style={{ width: `${s02BaseBarProg}%`, height: '100%', backgroundColor: '#64748B' }} />
                  </div>
                </div>

                <div style={{ marginTop: 12, opacity: s02SpeedPop }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, fontWeight: 900, color: '#FFFFFF' }}>
                    <span>本轮57天（超176天总和）</span>
                    <span style={{ color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>3.0x 日均</span>
                  </div>
                  <div style={{ height: 20, marginTop: 6, backgroundColor: '#1E293B' }}>
                    <div style={{ width: `${(s02SpeedBarProg * 100).toFixed(1)}%`, height: '100%', backgroundColor: accents.buyOnDark }} />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Beat 3 Cards: State Council Flash + 300B Surge + Cost-Line Reversal & Bridge */}
          {opPanel2 > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: opPanel2,
                transform: `translateY(${panelY2.toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: fields.bone.ground,
                  borderTop: `6px solid ${accents.brand}`,
                  padding: '18px 24px',
                  opacity: s03QuotePop,
                  transform: `translateX(${(1 - s03QuotePop) * 18}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.brand, fontVariantNumeric: 'tabular-nums' }}>
                  11-27 12:24 · 国常会 285 字定调
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: fields.bone.ink, lineHeight: 1.4, marginTop: 10 }}>
                  “加力发挥
                  <span style={{ backgroundColor: accents.highlight, padding: '0 6px' }}>国家队稳市作用</span>
                  ，
                  <br />
                  优化中央汇金<span style={{ color: accents.brand, whiteSpace: 'nowrap' }}>类平准基金</span>功能”
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderTop: `6px solid ${accents.highlight}`,
                  padding: '18px 24px',
                  opacity: s03VolPop,
                  transform: `translateX(${(1 - s03VolPop) * 18}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>
                  午后 13:00–13:30 · 宽基放量实录
                </div>
                <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 18 }}>
                  <span style={{ fontSize: 64, fontWeight: 900, color: accents.buyOnDark, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    300亿
                  </span>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>半小时放量 3.6 倍</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1', marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
                  全天成交 1,174 亿 · 当日净申购 381 亿
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    borderLeft: `6px solid ${accents.buyOnDark}`,
                    padding: '14px 20px',
                    opacity: Math.max(s03CandlePop, s03ReversalPop),
                    transform: `translateY(${(1 - Math.max(s03CandlePop, s03ReversalPop)) * 14}px)`,
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>
                    穿破 4056 成本线 · 账本瞬间翻红
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#FFFFFF', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    <span style={{ color: accents.sellOnDark }}>-202亿</span> →{' '}
                    <span style={{ color: accents.buyOnDark }}>+10亿 → +77亿</span>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: accents.brand,
                    color: '#FFFFFF',
                    padding: '16px 22px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    opacity: s03BridgePop,
                    transform: `translateY(${(1 - s03BridgePop) * 14}px)`,
                  }}
                >
                  <span style={{ fontSize: 30, fontWeight: 900 }}>先暗买再亮牌 · 前三年早演过 3 遍</span>
                  <span style={{ fontSize: 28, fontWeight: 900, backgroundColor: fields.obsidian.ground, padding: '4px 14px' }}>
                    看复盘 →
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <NationalTeamHud
        lightBlend={0}
        period={hudPeriod}
        scaleTrillion={hudScale}
        scalePrefix="~"
        scaleSuffix={hudSuffix}
        profitLabel={hudProfitLabel}
        profitValue={hudProfitValue}
        tone={hudTone}
        pulse={hudPulse}
      />
      {includeSubtitles ? <Subtitles lines={schedule.lines} frameOverride={frame} /> : null}
    </AbsoluteFill>
  )
}

export const SampleActOne: React.FC = () => <ActOneStage includeAudio includeSubtitles />
