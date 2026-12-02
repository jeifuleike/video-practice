import React from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from 'remotion'
import { accents, fields, fonts, motion } from '../../../tokens'
import { NationalTeamHud } from '../components/NationalTeamHud'
import type { FullSchedule } from '../lib/fullTimeline'

const OUTRO_FADE_FRAMES = 12

interface ActFourOutroStageProps {
  globalFrame: number
  schedule: FullSchedule
}

export const ActFourOutroStage: React.FC<ActFourOutroStageProps> = ({ globalFrame: frame, schedule }) => {
  const { fps } = useVideoConfig()
  const { cues } = schedule

  const s10Blend = interpolate(frame, [cues.fS10Start, cues.fS10Start + OUTRO_FADE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const lightBlend = 1 - s10Blend

  // S09 word-locked reveals
  const verdictPop = spring({ frame: frame - cues.fBackToOpen, fps, config: motion.popSpring })
  const matchPop = spring({ frame: frame - cues.fMatchesHistory, fps, config: motion.popSpring })
  const buyCardPop = spring({ frame: frame - cues.fTwoSignals, fps, config: motion.popSpring })
  const buyHighlight = spring({ frame: frame - cues.fBuySignal, fps, config: motion.popSpring })
  const sellCardPop = spring({ frame: frame - cues.fSellSignal, fps, config: motion.popSpring })
  const sellHighlight = spring({ frame: frame - cues.fSharePierce, fps, config: motion.popSpring })

  // S10 word-locked reveals
  const thesisPop = spring({ frame: frame - cues.fUnderstandShare, fps, config: motion.popSpring })
  const hookPop = spring({ frame: frame - cues.fCommentHook, fps, config: motion.popSpring })

  const hudPulse =
    frame >= cues.fMatchesHistory && frame < cues.fMatchesHistory + 18
      ? spring({ frame: frame - cues.fMatchesHistory, fps, config: motion.popSpring })
      : frame >= cues.fCommentHook && frame < cues.fCommentHook + 18
        ? spring({ frame: frame - cues.fCommentHook, fps, config: motion.popSpring })
        : 0

  return (
    <AbsoluteFill
      style={{
        width: 1920,
        height: 1080,
        backgroundColor: s10Blend > 0.5 ? fields.obsidian.ground : fields.bone.ground,
        fontFamily: fonts.sans,
        overflow: 'hidden',
      }}
    >
      {/* S09 Bone Playbook Layer */}
      {lightBlend > 0.01 ? (
        <AbsoluteFill style={{ backgroundColor: fields.bone.ground, opacity: lightBlend }}>
          {/* Header Strip */}
          <div style={{ padding: '26px 80px 0', boxSizing: 'border-box' }}>
            <div style={{ width: 950, height: 158, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: accents.brand }}>ACT IV</span>
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 900,
                    padding: '2px 12px',
                    backgroundColor: fields.bone.ink,
                    color: fields.bone.ground,
                  }}
                >
                  回到开头 · 公开信号清单
                </span>
              </div>
              <div style={{ fontSize: 50, fontWeight: 900, color: fields.bone.ink, lineHeight: 1.1, marginTop: 8 }}>
                像历史买点 · 但落袋看<span style={{ color: accents.brand }}>两条信号</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: fields.bone.secondaryInk, marginTop: 6 }}>
                第 4 轮巨量扫货 + 国常会定调已对上历史买点特征
              </div>
            </div>
            <div style={{ height: 2, backgroundColor: 'rgba(17,19,24,0.18)', marginTop: 10 }} />
          </div>

          {/* Main Stage Body */}
          <div
            style={{
              margin: '18px 80px 104px',
              height: 762,
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
            }}
          >
            {/* Answer Banner */}
            <div
              style={{
                height: 112,
                backgroundColor: fields.bone.ink,
                color: '#FFFFFF',
                padding: '0 32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: Math.max(0.25, verdictPop),
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <span
                  style={{
                    backgroundColor: accents.brand,
                    color: '#FFFFFF',
                    padding: '6px 18px',
                    fontSize: 28,
                    fontWeight: 900,
                  }}
                >
                  当下定论
                </span>
                <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                  8,000亿扫货 + 国常会定调 = 符合前三次历史买点特征
                </span>
              </div>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: accents.highlight,
                  opacity: matchPop,
                  transform: `scale(${0.92 + matchPop * 0.08})`,
                }}
              >
                想落袋必须分清买卖
              </span>
            </div>

            {/* Two Public Signal Cards */}
            <div style={{ flex: 1, display: 'flex', gap: 36 }}>
              {/* Buy Signal Card */}
              <div
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  borderLeft: `3px solid ${buyHighlight > 0.3 ? accents.brand : fields.bone.ink}`,
                  borderRight: `3px solid ${buyHighlight > 0.3 ? accents.brand : fields.bone.ink}`,
                  borderBottom: `3px solid ${buyHighlight > 0.3 ? accents.brand : fields.bone.ink}`,
                  borderTop: `12px solid ${accents.brand}`,
                  padding: '32px 36px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: buyCardPop,
                  transform: `translateY(${(1 - buyCardPop) * 24}px)`,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        backgroundColor: accents.brand,
                        color: '#FFFFFF',
                        padding: '6px 18px',
                        fontSize: 28,
                        fontWeight: 900,
                      }}
                    >
                      公开信号 ① · 买点
                    </span>
                    <span style={{ fontSize: 28, fontWeight: 900, color: accents.brand }}>明牌敲锣</span>
                  </div>
                  <div style={{ fontSize: 52, fontWeight: 900, color: fields.bone.ink, lineHeight: 1.2, marginTop: 22 }}>
                    恐慌官宣 + 宽基放量
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div style={{ fontSize: 30, fontWeight: 700, color: fields.bone.ink, paddingLeft: 18, borderLeft: `6px solid ${accents.brand}` }}>
                    汇金公告增持或高层明确稳市定调
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 700, color: fields.bone.ink, paddingLeft: 18, borderLeft: `6px solid ${accents.brand}` }}>
                    核心宽基 ETF 放量净申购、份额急扩
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(217, 45, 32, 0.10)',
                    padding: '16px 22px',
                    fontSize: 28,
                    fontWeight: 900,
                    color: accents.brand,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  历史坐标：23.10 · 24.02 · 25.04 · 26.11
                </div>
              </div>

              {/* Sell Signal Card */}
              <div
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  borderLeft: `3px solid ${sellHighlight > 0.3 ? accents.sell : fields.bone.ink}`,
                  borderRight: `3px solid ${sellHighlight > 0.3 ? accents.sell : fields.bone.ink}`,
                  borderBottom: `3px solid ${sellHighlight > 0.3 ? accents.sell : fields.bone.ink}`,
                  borderTop: `12px solid ${accents.sell}`,
                  padding: '32px 36px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: sellCardPop,
                  transform: `translateY(${(1 - sellCardPop) * 24}px)`,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        backgroundColor: accents.sell,
                        color: '#FFFFFF',
                        padding: '6px 18px',
                        fontSize: 28,
                        fontWeight: 900,
                      }}
                    >
                      公开信号 ② · 卖点
                    </span>
                    <span style={{ fontSize: 28, fontWeight: 900, color: accents.sell }}>隐身撤退</span>
                  </div>
                  <div style={{ fontSize: 52, fontWeight: 900, color: fields.bone.ink, lineHeight: 1.2, marginTop: 22 }}>
                    高位赎回 + 跌穿底仓
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div style={{ fontSize: 30, fontWeight: 700, color: fields.bone.ink, paddingLeft: 18, borderLeft: `6px solid ${accents.sell}` }}>
                    零卖出公告，但高位出现持续天量净流出
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 700, color: fields.bone.ink, paddingLeft: 18, borderLeft: `6px solid ${accents.sell}` }}>
                    重仓宽基总份额跌穿汇金年报底仓线
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(2, 132, 199, 0.12)',
                    padding: '16px 22px',
                    fontSize: 28,
                    fontWeight: 900,
                    color: accents.sell,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  历史坐标：26.01 -7,382亿 · 上半年 -1.5万亿
                </div>
              </div>
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* S10 Obsidian Closing Thesis & Comment Hook */}
      {s10Blend > 0.01 ? (
        <AbsoluteFill style={{ backgroundColor: fields.obsidian.ground, opacity: s10Blend }}>
          <div style={{ padding: '26px 80px 0', boxSizing: 'border-box' }}>
            <div style={{ width: 950, height: 158, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: accents.highlight }}>FINALE</span>
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 900,
                    padding: '2px 12px',
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    color: '#CBD5E1',
                  }}
                >
                  国家队操作复盘 · 尾声
                </span>
              </div>
              <div style={{ fontSize: 48, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.12, marginTop: 8 }}>
                明牌买 · 隐身卖 · 份额就是底牌
              </div>
            </div>
            <div style={{ height: 2, backgroundColor: 'rgba(248,250,252,0.20)', marginTop: 10 }} />
          </div>

          <div
            style={{
              margin: '18px 80px 104px',
              height: 762,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '38px 0 18px',
              boxSizing: 'border-box',
            }}
          >
            {/* Main Gold Thesis */}
            <div
              style={{
                textAlign: 'center',
                opacity: Math.max(0.25, thesisPop),
                transform: `translateY(${(1 - thesisPop) * 24}px)`,
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  border: `2px solid ${accents.highlight}`,
                  color: accents.highlight,
                  padding: '6px 24px',
                  fontSize: 28,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                }}
              >
                普通人的观察锚点
              </div>
              <div style={{ fontSize: 82, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.22, marginTop: 28 }}>
                看懂<span style={{ color: accents.highlight }}>公开份额</span>，
                <br />
                比盲猜点位更有底气
              </div>
            </div>

            {/* Comment Engagement Bar */}
            <div
              style={{
                width: '100%',
                maxWidth: 1460,
                backgroundColor: accents.brand,
                border: `3px solid ${accents.highlight}`,
                padding: '28px 44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: hookPop,
                transform: `scale(${0.94 + hookPop * 0.06})`,
              }}
            >
              <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF' }}>
                这次万亿回场，你觉得算发车吗？
              </div>
              <div
                style={{
                  backgroundColor: accents.highlight,
                  color: fields.obsidian.ground,
                  padding: '12px 30px',
                  fontSize: 34,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                }}
              >
                评论区聊聊 →
              </div>
            </div>

            {/* Compliance & Data Basis Footer (>=28px, strictly above subtitle bar) */}
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: fields.obsidian.secondaryInk,
                textAlign: 'center',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              历史数据复盘与估算口径，不构成投资建议 · 沪深300价格指数不含分红及费用（截至 2026-12-01）
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      <NationalTeamHud
        lightBlend={lightBlend}
        period="2026-12-01 当下"
        scaleTrillion={1.05}
        scalePrefix="~"
        scaleSuffix="万亿+"
        profitLabel="新仓转盈 · 上轮落袋"
        profitValue="+1.5% · 4,200亿"
        tone="buy"
        pulse={hudPulse}
      />
    </AbsoluteFill>
  )
}
