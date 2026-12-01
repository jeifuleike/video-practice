import type { FC } from 'react'
import { useMemo } from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from 'remotion'
import { ArchivalCard } from '../components/desk/ArchivalCard'
import { DeskCamera, type CameraKeyframe } from '../components/desk/DeskCamera'
import {
  DeskChapterAudio,
  DeskOhlcChart,
  DeskSubtitles,
  FolderChapterCover,
  GRID_PAPER_BG,
  MONO,
  SANS,
  SERIF,
  TORN_CLIP,
  type FoleyCue,
} from '../components/desk/DeskCommon'
import { HighlighterSweep } from '../components/desk/HandAnnotation'
import { CSI300_CH1_OCT_TO_FEB, ETF_SURGE_202402, FOUR_BANKS_20231011 } from '../data/fullFilmData'
import { clamp } from '../lib/anim'
import { cueWord, getChapter } from '../lib/fullTimeline'

export const Ch1Trial2023: FC = () => {
  const frame = useCurrentFrame()
  const schedule = useMemo(() => getChapter('ch1-2023'), [])
  const { byId, duration, subtitleCues } = schedule

  const c1 = byId['c1-01']
  const c2 = byId['c1-02']
  const c3 = byId['c1-03']
  const c4 = byId['c1-04']
  const c5 = byId['c1-05']
  const c6 = byId['c1-06']
  const c7 = byId['c1-07']
  const c8 = byId['c1-08']

  const fBanksIn = c1.from + 4
  const fBanksList = c2.from + 2
  const fTotalBadge = cueWord(c2, '1.08亿股')
  const fChartIn = c3.from - 6
  const fOnly095 = cueWord(c3, '仅涨0.95%')
  const fBreak3500 = cueWord(c3, '跌穿3500点')
  const fBanksSweep = c4.from - 6
  const fClipIn = c4.from + 4
  const fEtfHighlight = cueWord(c4, '今日买入ETF')
  const fBlueprintIn = c5.from + 4
  const fVolSurge = cueWord(c6, '2710万手')
  const fGrindStart = c7.from + 2
  const fLow3108 = cueWord(c7, '3108点')
  const fStickyIn = c8.from + 8
  const fStamp = cueWord(c8, '托底缓跌')

  const idxOct23 = CSI300_CH1_OCT_TO_FEB.findIndex(b => b.date === '2023-10-23')
  const labelDates = useMemo(
    () => [
      '2023-10-11',
      '2023-10-23',
      CSI300_CH1_OCT_TO_FEB[Math.floor(CSI300_CH1_OCT_TO_FEB.length * 0.42)].date,
      CSI300_CH1_OCT_TO_FEB[Math.floor(CSI300_CH1_OCT_TO_FEB.length * 0.72)].date,
      '2024-02-02',
    ],
    [],
  )

  const cameraKeyframes: CameraKeyframe[] = useMemo(
    () => [
      { frame: 0, scale: 1.04, x: 0, y: 0, rotate: 0 },
      { frame: fBanksIn + 18, scale: 1.13, x: 145, y: 24, rotate: -0.25 },
      { frame: fChartIn + 22, scale: 1.12, x: -135, y: 20, rotate: 0.2 },
      { frame: fClipIn + 18, scale: 1.16, x: 165, y: 42, rotate: -0.3 },
      { frame: fBlueprintIn + 22, scale: 1.12, x: 120, y: -32, rotate: -0.15 },
      { frame: fVolSurge + 16, scale: 1.15, x: 125, y: -50, rotate: -0.1 },
      { frame: fGrindStart + 18, scale: 1.14, x: -145, y: 24, rotate: 0.25 },
      { frame: fStickyIn + 16, scale: 1.08, x: -86, y: -22, rotate: 0.1 },
      { frame: duration - 1, scale: 1.05, x: -24, y: -10, rotate: 0 },
    ],
    [fBanksIn, fChartIn, fClipIn, fBlueprintIn, fVolSurge, fGrindStart, fStickyIn, duration],
  )

  const foleys: FoleyCue[] = useMemo(
    () => [
      { at: 8, sfx: 'folder-flip', vol: 0.62, dur: 22 },
      { at: fBanksIn + 2, sfx: 'paper-drop', vol: 0.52, dur: 16 },
      { at: fBanksIn + 12, sfx: 'pin-click', vol: 0.42, dur: 10 },
      { at: fChartIn + 2, sfx: 'paper-slide', vol: 0.5, dur: 18 },
      { at: fBreak3500, sfx: 'thump-low', vol: 0.45, dur: 18 },
      { at: fBanksSweep, sfx: 'paper-sweep', vol: 0.48, dur: 16 },
      { at: fClipIn + 2, sfx: 'paper-slide', vol: 0.5, dur: 18 },
      { at: fClipIn + 12, sfx: 'tape-stick', vol: 0.42, dur: 12 },
      { at: fEtfHighlight, sfx: 'marker-stroke', vol: 0.56, dur: 18 },
      { at: fBlueprintIn + 2, sfx: 'paper-drop', vol: 0.5, dur: 16 },
      { at: fVolSurge, sfx: 'whoosh-pan', vol: 0.44, dur: 18 },
      { at: fLow3108, sfx: 'thump-low', vol: 0.55, dur: 20 },
      { at: fStickyIn + 2, sfx: 'paper-drop', vol: 0.48, dur: 16 },
      { at: fStamp, sfx: 'stamp-slam', vol: 0.68, dur: 16 },
    ],
    [fBanksIn, fChartIn, fBreak3500, fBanksSweep, fClipIn, fEtfHighlight, fBlueprintIn, fVolSurge, fLow3108, fStickyIn, fStamp],
  )

  const chartDim =
    interpolate(frame, [fClipIn, fClipIn + 12], [0, 0.58], clamp) *
    interpolate(frame, [fGrindStart - 4, fGrindStart + 10], [1, 0], clamp)
  const leftDim = interpolate(frame, [fGrindStart, fGrindStart + 14], [0, 0.45], clamp)

  const etfMaxVol = Math.max(...ETF_SURGE_202402.etf300.map(d => d.volume))

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09' }}>
      <DeskChapterAudio schedule={schedule} foleys={foleys} duckAt={[fEtfHighlight, fStamp]} />

      <DeskCamera keyframes={cameraKeyframes} shakeFrames={[fBreak3500, fLow3108, fStamp]}>
        {/* Card 1: Four Banks 2023-10-11 dossier (sweeps left on c1-04) */}
        <ArchivalCard
          enterFrame={fBanksIn}
          enterType="drop"
          exitFrame={fBanksSweep}
          exitType="sweepLeft"
          left={112}
          top={96}
          width={790}
          rotate={-1.5}
          zIndex={14}
          pin={{ left: 382, top: -10, delay: 10 }}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F8F3E6 0%, #EADEC8 100%)',
            border: '1px solid rgba(112, 92, 66, 0.4)',
          }}
        >
          <div style={{ padding: '28px 34px 30px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: MONO,
                fontSize: 13,
                color: '#6E5F4E',
                borderBottom: '2px solid #241D16',
                paddingBottom: 8,
                marginBottom: 14,
              }}
            >
              <span>ARCHIVE #HJ-20231011 // 盘后同步公告</span>
              <span>时隔八年再度出手</span>
            </div>
            <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 900, color: '#1C1610', marginBottom: 18 }}>
              四大行精确增持底稿（单位：股）
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {FOUR_BANKS_20231011.map((bank, i) => {
                const rf = fBanksList + i * 7
                const p = spring({ frame: Math.max(0, frame - rf), fps: 30, config: { damping: 16, stiffness: 200 } })
                const show = frame >= rf
                return (
                  <div
                    key={bank.code}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '150px 100px 1fr 138px',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: 6,
                      backgroundColor: 'rgba(255, 252, 244, 0.72)',
                      border: '1px solid rgba(90, 74, 52, 0.22)',
                      opacity: show ? p : 0,
                      transform: `translateX(${show ? (1 - p) * -28 : -28}px)`,
                    }}
                  >
                    <span style={{ fontFamily: SANS, fontSize: 22, fontWeight: 800, color: '#1F1811' }}>{bank.name}</span>
                    <span style={{ fontFamily: MONO, fontSize: 15, color: '#6E6050' }}>{bank.code}</span>
                    <span
                      style={{
                        fontFamily: MONO,
                        fontSize: 22,
                        fontWeight: 800,
                        color: '#912018',
                        textAlign: 'right',
                        paddingRight: 18,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      +{bank.shares}
                    </span>
                    <span style={{ fontFamily: MONO, fontSize: 13, color: '#5A4D3E', textAlign: 'right' }}>{bank.filing}</span>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                marginTop: 18,
                padding: '13px 18px',
                borderRadius: 6,
                backgroundColor: '#231C15',
                color: '#FBF3E4',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                opacity: interpolate(frame, [fTotalBadge, fTotalBadge + 10], [0, 1], clamp),
                transform: `scale(${interpolate(frame, [fTotalBadge, fTotalBadge + 10], [0.95, 1], clamp).toFixed(3)})`,
              }}
            >
              <span style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, color: '#E8D7BC' }}>
                四行合计增持（公告未披露金额）
              </span>
              <span style={{ fontFamily: MONO, fontSize: 28, fontWeight: 900, color: '#FFD166', fontVariantNumeric: 'tabular-nums' }}>
                1.0815 亿股
              </span>
            </div>
          </div>
        </ArchivalCard>

        {/* Card 2: Right CSI 300 2023.10 -> 2024.02 OHLC chart */}
        <ArchivalCard
          enterFrame={fChartIn}
          enterType="slideRight"
          left={958}
          top={96}
          width={830}
          height={550}
          rotate={1.4}
          zIndex={12}
          dim={chartDim}
          pin={{ left: 402, top: -10, delay: 11 }}
          surfaceStyle={{
            background: GRID_PAPER_BG,
            border: '1px solid rgba(120, 102, 76, 0.36)',
          }}
        >
          <DeskOhlcChart
            kicker="000300.SH · 日线实盘档案 · 2023.10 — 2024.02（84个交易日）"
            title="护底未改趋势：增持后仍阴跌三个多月"
            bars={CSI300_CH1_OCT_TO_FEB}
            gridLevels={[3100, 3300, 3500, 3700]}
            labelDates={labelDates}
            revealSegments={[
              { fromFrame: fChartIn + 6, toFrame: fBreak3500 + 4, fromIdx: 0, toIdx: idxOct23 + 1 },
              { fromFrame: fGrindStart, toFrame: fLow3108 + 12, fromIdx: idxOct23 + 1, toIdx: CSI300_CH1_OCT_TO_FEB.length },
            ]}
            highlightDates={{
              '2023-10-12': '#C98212',
              '2023-10-23': '#D92D20',
              '2024-02-02': '#912018',
            }}
            milestones={[
              { date: '2023-10-12', label: '10-12 仅涨 +0.95%', atFrame: fOnly095, color: '#B5700A', dx: 18, dy: -46 },
              {
                date: '2023-10-23',
                label: '10-23 跌穿3500点',
                atFrame: fBreak3500,
                color: '#C92A2A',
                dx: 24,
                dy: -24,
                circleAt: fBreak3500 + 4,
              },
              {
                date: '2024-02-02',
                label: '02-02 最低 3108.35',
                atFrame: fLow3108,
                color: '#912018',
                dx: -182,
                dy: -68,
                circleAt: fLow3108 + 5,
              },
            ]}
            stampText="护底 ≠ 反转"
            stampFrame={fStamp}
            width={756}
            height={404}
          />
        </ArchivalCard>

        {/* Card 3: 2023-10-23 Evening Huijin ETF clipping (replaces Four Banks card on left top) */}
        <ArchivalCard
          enterFrame={fClipIn}
          enterType="slideLeft"
          left={112}
          top={78}
          width={790}
          rotate={-1.3}
          zIndex={18}
          dim={leftDim}
          tapes={[
            { left: 28, top: -14, width: 122, rotate: -15, delay: 8 },
            { right: 26, top: -10, width: 122, rotate: 16, delay: 13 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F6F0E2 0%, #E7DCC6 100%)',
            clipPath: TORN_CLIP,
          }}
        >
          <div style={{ padding: '30px 36px 34px' }}>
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
              <span>官网公告影印件 · 2023-10-23 19:00 盘后</span>
              <span>FILE #HJ-20231023</span>
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 27, fontWeight: 900, color: '#19140F', marginBottom: 12 }}>
              中央汇金公司公告（十二天后切换工具）
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 24, lineHeight: 1.72, color: '#241D16' }}>
              中央汇金公司
              <HighlighterSweep startFrame={fEtfHighlight} duration={16}>
                今日买入交易型开放式指数基金（ETF）
              </HighlighterSweep>
              ，并将在未来继续增持。
            </div>
          </div>
        </ArchivalCard>

        {/* Card 4: ETF basket mechanism + 510300 volume surge (left bottom) */}
        <ArchivalCard
          enterFrame={fBlueprintIn}
          enterType="slideBottom"
          left={122}
          top={412}
          width={778}
          rotate={0.9}
          zIndex={16}
          dim={leftDim}
          pin={{ left: 376, top: -10, delay: 10 }}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #1E2832 0%, #151D26 100%)',
            border: '1px solid rgba(132, 178, 218, 0.32)',
          }}
        >
          <div style={{ padding: '24px 30px 26px', color: '#EEF5FC' }}>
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
              <span>MECHANISM BLUEPRINT // 买个股 → 买宽基 ETF</span>
              <span>510300.SH 日成交量</span>
            </div>

            {/* Mechanism comparison pills */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 44px 1fr', alignItems: 'center', gap: 8, marginBottom: 18 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#A5B7C9' }}>PHASE 1 · 10.11</div>
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 800, color: '#F2F6FA', marginTop: 2 }}>
                  直买四大行个股
                </div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#AFC2D4', marginTop: 3 }}>
                  仅托住 4 只银行权重
                </div>
              </div>
              <div style={{ textAlign: 'center', fontFamily: MONO, fontSize: 26, fontWeight: 900, color: '#FFD166' }}>→</div>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(255, 209, 102, 0.13)',
                  border: '1px solid rgba(255, 209, 102, 0.45)',
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#FFD166' }}>PHASE 2 · 10.23</div>
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 800, color: '#FFF8E6', marginTop: 2 }}>
                  宽基 ETF 一键承接
                </div>
                <div style={{ fontFamily: SANS, fontSize: 14, color: '#F3DFB0', marginTop: 3 }}>
                  覆盖一篮子核心权重，容量骤增
                </div>
              </div>
            </div>

            {/* Real 5-day 510300 volume bars */}
            <div
              style={{
                backgroundColor: 'rgba(10, 15, 22, 0.55)',
                borderRadius: 6,
                padding: '14px 18px 12px',
                border: '1px solid rgba(140, 180, 216, 0.18)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <span style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700, color: '#D4E4F4' }}>
                  华泰柏瑞沪深300ETF（510300）成交量变化
                </span>
                <span style={{ fontFamily: MONO, fontSize: 14, fontWeight: 800, color: '#FFD166' }}>
                  10-23 放量至 2,710 万手（+55.7%）
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14, alignItems: 'end', height: 148 }}>
                {ETF_SURGE_202402.etf300.map((bar, idx) => {
                  const isSpike = bar.date === '2023-10-23'
                  const growStart = isSpike ? fVolSurge - 4 : fBlueprintIn + 14 + idx * 3
                  const p = spring({
                    frame: Math.max(0, frame - growStart),
                    fps: 30,
                    config: { damping: 14, stiffness: 170 },
                  })
                  const barH = Math.max(12, (bar.volume / etfMaxVol) * 102 * (frame >= growStart ? p : 0))
                  const wan = Math.round(bar.volume / 10000)
                  return (
                    <div key={bar.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                      <div
                        style={{
                          fontFamily: MONO,
                          fontSize: isSpike ? 15 : 13,
                          fontWeight: isSpike ? 900 : 600,
                          color: isSpike ? '#FFD166' : '#9EB6CC',
                          opacity: frame >= growStart ? Math.min(1, p) : 0,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {wan}万
                      </div>
                      <div
                        style={{
                          width: '62%',
                          height: barH,
                          borderRadius: '4px 4px 1px 1px',
                          background: isSpike
                            ? 'linear-gradient(180deg, #FF6B57 0%, #C92A2A 100%)'
                            : 'linear-gradient(180deg, #6288AE 0%, #3E5C7A 100%)',
                          boxShadow: isSpike ? '0 0 18px rgba(235, 87, 87, 0.45)' : 'none',
                        }}
                      />
                      <div style={{ fontFamily: MONO, fontSize: 12, color: isSpike ? '#FFF2D6' : '#8BA1B8' }}>
                        {bar.date.slice(5)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </ArchivalCard>

        {/* Card 5: Bottom-right analytical takeaway sticky note */}
        <ArchivalCard
          enterFrame={fStickyIn}
          enterType="pop"
          left={1016}
          top={678}
          width={728}
          rotate={-1.1}
          zIndex={24}
          tapes={[{ left: 296, top: -15, width: 136, rotate: 2, delay: 6 }]}
          surfaceStyle={{
            background: 'linear-gradient(170deg, #FFF3B0 0%, #F4DB7D 100%)',
            borderBottom: '4px solid rgba(154, 118, 28, 0.35)',
          }}
        >
          <div style={{ padding: '22px 30px 24px' }}>
            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 800, color: '#7D5408', letterSpacing: '0.1em' }}>
              INSIGHT 01 // 第一战复盘结论
            </div>
            <div style={{ fontFamily: SANS, fontSize: 27, fontWeight: 900, color: '#241806', marginTop: 6, lineHeight: 1.35 }}>
              第一脚入场重在“托底缓跌”，护住底线并不等于立刻见底反转
            </div>
            <div style={{ fontFamily: SANS, fontSize: 18, fontWeight: 600, color: '#4E3910', marginTop: 8 }}>
              宽基 ETF 拉大了资金承载力，但在趋势扭转前仍需防范长达数月的磨底波动。
            </div>
          </div>
        </ArchivalCard>
      </DeskCamera>

      <FolderChapterCover
        caseCode="CASE 01"
        period="2023.10"
        title="试探遇阻"
        subtitle="从精确增持四大行，到首次切换宽基 ETF 承接权重"
      />
      <DeskSubtitles cues={subtitleCues} />
    </AbsoluteFill>
  )
}