import type { FC } from 'react'
import { useMemo } from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from 'remotion'
import { ArchivalCard } from '../components/desk/ArchivalCard'
import { DeskCamera, type CameraKeyframe } from '../components/desk/DeskCamera'
import {
  DeskChapterAudio,
  DeskSubtitles,
  FolderChapterCover,
  GRID_PAPER_BG,
  MONO,
  SANS,
  SERIF,
  TORN_CLIP,
  type FoleyCue,
} from '../components/desk/DeskCommon'
import { HandDrawnClueArrow, HandDrawnRedCircle, HighlighterSweep, RubberStamp } from '../components/desk/HandAnnotation'
import { TickerSlip } from '../components/desk/TickerSlip'
import { CSI1000_CH2_Q1, CSI300_CH2_Q1, ETF_SURGE_202402 } from '../data/fullFilmData'
import { clamp } from '../lib/anim'
import { cueWord, getChapter } from '../lib/fullTimeline'

const DualScissorChart: FC<{
  drawStart: number
  scissorAt: number
  reboundStart: number
  stampFrame: number
}> = ({ drawStart, scissorAt, reboundStart, stampFrame }) => {
  const frame = useCurrentFrame()
  const count = CSI1000_CH2_Q1.length // 28 bars: 2024-01-02 .. 2024-02-08
  const base300 = CSI300_CH2_Q1[0].close
  const base1000 = CSI1000_CH2_Q1[0].close
  const pts300 = CSI300_CH2_Q1.slice(0, count).map(b => ({ date: b.date, val: (b.close / base300) * 100, pct: b.pctChg }))
  const pts1000 = CSI1000_CH2_Q1.map(b => ({ date: b.date, val: (b.close / base1000) * 100, pct: b.pctChg }))

  const W = 748
  const H = 412
  const PAD_L = 56
  const PAD_R = 24
  const PAD_T = 26
  const PAD_B = 34
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B
  const minV = 70
  const maxV = 104
  const xOf = (i: number) => PAD_L + (i / (count - 1)) * plotW
  const yOf = (v: number) => PAD_T + ((maxV - v) / (maxV - minV)) * plotH

  const idxFeb5 = 24
  const seg1 = interpolate(frame, [drawStart, scissorAt + 6], [0, idxFeb5], { ...clamp, easing: Easing.out(Easing.quad) })
  const seg2 =
    frame >= reboundStart
      ? interpolate(frame, [reboundStart, reboundStart + 24], [idxFeb5, count - 1], { ...clamp, easing: Easing.out(Easing.cubic) })
      : seg1
  const maxIdx = Math.max(seg1, seg2)
  const visibleCount = Math.min(count, Math.max(1, Math.floor(maxIdx) + 1))

  const line300 = pts300
    .slice(0, visibleCount)
    .map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.val).toFixed(1)}`)
    .join(' ')
  const line1000 = pts1000
    .slice(0, visibleCount)
    .map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.val).toFixed(1)}`)
    .join(' ')

  const areaPts =
    visibleCount > 1
      ? [
          ...pts300.slice(0, visibleCount).map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.val).toFixed(1)}`),
          ...pts1000
            .slice(0, visibleCount)
            .reverse()
            .map((p, revI) => {
              const i = visibleCount - 1 - revI
              return `${xOf(i).toFixed(1)},${yOf(p.val).toFixed(1)}`
            }),
        ].join(' ')
      : ''

  const xFeb5 = xOf(idxFeb5)
  const y300Feb5 = yOf(pts300[idxFeb5].val)
  const y1000Feb5 = yOf(pts1000[idxFeb5].val)
  const gapOp = interpolate(frame, [scissorAt, scissorAt + 12], [0, 1], clamp)
  const reboundOp = interpolate(frame, [reboundStart + 10, reboundStart + 22], [0, 1], clamp)
  const grids = [75, 85, 95, 100]
  const tickIndices = [0, 8, 16, 24, 27]

  return (
    <div style={{ padding: '24px 30px 24px 42px', position: 'relative' }}>
      {[102, 276, 450].map(hy => (
        <div
          key={hy}
          style={{
            position: 'absolute',
            left: 11,
            top: hy,
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: 'rgba(34, 24, 15, 0.34)',
            boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.45)',
          }}
        />
      ))}

      <RubberStamp text="精准止血" slamFrame={stampFrame} right={30} top={20} />

      <div style={{ borderBottom: '2px solid #262019', paddingBottom: 8, marginBottom: 10 }}>
        <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.12em', color: '#6B5D4D' }}>
          000300.SH vs 000852.SH // 2024.01.02 归一化基期 = 100
        </div>
        <div style={{ fontFamily: SANS, fontSize: 24, fontWeight: 900, color: '#1F1912', marginTop: 2, paddingRight: 140 }}>
          只护大盘权重的副作用：大小盘剪刀差失血
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 4, fontFamily: SANS, fontSize: 14, fontWeight: 700 }}>
        <span style={{ color: '#2B4C7E' }}>━━ 沪深300（权重蓝筹）</span>
        <span style={{ color: '#C92A2A' }}>━━ 中证1000（中小盘流动盘）</span>
        <span style={{ color: '#912018', opacity: gapOp }}>▮ 剪刀差扩至 21.2pct</span>
      </div>

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {grids.map(g => {
          const y = yOf(g)
          return (
            <g key={g}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke={g === 100 ? 'rgba(40,34,26,0.34)' : 'rgba(40,34,26,0.13)'}
                strokeDasharray={g === 100 ? undefined : '4 6'}
                strokeWidth={1}
              />
              <text x={PAD_L - 10} y={y + 4} textAnchor="end" fill="rgba(55,46,36,0.68)" fontFamily={MONO} fontSize={13}>
                {g}
              </text>
            </g>
          )
        })}

        {areaPts && <polygon points={areaPts} fill="rgba(201, 42, 42, 0.14)" />}
        {line300 && <polyline points={line300} fill="none" stroke="#2B4C7E" strokeWidth={3.6} strokeLinejoin="round" />}
        {line1000 && <polyline points={line1000} fill="none" stroke="#C92A2A" strokeWidth={4} strokeLinejoin="round" />}

        {tickIndices.map(idx => (
          <text
            key={idx}
            x={xOf(idx)}
            y={H - 8}
            textAnchor="middle"
            fill={idx === idxFeb5 ? '#B42318' : 'rgba(55,46,36,0.7)'}
            fontFamily={MONO}
            fontWeight={idx === idxFeb5 ? 800 : 400}
            fontSize={12}
          >
            {pts1000[idx].date.slice(5)}
          </text>
        ))}

        {/* 2024-02-05 Scissor Gap Callout */}
        {frame >= scissorAt && (
          <g opacity={gapOp}>
            <line x1={xFeb5} y1={y300Feb5} x2={xFeb5} y2={y1000Feb5} stroke="#B42318" strokeWidth={2.4} strokeDasharray="5 4" />
            <circle cx={xFeb5} cy={y300Feb5} r={5.5} fill="#2B4C7E" />
            <circle cx={xFeb5} cy={y1000Feb5} r={6} fill="#C92A2A" />
            <HandDrawnRedCircle cx={xFeb5} cy={y1000Feb5} rx={24} ry={22} startFrame={scissorAt + 2} duration={14} />

            <rect x={xFeb5 - 196} y={y300Feb5 - 38} width={186} height={28} rx={4} fill="#2B4C7E" />
            <text x={xFeb5 - 103} y={y300Feb5 - 19} textAnchor="middle" fill="#FFF" fontFamily={SANS} fontSize={13} fontWeight={800}>
              02-05 沪深300 +0.65%
            </text>

            <rect x={xFeb5 - 224} y={y1000Feb5 - 16} width={196} height={30} rx={4} fill="#B42318" />
            <text x={xFeb5 - 126} y={y1000Feb5 + 4} textAnchor="middle" fill="#FFF8EE" fontFamily={SANS} fontSize={13} fontWeight={800}>
              02-05 中证1000 -6.16%
            </text>
          </g>
        )}

        {/* 2024-02-06 Rebound Snap Callout */}
        {frame >= reboundStart + 10 && (
          <g opacity={reboundOp}>
            <circle cx={xOf(25)} cy={yOf(pts1000[25].val)} r={5.5} fill="#147D54" />
            <rect x={xOf(25) - 188} y={yOf(pts1000[25].val) - 46} width={180} height={28} rx={4} fill="#147D54" />
            <text x={xOf(25) - 98} y={yOf(pts1000[25].val) - 27} textAnchor="middle" fill="#FFF" fontFamily={SANS} fontSize={13} fontWeight={800}>
              02-06 暴力修复 +6.97%
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

const EtfVolRow: FC<{
  title: string
  code: string
  badge: string
  bars: readonly { date: string; volume: number; pctChg: number }[]
  baseEnter: number
  triggerFrame: number
  accent: string
}> = ({ title, code, badge, bars, baseEnter, triggerFrame, accent }) => {
  const frame = useCurrentFrame()
  const maxV = Math.max(...bars.map(b => b.volume))
  const badgeOp = interpolate(frame, [triggerFrame, triggerFrame + 10], [0, 1], clamp)

  return (
    <div
      style={{
        backgroundColor: 'rgba(10, 15, 22, 0.58)',
        borderRadius: 6,
        padding: '14px 18px 12px',
        border: '1px solid rgba(140, 180, 216, 0.2)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <span style={{ fontFamily: SANS, fontSize: 19, fontWeight: 800, color: '#F5F9FD' }}>{title}</span>
          <span style={{ fontFamily: MONO, fontSize: 13, color: '#8CB4D8', marginLeft: 10 }}>{code}</span>
        </div>
        <div
          style={{
            padding: '4px 12px',
            borderRadius: 4,
            backgroundColor: accent,
            color: '#FFF9F0',
            fontFamily: MONO,
            fontSize: 14,
            fontWeight: 900,
            opacity: badgeOp,
            transform: `scale(${interpolate(badgeOp, [0, 1], [0.85, 1]).toFixed(3)})`,
          }}
        >
          {badge}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${bars.length}, 1fr)`, gap: 10, alignItems: 'end', height: 140 }}>
        {bars.map((b, i) => {
          const isFeb5 = b.date === '2024-02-05'
          const startF = isFeb5 ? triggerFrame - 6 : b.date > '2024-02-05' ? triggerFrame + 6 : baseEnter + 8 + i * 2
          const p = spring({ frame: Math.max(0, frame - startF), fps: 30, config: { damping: 14, stiffness: 180 } })
          const h = Math.max(8, (b.volume / maxV) * 96 * (frame >= startF ? p : 0))
          const wan = Math.round(b.volume / 10000)
          return (
            <div key={b.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  fontFamily: MONO,
                  fontSize: isFeb5 ? 14 : 11,
                  fontWeight: isFeb5 ? 900 : 600,
                  color: isFeb5 ? '#FFD166' : '#94ACC2',
                  opacity: frame >= startF ? Math.min(1, p) : 0,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {wan}万
              </div>
              <div
                style={{
                  width: '68%',
                  height: h,
                  borderRadius: '4px 4px 1px 1px',
                  background: isFeb5 ? `linear-gradient(180deg, #FF7B54 0%, ${accent} 100%)` : 'linear-gradient(180deg, #5F85AB 0%, #385573 100%)',
                  boxShadow: isFeb5 ? '0 0 18px rgba(235, 87, 87, 0.5)' : 'none',
                }}
              />
              <div style={{ fontFamily: MONO, fontSize: 11, color: isFeb5 ? '#FFF3D6' : '#859CB3', fontWeight: isFeb5 ? 800 : 400 }}>
                {b.date.slice(5)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export const Ch2StopBleed2024: FC = () => {
  const frame = useCurrentFrame()
  const schedule = useMemo(() => getChapter('ch2-2024'), [])
  const { byId, duration, subtitleCues } = schedule

  const c1 = byId['c2-01']
  const c2 = byId['c2-02']
  const c3 = byId['c2-03']
  const c4 = byId['c2-04']
  const c5 = byId['c2-05']
  const c6 = byId['c2-06']
  const c7 = byId['c2-07']
  const c8 = byId['c2-08']

  const fChartIn = c1.from + 4
  const fScissor = cueWord(c2, '暴跌6.16%')
  const fRadarIn = c3.from + 4
  const fEtf500 = cueWord(c4, '飙升9.1倍')
  const fEtf1000 = cueWord(c4, '暴增8.1倍')
  const fRadarSweep = c5.from - 6
  const fTicker = c5.from + 2
  const fClipIn = c5.from + 18
  const fHighlight = cueWord(c5, '已于近日')
  const fCompareVerbs = cueWord(c6, '今日')
  const fArrow = cueWord(c6, '近日')
  const fClipSweep = c7.from - 6
  const fComboIn = c7.from + 4
  const fReboundStart = cueWord(c7, '飙涨9.12%') - 8
  const fStickyIn = c8.from + 6
  const fStamp = cueWord(c8, '切进出血点')

  const cameraKeyframes: CameraKeyframe[] = useMemo(
    () => [
      { frame: 0, scale: 1.04, x: 0, y: 0, rotate: 0 },
      { frame: fScissor + 14, scale: 1.15, x: 155, y: 18, rotate: -0.25 },
      { frame: fRadarIn + 20, scale: 1.13, x: -145, y: 16, rotate: 0.25 },
      { frame: fEtf1000 + 14, scale: 1.16, x: -165, y: -12, rotate: 0.25 },
      { frame: fHighlight + 14, scale: 1.18, x: -175, y: 20, rotate: 0.3 },
      { frame: fArrow + 16, scale: 1.07, x: 15, y: 8, rotate: -0.1 },
      { frame: fComboIn + 20, scale: 1.12, x: -125, y: 0, rotate: 0.2 },
      { frame: fStickyIn + 16, scale: 1.07, x: 45, y: -20, rotate: -0.1 },
      { frame: duration - 1, scale: 1.05, x: 0, y: -12, rotate: 0 },
    ],
    [fScissor, fRadarIn, fEtf1000, fHighlight, fArrow, fComboIn, fStickyIn, duration],
  )

  const foleys: FoleyCue[] = useMemo(
    () => [
      { at: 8, sfx: 'folder-flip', vol: 0.62, dur: 22 },
      { at: fChartIn + 2, sfx: 'paper-drop', vol: 0.54, dur: 16 },
      { at: fChartIn + 12, sfx: 'pin-click', vol: 0.42, dur: 10 },
      { at: fScissor, sfx: 'thump-low', vol: 0.52, dur: 18 },
      { at: fRadarIn + 2, sfx: 'paper-slide', vol: 0.5, dur: 18 },
      { at: fEtf500, sfx: 'whoosh-pan', vol: 0.45, dur: 16 },
      { at: fEtf1000, sfx: 'thump-low', vol: 0.48, dur: 18 },
      { at: fRadarSweep, sfx: 'paper-sweep', vol: 0.48, dur: 16 },
      { at: fTicker, sfx: 'ticker-feed', vol: 0.54, dur: 24 },
      { at: fClipIn + 2, sfx: 'paper-slide', vol: 0.48, dur: 16 },
      { at: fClipIn + 12, sfx: 'tape-stick', vol: 0.42, dur: 10 },
      { at: fHighlight, sfx: 'marker-stroke', vol: 0.56, dur: 18 },
      { at: fArrow, sfx: 'marker-stroke', vol: 0.5, dur: 18 },
      { at: fClipSweep, sfx: 'paper-sweep', vol: 0.46, dur: 16 },
      { at: fComboIn + 2, sfx: 'paper-drop', vol: 0.52, dur: 16 },
      { at: fStickyIn + 2, sfx: 'paper-drop', vol: 0.46, dur: 16 },
      { at: fStamp, sfx: 'stamp-slam', vol: 0.68, dur: 16 },
    ],
    [fChartIn, fScissor, fRadarIn, fEtf500, fEtf1000, fRadarSweep, fTicker, fClipIn, fHighlight, fArrow, fClipSweep, fComboIn, fStickyIn, fStamp],
  )

  const chartDim =
    interpolate(frame, [fRadarIn, fRadarIn + 12], [0, 0.52], clamp) *
    interpolate(frame, [fArrow - 4, fArrow + 10], [1, 0], clamp)

  const verbReveal = interpolate(frame, [fCompareVerbs, fCompareVerbs + 12], [0, 1], clamp)
  const reboundMetrics = [
    { label: '沪深300（02-06）', val: '+3.48%', sub: '站上 3,311.69', color: '#B42318' },
    { label: '中证500ETF', val: '+9.12%', sub: '510500 暴力修复', color: '#912018' },
    { label: '中证1000', val: '+6.97%', sub: '止血脱离踩踏区', color: '#147D54' },
  ]

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09' }}>
      <DeskChapterAudio schedule={schedule} foleys={foleys} duckAt={[fHighlight, fStamp]} />

      <DeskCamera keyframes={cameraKeyframes} shakeFrames={[fScissor, fEtf1000, fStamp]}>
        {/* Left Card: Dual-index Scissor Divergence Chart */}
        <ArchivalCard
          enterFrame={fChartIn}
          enterType="drop"
          left={108}
          top={84}
          width={820}
          height={564}
          rotate={-1.3}
          zIndex={12}
          dim={chartDim}
          pin={{ left: 398, top: -10, delay: 10 }}
          surfaceStyle={{
            background: GRID_PAPER_BG,
            border: '1px solid rgba(120, 102, 76, 0.36)',
          }}
        >
          <DualScissorChart
            drawStart={fChartIn + 8}
            scissorAt={fScissor}
            reboundStart={fReboundStart}
            stampFrame={fStamp}
          />
        </ArchivalCard>

        {/* Right Beat 1: ETF Volume Explosion Radar (sweeps right before Ticker/Clipping) */}
        <ArchivalCard
          enterFrame={fRadarIn}
          enterType="slideRight"
          exitFrame={fRadarSweep}
          exitType="sweepRight"
          left={968}
          top={84}
          width={836}
          rotate={1.4}
          zIndex={16}
          pin={{ left: 406, top: -10, delay: 10 }}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #1E2832 0%, #141C24 100%)',
            border: '1px solid rgba(132, 178, 218, 0.34)',
          }}
        >
          <div style={{ padding: '24px 28px 26px', color: '#EEF5FC' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: MONO,
                fontSize: 12,
                color: '#8CB4D8',
                borderBottom: '1px solid rgba(140, 180, 216, 0.25)',
                paddingBottom: 7,
                marginBottom: 14,
              }}
            >
              <span>VOLUME RADAR // 2024-02-05 暴跌日真实放量脚印</span>
              <span>单位：万手</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <EtfVolRow
                title="中证500ETF"
                code="510500.SH"
                badge="02-05 飙升 9.1× · 3,513万手"
                bars={ETF_SURGE_202402.etf500}
                baseEnter={fRadarIn}
                triggerFrame={fEtf500}
                accent="#D9480F"
              />
              <EtfVolRow
                title="中证1000ETF"
                code="512100.SH"
                badge="02-05 暴增 8.1× · 4,938万手"
                bars={ETF_SURGE_202402.etf1000}
                baseEnter={fRadarIn}
                triggerFrame={fEtf1000}
                accent="#B42318"
              />
            </div>
            <div
              style={{
                marginTop: 14,
                padding: '10px 14px',
                borderRadius: 5,
                backgroundColor: 'rgba(255, 209, 102, 0.12)',
                borderLeft: '4px solid #FFD166',
                fontFamily: SANS,
                fontSize: 16,
                fontWeight: 700,
                color: '#FFE59E',
              }}
            >
              异常放量出现在 02-05 暴跌当天，比次日盘中公告早整整一个交易日
            </div>
          </div>
        </ArchivalCard>

        {/* Right Top: 09:57 Breaking TickerSlip (stays above Clipping & Combo cards) */}
        <TickerSlip
          enterFrame={fTicker}
          left={984}
          top={72}
          width={804}
          rotate={-0.6}
          zIndex={24}
          timestamp="2024-02-06 09:57:00 CST // 盘中突发公告"
          headline="中央汇金：已于近日扩大 ETF 增持范围"
        />

        {/* Right Beat 2: Official Clipping + 今日 vs 近日 Comparison (sweeps right before Combo Card) */}
        <ArchivalCard
          enterFrame={fClipIn}
          enterType="slideRight"
          exitFrame={fClipSweep}
          exitType="sweepRight"
          left={968}
          top={202}
          width={830}
          rotate={1.4}
          zIndex={18}
          tapes={[
            { left: 28, top: -13, width: 122, rotate: -15, delay: 8 },
            { right: 26, top: -9, width: 122, rotate: 16, delay: 13 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F6F0E2 0%, #E7DCC6 100%)',
            clipPath: TORN_CLIP,
          }}
        >
          <div style={{ padding: '28px 34px 32px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: MONO,
                fontSize: 13,
                color: '#6E6151',
                borderBottom: '1px solid rgba(40,32,22,0.28)',
                paddingBottom: 8,
                marginBottom: 14,
              }}
            >
              <span>官网公告影印件 · 2024-02-06 09:57 盘中</span>
              <span>FILE #HJ-20240206</span>
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 23, lineHeight: 1.72, color: '#241D16' }}>
              中央汇金公司充分认可当前A股市场配置价值，
              <HighlighterSweep startFrame={fHighlight} duration={16}>
                已于近日扩大交易型开放式指数基金（ETF）增持范围
              </HighlighterSweep>
              ，并将持续加大增持力度、扩大增持规模，坚决维护资本市场平稳运行。
            </div>

            {/* Forensic verb comparison strip */}
            <div
              style={{
                marginTop: 18,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 14,
                opacity: verbReveal,
                transform: `translateY(${((1 - verbReveal) * 14).toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(35, 28, 21, 0.08)',
                  border: '1px solid rgba(35, 28, 21, 0.2)',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#6E5F4E' }}>2023-10-23 公告用词</div>
                <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 900, color: '#33291F', marginTop: 3 }}>
                  “今日”买入 ETF
                </div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#5A4D3E', marginTop: 3 }}>
                  盘后确认，动作锁定当日
                </div>
              </div>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(180, 35, 24, 0.10)',
                  border: '2px solid rgba(180, 35, 24, 0.55)',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#912018', fontWeight: 800 }}>2024-02-06 公告用词</div>
                <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 900, color: '#912018', marginTop: 3 }}>
                  “已于近日”扩大范围
                </div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#6B1D14', marginTop: 3 }}>
                  02-05 暴跌日已提前杀入中小盘
                </div>
              </div>
            </div>
          </div>
        </ArchivalCard>

        {/* Clue arrow linking 近日 clipping back to 02-05 plunge dot */}
        {frame < fClipSweep && (
          <HandDrawnClueArrow startFrame={fArrow} duration={16} fromX={1010} fromY={454} toX={772} toY={532} />
        )}

        {/* Right Beat 3: Combo Punch (Funds + CSRC Trans-lending) & Rebound Metrics */}
        <ArchivalCard
          enterFrame={fComboIn}
          enterType="drop"
          left={968}
          top={202}
          width={830}
          rotate={1.0}
          zIndex={19}
          tapes={[{ right: 34, top: -12, width: 126, rotate: 14, delay: 8 }]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #FAF4E8 0%, #EDE1CC 100%)',
            borderLeft: '5px solid #147D54',
          }}
        >
          <div style={{ padding: '24px 30px 26px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: MONO,
                fontSize: 12,
                color: '#147D54',
                fontWeight: 800,
                borderBottom: '1.5px solid rgba(20, 125, 84, 0.3)',
                paddingBottom: 8,
                marginBottom: 14,
              }}
            >
              <span>COMBO RESPONSE // 资金输血 + 制度堵漏</span>
              <span>2024-02-06 盘中协同</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  padding: '12px 15px',
                  borderRadius: 6,
                  backgroundColor: '#231C15',
                  color: '#FBF3E4',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#FFD166' }}>09:57 · 资金端</div>
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 900, marginTop: 4 }}>汇金扩围承接中小盘</div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#D7C7AE', marginTop: 4 }}>
                  中证500 / 1000 失血口获海量买盘
                </div>
              </div>
              <div
                style={{
                  padding: '12px 15px',
                  borderRadius: 6,
                  backgroundColor: '#133C2C',
                  color: '#F1FBF6',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#8CE99A' }}>午间 · 制度端</div>
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 900, marginTop: 4 }}>证监会暂停新增转融券</div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#C3EAD4', marginTop: 4 }}>
                  切断融券抛压通道，同步坚定支持汇金
                </div>
              </div>
            </div>

            {/* Trio rebound numbers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 14 }}>
              {reboundMetrics.map((m, idx) => {
                const mf = fReboundStart + idx * 5
                const p = spring({ frame: Math.max(0, frame - mf), fps: 30, config: { damping: 14, stiffness: 190 } })
                return (
                  <div
                    key={m.label}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 6,
                      backgroundColor: 'rgba(255,252,245,0.85)',
                      border: '1px solid rgba(80, 66, 46, 0.22)',
                      textAlign: 'center',
                      opacity: frame >= mf ? Math.min(1, p) : 0,
                      transform: `translateY(${frame >= mf ? (1 - p) * 16 : 16}px)`,
                    }}
                  >
                    <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: '#584B3C' }}>{m.label}</div>
                    <div
                      style={{
                        fontFamily: MONO,
                        fontSize: 32,
                        fontWeight: 900,
                        color: m.color,
                        marginTop: 4,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {m.val}
                    </div>
                    <div style={{ fontFamily: SANS, fontSize: 13, color: '#6E6050', marginTop: 2 }}>{m.sub}</div>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 6,
                backgroundColor: 'rgba(20, 125, 84, 0.10)',
                border: '1px solid rgba(20, 125, 84, 0.3)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700, color: '#133C2C' }}>
                一个月后（2024-03-06）沪深300收复
              </span>
              <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 900, color: '#147D54', fontVariantNumeric: 'tabular-nums' }}>
                3,551.05 点（+14.2%）
              </span>
            </div>
          </div>
        </ArchivalCard>

        {/* Bottom-left Sticky Note: Insight 02 */}
        <ArchivalCard
          enterFrame={fStickyIn}
          enterType="pop"
          left={140}
          top={680}
          width={760}
          rotate={-0.9}
          zIndex={24}
          tapes={[{ left: 310, top: -15, width: 138, rotate: -2, delay: 6 }]}
          surfaceStyle={{
            background: 'linear-gradient(170deg, #FFF3B0 0%, #F4DB7D 100%)',
            borderBottom: '4px solid rgba(154, 118, 28, 0.35)',
          }}
        >
          <div style={{ padding: '20px 28px 22px' }}>
            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 800, color: '#7D5408', letterSpacing: '0.1em' }}>
              INSIGHT 02 // 第二战止血规律
            </div>
            <div style={{ fontFamily: SANS, fontSize: 25, fontWeight: 900, color: '#241806', marginTop: 6, lineHeight: 1.36 }}>
              单拉权重易致大小盘割裂，资金切进出血点叠加制度堵漏，才算真正接住流动性踩踏
            </div>
          </div>
        </ArchivalCard>
      </DeskCamera>

      <FolderChapterCover
        caseCode="CASE 02"
        period="2024.02"
        title="精准止血"
        subtitle="中小盘失血 9 倍放量脚印与“资金 + 制度”组合拳"
      />
      <DeskSubtitles cues={subtitleCues} />
    </AbsoluteFill>
  )
}