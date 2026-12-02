import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { accents, fields, fonts, motion } from '../../../tokens'
import { BriefingChart, type ChartBand, type ChartMarker } from '../components/BriefingChart'
import { NationalTeamHud } from '../components/NationalTeamHud'
import { drawdown2026Series } from '../data/marketData'
import type { FullSchedule } from '../lib/fullTimeline'

interface ActThreeLedgerStageProps {
  globalFrame: number
  schedule: FullSchedule
}

export const ActThreeLedgerStage: React.FC<ActThreeLedgerStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule

  // Smooth in-place expansion from S07 3-column ledger -> S08 drawdown showdown (zero screen wipe!)
  const s08Morph = interpolate(frame, [cues.fS08Start, cues.fS08Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const inS08 = s08Morph > 0.5

  // S07 word-locked animations
  const tranchePop = spring({ frame: frame - cues.fThreeTranches, fps, config: motion.popSpring })
  const capPop = spring({ frame: frame - cues.fCapital30k, fps, config: motion.popSpring })
  const col1Pop = spring({ frame: frame - cues.fJan19Exit, fps, config: motion.popSpring })
  const val1Count = interpolate(frame, [cues.fVal40929 - 6, cues.fVal40929 + 28], [30000, 40929], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const xirr1Pop = spring({ frame: frame - cues.fXirr2013, fps, config: motion.popSpring })
  // Brief crimson verdict flash right on "年化20.13%" before smoothly settling into Column 1
  const verdictFlash =
    interpolate(frame, [cues.fXirr2013 - 2, cues.fXirr2013 + 6, cues.fSplitJune - 16, cues.fSplitJune - 4], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  const col2Pop = spring({ frame: frame - cues.fSplitJune, fps, config: motion.popSpring })
  const val2Count = interpolate(frame, [cues.fVal41996 - 6, cues.fVal41996 + 28], [30000, 41996], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const xirr2Pop = spring({ frame: frame - cues.fXirr1909, fps, config: motion.popSpring })

  // S08 word-locked drawdown curve & collapse bars (115 bars: idx 4=2026-06-22 peak 5059.66, 110=2026-11-25 trough 3898.24, 114=2026-12-01 4082.27)
  const ddVisRaw = interpolate(
    frame,
    [cues.fS08Start, cues.fMissSell, cues.fHoldDec1, cues.fDrawdown23, cues.fLeft35398, cues.fDrop674],
    [11, 18, 52, 111, 114, 115],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  )
  const ddVisCount = Math.max(11, Math.min(115, Math.round(ddVisRaw)))
  const ddBandPop = spring({ frame: frame - cues.fDrawdown23, fps, config: motion.popSpring })
  const left35kPop = spring({ frame: frame - cues.fLeft35398, fps, config: motion.popSpring })
  const drop674Pop = spring({ frame: frame - cues.fDrop674, fps, config: motion.popSpring })
  const collapsedVal = interpolate(frame, [cues.fDrawdown23, cues.fLeft35398 + 20], [41996, 35398], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const ddBands: ChartBand[] = [
    {
      fromDate: '2026-06-22',
      toDate: '2026-11-25',
      color: 'rgba(56, 189, 248, 0.16)',
      borderColor: accents.sellOnDark,
      progress: ddBandPop,
    },
  ]
  const ddMarkers: ChartMarker[] = [
    {
      id: 'dd-peak',
      date: '2026-06-22',
      value: 5059.66,
      kind: 'sell',
      tag: '高点 5060',
      offsetX: 40,
      offsetY: -4,
      anchor: 'start',
      progress: s08Morph,
    },
    {
      id: 'dd-trough',
      date: '2026-11-25',
      value: 3898.24,
      kind: 'sell',
      tag: '低点 3898 (-22.95%)',
      offsetX: -18,
      offsetY: -152,
      anchor: 'end',
      progress: ddBandPop,
    },
  ]

  const hudPulse =
    frame >= cues.fXirr2013 && frame < cues.fXirr2013 + 18
      ? spring({ frame: frame - cues.fXirr2013, fps, config: motion.popSpring })
      : frame >= cues.fDrop674 && frame < cues.fDrop674 + 18
        ? spring({ frame: frame - cues.fDrop674, fps, config: motion.popSpring })
        : 0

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
      {/* Header Strip */}
      <div style={{ padding: '26px 80px 0', boxSizing: 'border-box' }}>
        <div style={{ width: 950, height: 158, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>ACT III</span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 900,
                padding: '2px 12px',
                backgroundColor: !inS08 ? accents.brand : 'rgba(255,255,255,0.08)',
                color: !inS08 ? '#FFFFFF' : '#94A3B8',
              }}
            >
              ① 跟对买卖点实算
            </span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 900,
                padding: '2px 12px',
                backgroundColor: inS08 ? accents.sell : 'rgba(255,255,255,0.08)',
                color: inS08 ? '#FFFFFF' : '#94A3B8',
              }}
            >
              ② 漏看卖点对照
            </span>
          </div>
          <div style={{ marginTop: 8 }}>
            {!inS08 ? (
              <>
                <div style={{ fontSize: 50, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                  三万块算真账 · 最高年化 <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>20.13%</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                  三次明牌买点各投 1 万 · 沪深300价格指数（不含分红费用）
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 50, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.1 }}>
                  漏看卖点死拿 · 年化摔回 <span style={{ color: accents.sellOnDark, fontVariantNumeric: 'tabular-nums' }}>6.74%</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: fields.obsidian.secondaryInk, marginTop: 6 }}>
                  硬吃 <span style={{ color: accents.sellOnDark }}>-22.95%</span> 坐电梯回撤 · 盈利蒸发超一半
                </div>
              </>
            )}
          </div>
        </div>
        <div style={{ height: 2, backgroundColor: 'rgba(248,250,252,0.20)', marginTop: 10 }} />
      </div>

      {/* Stage Body */}
      <div style={{ margin: '18px 80px 104px', height: 762, position: 'relative' }}>
        {/* S07 View: 3-tranche formula + 3-column real backtest ledger */}
        {s08Morph < 0.99 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 1 - s08Morph,
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
            }}
          >
            {/* 3-Tranche Principal Strip */}
            <div
              style={{
                height: 92,
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '2px solid rgba(248,250,252,0.16)',
                padding: '0 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: Math.max(0.25, tranchePop),
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 28, fontWeight: 900, color: '#F8FAFC', fontVariantNumeric: 'tabular-nums' }}>
                <span style={{ color: accents.buyOnDark }}>买1</span> 23.10 (3482) ¥10,000
                <span style={{ color: '#64748B' }}>+</span>
                <span style={{ color: accents.buyOnDark }}>买2</span> 24.02 (3312) ¥10,000
                <span style={{ color: '#64748B' }}>+</span>
                <span style={{ color: accents.buyOnDark }}>买3</span> 25.04 (3598) ¥10,000
              </div>
              <div
                style={{
                  backgroundColor: accents.highlight,
                  color: fields.obsidian.ground,
                  padding: '8px 20px',
                  fontSize: 30,
                  fontWeight: 900,
                  fontVariantNumeric: 'tabular-nums',
                  opacity: capPop,
                  transform: `scale(${0.92 + capPop * 0.08})`,
                }}
              >
                总本金 ¥30,000
              </div>
            </div>

            {/* 3 Comparison Columns */}
            <div style={{ flex: 1, display: 'flex', gap: 26 }}>
              {/* Column 1: Jan 19 Full Exit */}
              <div
                style={{
                  flex: 1,
                  backgroundColor: verdictFlash > 0.2 ? accents.brand : 'rgba(255,255,255,0.05)',
                  borderLeft: `2px solid ${verdictFlash > 0.2 ? accents.highlight : accents.buyOnDark}`,
                  borderRight: `2px solid ${verdictFlash > 0.2 ? accents.highlight : accents.buyOnDark}`,
                  borderBottom: `2px solid ${verdictFlash > 0.2 ? accents.highlight : accents.buyOnDark}`,
                  borderTop: `8px solid ${verdictFlash > 0.2 ? accents.highlight : accents.brand}`,
                  padding: '28px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: col1Pop,
                  transform: `translateY(${(1 - col1Pop) * 20}px) scale(${1 + verdictFlash * 0.02})`,
                }}
              >
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: verdictFlash > 0.2 ? accents.highlight : accents.buyOnDark }}>
                    口径 ① · 1月19号全退
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: verdictFlash > 0.2 ? '#FFFFFF' : '#CBD5E1', marginTop: 8 }}>
                    沪深300 开盘 4720.19 一次性落袋
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: verdictFlash > 0.2 ? 'rgba(255,255,255,0.9)' : '#94A3B8' }}>
                    期末资产（+36.43%）
                  </div>
                  <div style={{ fontSize: 64, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.05, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    ¥{Math.round(val1Count).toLocaleString('en-US')}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    净赚 +¥10,929
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: verdictFlash > 0.2 ? fields.obsidian.ground : 'rgba(217, 45, 32, 0.22)',
                    borderLeft: `6px solid ${accents.highlight}`,
                    padding: '18px 20px',
                    opacity: xirr1Pop,
                    transform: `scale(${0.92 + xirr1Pop * 0.08})`,
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#E2E8F0' }}>综合年化 XIRR</div>
                  <div style={{ fontSize: 92, fontWeight: 900, color: accents.highlight, lineHeight: 1, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    20.13%
                  </div>
                </div>
              </div>

              {/* Column 2: Split Exit to June 30 */}
              <div
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  border: '2px solid rgba(248,250,252,0.22)',
                  borderTop: `8px solid ${accents.highlight}`,
                  padding: '28px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: col2Pop,
                  transform: `translateY(${(1 - col2Pop) * 20}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>
                    口径 ② · 分批卖至 6月底
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1', marginTop: 8 }}>
                    01-26 卖一半 + 06-30 (4979) 清仓
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#94A3B8' }}>
                    期末资产（+39.99%）
                  </div>
                  <div style={{ fontSize: 64, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.05, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    ¥{Math.round(val2Count).toLocaleString('en-US')}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: accents.buyOnDark, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    净赚 +¥11,996（单波段 30.33%）
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(253, 224, 71, 0.12)',
                    borderLeft: `6px solid ${accents.highlight}`,
                    padding: '18px 20px',
                    opacity: xirr2Pop,
                    transform: `scale(${0.92 + xirr2Pop * 0.08})`,
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#E2E8F0' }}>综合年化 XIRR</div>
                  <div style={{ fontSize: 92, fontWeight: 900, color: '#FFFFFF', lineHeight: 1, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                    19.09%
                  </div>
                </div>
              </div>

              {/* Column 3: Teaser slot for S08 */}
              <div
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(255,255,255,0.025)',
                  border: '2px dashed rgba(148,163,184,0.38)',
                  padding: '28px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>对照口径 ③</div>
                <div style={{ fontSize: 40, fontWeight: 900, color: '#94A3B8', marginTop: 16, lineHeight: 1.35 }}>
                  如果漏看卖点
                  <br />
                  死拿到 12-01？
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* S08 View: Left compact reference anchor + Right real drawdown curve & 6.74% reality check */}
        {s08Morph > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: s08Morph,
              display: 'flex',
              gap: 32,
              alignItems: 'stretch',
            }}
          >
            {/* Left compact anchor keeping S07 benchmarks silently visible for instant contrast */}
            <div style={{ width: 492, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  border: '2px solid rgba(248,250,252,0.16)',
                  borderLeft: `6px solid ${accents.buyOnDark}`,
                  padding: '22px 24px',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.buyOnDark }}>参照 ① · 01-19 全退</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10 }}>
                  <span style={{ fontSize: 52, fontWeight: 900, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>20.13%</span>
                  <span style={{ fontSize: 30, fontWeight: 700, color: '#CBD5E1', fontVariantNumeric: 'tabular-nums' }}>¥40,929</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  border: '2px solid rgba(248,250,252,0.16)',
                  borderLeft: `6px solid ${accents.highlight}`,
                  padding: '22px 24px',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>参照 ② · 分批至 06-30</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10 }}>
                  <span style={{ fontSize: 52, fontWeight: 900, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>19.09%</span>
                  <span style={{ fontSize: 30, fontWeight: 700, color: '#CBD5E1', fontVariantNumeric: 'tabular-nums' }}>¥41,996</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.16)',
                  border: `2px solid ${accents.sellOnDark}`,
                  padding: '24px 24px',
                  opacity: drop674Pop,
                  transform: `scale(${0.92 + drop674Pop * 0.08})`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>对照 ③ · 漏卖死拿到 12-01</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 10 }}>
                  <span style={{ fontSize: 74, fontWeight: 900, color: accents.sellOnDark, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    6.74%
                  </span>
                  <span style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC', whiteSpace: 'nowrap' }}>年化跌去 2/3</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: accents.highlight, marginTop: 12, fontVariantNumeric: 'tabular-nums' }}>
                  盈利 ¥11,996 → 仅剩 ¥5,398
                </div>
              </div>
            </div>

            {/* Right 2/3: Real 2026 H2 Drawdown Chart + Shrinking Asset Bar */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div
                style={{
                  height: 492,
                  border: '2px solid rgba(248,250,252,0.18)',
                  borderTop: `6px solid ${accents.sellOnDark}`,
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  overflow: 'hidden',
                }}
              >
                <BriefingChart
                  series={drawdown2026Series}
                  width={1232}
                  height={486}
                  minVal={3750}
                  maxVal={5200}
                  yTicks={[3800, 4200, 4600, 5000]}
                  xTickDates={['2026-06-22', '2026-08-14', '2026-10-08', '2026-11-25']}
                  xTickFormat="mm-dd"
                  drawProgress={1}
                  visibleCount={ddVisCount}
                  dark={true}
                  lineColor={accents.sellOnDark}
                  bands={ddBands}
                  markers={ddMarkers}
                  legend={[
                    { text: '沪深300（不复权）', color: accents.sellOnDark },
                    { text: '高点 5060 → 低点 3898（-22.95%）', color: accents.highlight },
                  ]}
                />
              </div>

              <div
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  border: '2px solid rgba(248,250,252,0.16)',
                  padding: '22px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: Math.max(0.35, left35kPop),
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>
                    账户市值坐电梯（本金 ¥30,000）
                  </span>
                  <span style={{ fontSize: 44, fontWeight: 900, color: accents.sellOnDark, fontVariantNumeric: 'tabular-nums' }}>
                    ¥{Math.round(collapsedVal).toLocaleString('en-US')}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span style={{ width: 190, fontSize: 28, fontWeight: 700, color: '#94A3B8' }}>06-30 清仓</span>
                    <div style={{ flex: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                      <div style={{ width: '92%', height: '100%', backgroundColor: accents.highlight }} />
                    </div>
                    <span style={{ width: 150, textAlign: 'right', fontSize: 28, fontWeight: 900, color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>
                      ¥41,996
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span style={{ width: 190, fontSize: 28, fontWeight: 900, color: accents.sellOnDark }}>12-01 死拿</span>
                    <div style={{ flex: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                      <div
                        style={{
                          width: `${Math.round(((collapsedVal - 25000) / 18500) * 92)}%`,
                          height: '100%',
                          backgroundColor: accents.sellOnDark,
                        }}
                      />
                    </div>
                    <span style={{ width: 150, textAlign: 'right', fontSize: 28, fontWeight: 900, color: accents.sellOnDark, fontVariantNumeric: 'tabular-nums' }}>
                      ¥{Math.round(collapsedVal).toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <NationalTeamHud
        lightBlend={0}
        period={inS08 ? '2026下半年 对比' : '2026上半年 落袋'}
        scaleTrillion={0.3}
        scalePrefix="~"
        scaleSuffix="万亿"
        profitLabel={inS08 ? '国家队已先落袋' : '高位已落袋(估)'}
        profitValue="~4,200亿"
        tone="sell"
        pulse={hudPulse}
      />
    </AbsoluteFill>
  )
}
