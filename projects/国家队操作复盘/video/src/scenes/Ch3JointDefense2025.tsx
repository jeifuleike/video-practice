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
  TORN_CLIP,
  type FoleyCue,
} from '../components/desk/DeskCommon'
import { HighlighterSweep } from '../components/desk/HandAnnotation'
import { CSI300_CH3_2025Q2, ETF300_CH3_2025Q2 } from '../data/fullFilmData'
import { clamp } from '../lib/anim'
import { cueWord, getChapter } from '../lib/fullTimeline'

export const Ch3JointDefense2025: FC = () => {
  const frame = useCurrentFrame()
  const schedule = useMemo(() => getChapter('ch3-2025'), [])
  const { byId, duration, subtitleCues } = schedule

  const c1 = byId['c3-01']
  const c2 = byId['c3-02']
  const c3 = byId['c3-03']
  const c4 = byId['c3-04']
  const c5 = byId['c3-05']
  const c6 = byId['c3-06']
  const c7 = byId['c3-07']
  const c8 = byId['c3-08']

  const fChartIn = c1.from + 4
  const fCrisisIn = c2.from + 2
  const fCrash705 = cueWord(c2, '重挫7.05%')
  const fVol6561 = cueWord(c2, '6561万手')
  const fCrisisSweep = c3.from - 6
  const fMatrixIn = c3.from + 4
  const fRow1 = c4.from + 2
  const fRow2 = cueWord(c4, '中国诚通')
  const fRow3 = c5.from + 2
  const fHlWill = cueWord(c5, '将以')
  const fRow4 = c6.from + 2
  const fHlPboc = cueWord(c6, '必要时')
  const fRecoveryStart = c7.from + 4
  const fBack3831 = cueWord(c7, '3831点')
  const fStickyIn = c8.from + 2
  const fVerb1 = cueWord(c8, '已增持')
  const fVerb2 = cueWord(c8, '将以800亿')
  const fVerb3 = cueWord(c8, '必要时再贷款')
  const fStamp = fVerb3

  const idxCrash = CSI300_CH3_2025Q2.findIndex(b => b.date === '2025-04-07')
  const labelDates = useMemo(
    () => [
      CSI300_CH3_2025Q2[0].date,
      '2025-04-03',
      '2025-04-07',
      CSI300_CH3_2025Q2[20].date,
      CSI300_CH3_2025Q2[CSI300_CH3_2025Q2.length - 1].date,
    ],
    [],
  )

  const cameraKeyframes: CameraKeyframe[] = useMemo(
    () => [
      { frame: 0, scale: 1.04, x: 0, y: 0, rotate: 0 },
      { frame: fCrash705 + 12, scale: 1.13, x: 135, y: 18, rotate: -0.25 },
      { frame: fVol6561 + 14, scale: 1.14, x: -145, y: 10, rotate: 0.2 },
      { frame: fMatrixIn + 18, scale: 1.12, x: -148, y: 20, rotate: 0.2 },
      { frame: fRow3 + 16, scale: 1.15, x: -168, y: -12, rotate: 0.25 },
      { frame: fRow4 + 16, scale: 1.16, x: -172, y: -38, rotate: 0.2 },
      { frame: fRecoveryStart + 18, scale: 1.13, x: 140, y: 14, rotate: -0.2 },
      { frame: fStickyIn + 16, scale: 1.06, x: 18, y: -16, rotate: 0 },
      { frame: duration - 1, scale: 1.05, x: 0, y: -10, rotate: 0 },
    ],
    [fCrash705, fVol6561, fMatrixIn, fRow3, fRow4, fRecoveryStart, fStickyIn, duration],
  )

  const foleys: FoleyCue[] = useMemo(
    () => [
      { at: 8, sfx: 'folder-flip', vol: 0.62, dur: 22 },
      { at: fChartIn + 2, sfx: 'paper-drop', vol: 0.52, dur: 16 },
      { at: fChartIn + 12, sfx: 'pin-click', vol: 0.42, dur: 10 },
      { at: fCrisisIn + 2, sfx: 'paper-slide', vol: 0.5, dur: 16 },
      { at: fCrash705, sfx: 'thump-low', vol: 0.58, dur: 20 },
      { at: fVol6561, sfx: 'whoosh-pan', vol: 0.46, dur: 18 },
      { at: fCrisisSweep, sfx: 'paper-sweep', vol: 0.48, dur: 16 },
      { at: fMatrixIn + 2, sfx: 'paper-drop', vol: 0.52, dur: 16 },
      { at: fRow1, sfx: 'pin-click', vol: 0.4, dur: 10 },
      { at: fRow2, sfx: 'pin-click', vol: 0.4, dur: 10 },
      { at: fRow3, sfx: 'pin-click', vol: 0.44, dur: 10 },
      { at: fHlWill, sfx: 'marker-stroke', vol: 0.55, dur: 18 },
      { at: fRow4, sfx: 'thump-low', vol: 0.56, dur: 20 },
      { at: fHlPboc, sfx: 'marker-stroke', vol: 0.58, dur: 18 },
      { at: fBack3831, sfx: 'whoosh-pan', vol: 0.44, dur: 16 },
      { at: fStickyIn + 2, sfx: 'paper-drop', vol: 0.48, dur: 16 },
      { at: fStamp, sfx: 'stamp-slam', vol: 0.68, dur: 16 },
    ],
    [fChartIn, fCrisisIn, fCrash705, fVol6561, fCrisisSweep, fMatrixIn, fRow1, fRow2, fRow3, fHlWill, fRow4, fHlPboc, fBack3831, fStickyIn, fStamp],
  )

  const chartDim =
    interpolate(frame, [fMatrixIn, fMatrixIn + 12], [0, 0.55], clamp) *
    interpolate(frame, [fRecoveryStart - 4, fRecoveryStart + 10], [1, 0], clamp)

  const etfBars = ETF300_CH3_2025Q2.slice(0, 6)
  const etfMaxV = Math.max(...etfBars.map(b => b.volume))

  const rows = [
    {
      at: fRow1,
      time: '04-07 15:19 · 尾盘',
      entity: '中央汇金',
      badge: '已执行',
      badgeBg: '#147D54',
      border: '#147D54',
      body: (
        <>
          公告<strong>已再次增持 ETF</strong>，次日盘前答记者问首次亮明<strong>“国家队 · 类‘平准基金’”</strong>定位。
        </>
      ),
    },
    {
      at: fRow2,
      time: '04-07 盘后 / 04-08 续告',
      entity: '中国诚通',
      badge: '已执行',
      badgeBg: '#147D54',
      border: '#147D54',
      body: (
        <>
          旗下诚通金控与诚旸投资<strong>连续两日大额增持</strong> ETF 与中央企业上市公司股票。
        </>
      ),
    },
    {
      at: fRow3,
      time: '04-07 晚间 → 04-08 00:40',
      entity: '中国国新',
      badge: '已增持 + 后续计划',
      badgeBg: '#B5700A',
      border: '#D98A16',
      body: (
        <>
          晚间先增持央企与科技股，盘前再发后续额度：
          <HighlighterSweep startFrame={fHlWill} duration={16}>
            将以专项再贷款方式增持，首批金额 800 亿元
          </HighlighterSweep>
          。
        </>
      ),
    },
    {
      at: fRow4,
      time: '04-08 09:18 · 盘前王牌',
      entity: '中国人民银行',
      badge: '有条件信用背书',
      badgeBg: '#B42318',
      border: '#B42318',
      body: (
        <>
          坚定支持汇金加大增持力度，并在
          <HighlighterSweep startFrame={fHlPboc} duration={16}>
            必要时向中央汇金提供充足的再贷款支持
          </HighlighterSweep>
          。
        </>
      ),
    },
  ]

  const verbs = [
    { at: fVerb1, tag: '① 已增持', meaning: '真金白银落袋', sub: '汇金 / 诚通 / 国新实单', col: '#147D54' },
    { at: fVerb2, tag: '② 将以 800 亿', meaning: '后续计划额度', sub: '国新专项再贷款口径', col: '#B5700A' },
    { at: fVerb3, tag: '③ 必要时再贷款', meaning: '无限信用底牌', sub: '央行锁定流动性底线', col: '#B42318' },
  ]

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09' }}>
      <DeskChapterAudio schedule={schedule} foleys={foleys} duckAt={[fHlWill, fHlPboc, fStamp]} />

      <DeskCamera keyframes={cameraKeyframes} shakeFrames={[fCrash705, fRow4, fStamp]}>
        {/* Left Card: 2025 Q2 CSI 300 Crash & Recovery OHLC Chart */}
        <ArchivalCard
          enterFrame={fChartIn}
          enterType="drop"
          left={104}
          top={88}
          width={820}
          height={552}
          rotate={-1.3}
          zIndex={12}
          dim={chartDim}
          pin={{ left: 398, top: -10, delay: 10 }}
          surfaceStyle={{
            background: GRID_PAPER_BG,
            border: '1px solid rgba(120, 102, 76, 0.36)',
          }}
        >
          <DeskOhlcChart
            kicker="000300.SH · 日线实盘档案 · 2025.03.20 — 2025.05.07（31个交易日）"
            title="黑色星期一重挫 7.05%，联军亮牌后一月收复失地"
            bars={CSI300_CH3_2025Q2}
            gridLevels={[3500, 3650, 3800, 3950]}
            labelDates={labelDates}
            revealSegments={[
              { fromFrame: fChartIn + 6, toFrame: fCrash705 + 6, fromIdx: 0, toIdx: idxCrash + 1 },
              { fromFrame: fRecoveryStart, toFrame: fBack3831 + 10, fromIdx: idxCrash + 1, toIdx: CSI300_CH3_2025Q2.length },
            ]}
            highlightDates={{
              '2025-04-07': '#B42318',
              '2025-04-08': '#147D54',
              '2025-05-07': '#147D54',
            }}
            milestones={[
              {
                date: '2025-04-07',
                label: '04-07 重挫 -7.05%',
                atFrame: fCrash705,
                color: '#B42318',
                dx: 20,
                dy: -54,
                circleAt: fCrash705 + 4,
              },
              {
                date: '2025-04-08',
                label: '04-08 连涨企稳',
                atFrame: fRecoveryStart + 4,
                color: '#147D54',
                dx: 22,
                dy: 18,
              },
              {
                date: '2025-05-07',
                label: '05-07 回升至 3831点',
                atFrame: fBack3831,
                color: '#147D54',
                dx: -180,
                dy: -58,
                circleAt: fBack3831 + 4,
              },
            ]}
            stampText="信用锚定预期"
            stampFrame={fStamp}
            width={748}
            height={406}
          />
        </ArchivalCard>

        {/* Right Beat 1: Black Monday Crisis Slip (sweeps right before Matrix drops) */}
        <ArchivalCard
          enterFrame={fCrisisIn}
          enterType="slideRight"
          exitFrame={fCrisisSweep}
          exitType="sweepRight"
          left={966}
          top={88}
          width={838}
          rotate={1.5}
          zIndex={16}
          tapes={[
            { left: 30, top: -13, width: 120, rotate: -14, delay: 8 },
            { right: 28, top: -10, width: 120, rotate: 16, delay: 12 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #FAF1E8 0%, #EFE0D1 100%)',
            borderLeft: '6px solid #B42318',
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
                color: '#8A2418',
                fontWeight: 800,
                borderBottom: '1.5px solid rgba(180,35,24,0.34)',
                paddingBottom: 8,
                marginBottom: 14,
              }}
            >
              <span>CRISIS TAPE // 2025-04-07 外部关税冲击</span>
              <span>黑色星期一</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18 }}>
              <div style={{ padding: '14px 18px', borderRadius: 6, backgroundColor: 'rgba(180,35,24,0.09)', border: '1px solid rgba(180,35,24,0.3)' }}>
                <div style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700, color: '#5A322C' }}>沪深300（000300.SH）</div>
                <div style={{ fontFamily: MONO, fontSize: 42, fontWeight: 900, color: '#B42318', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  -7.05%
                </div>
                <div style={{ fontFamily: MONO, fontSize: 13, color: '#6E5049' }}>收盘 3,589.44（跌 272 点）</div>
              </div>
              <div style={{ padding: '14px 18px', borderRadius: 6, backgroundColor: 'rgba(145,32,24,0.14)', border: '1px solid rgba(145,32,24,0.4)' }}>
                <div style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700, color: '#5A241E' }}>中证1000（000852.SH）</div>
                <div style={{ fontFamily: MONO, fontSize: 42, fontWeight: 900, color: '#912018', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  -11.39%
                </div>
                <div style={{ fontFamily: MONO, fontSize: 13, color: '#6E423B' }}>收盘 5,496.44（恐慌踩踏）</div>
              </div>
            </div>

            {/* Real 510300 6-day volume explosion bars */}
            <div
              style={{
                backgroundColor: '#1B232C',
                borderRadius: 6,
                padding: '16px 20px 14px',
                color: '#EEF4FA',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                <span style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700 }}>沪深300ETF（510300）单日爆量</span>
                <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 900, color: '#FFD166' }}>
                  6,561 万手（约平时 5.9 倍）
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${etfBars.length}, 1fr)`, gap: 12, alignItems: 'end', height: 150 }}>
                {etfBars.map((b, i) => {
                  const isShock = b.date === '2025-04-07' || b.date === '2025-04-08'
                  const startF = b.date === '2025-04-07' ? fVol6561 - 8 : b.date > '2025-04-07' ? fVol6561 + 2 + (i - 4) * 5 : fCrisisIn + 8 + i * 2
                  const p = spring({ frame: Math.max(0, frame - startF), fps: 30, config: { damping: 14, stiffness: 180 } })
                  const h = Math.max(10, (b.volume / etfMaxV) * 104 * (frame >= startF ? p : 0))
                  const wan = Math.round(b.volume / 10000)
                  return (
                    <div key={b.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                      <div
                        style={{
                          fontFamily: MONO,
                          fontSize: isShock ? 14 : 11,
                          fontWeight: isShock ? 900 : 600,
                          color: b.date === '2025-04-07' ? '#FFD166' : '#9BB3C9',
                          opacity: frame >= startF ? Math.min(1, p) : 0,
                        }}
                      >
                        {wan}万
                      </div>
                      <div
                        style={{
                          width: '66%',
                          height: h,
                          borderRadius: '4px 4px 1px 1px',
                          background:
                            b.date === '2025-04-07'
                              ? 'linear-gradient(180deg, #FF6B57 0%, #B42318 100%)'
                              : b.date === '2025-04-08'
                                ? 'linear-gradient(180deg, #F59F00 0%, #C97A00 100%)'
                                : 'linear-gradient(180deg, #5F85AB 0%, #3A5673 100%)',
                        }}
                      />
                      <div style={{ fontFamily: MONO, fontSize: 11, color: isShock ? '#FFF4DC' : '#8CA2B8' }}>{b.date.slice(5)}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </ArchivalCard>

        {/* Right Beat 2: 18-Hour Four-Entity Joint Defense Swimlane Card */}
        <ArchivalCard
          enterFrame={fMatrixIn}
          enterType="drop"
          left={964}
          top={76}
          width={848}
          rotate={0.8}
          zIndex={18}
          pin={{ left: 412, top: -10, delay: 9 }}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F8F3E6 0%, #EAE0CA 100%)',
            border: '1px solid rgba(112, 92, 66, 0.42)',
          }}
        >
          <div style={{ padding: '24px 30px 26px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: MONO,
                fontSize: 12,
                color: '#6E5F4E',
                borderBottom: '2px solid #241D16',
                paddingBottom: 8,
                marginBottom: 12,
              }}
            >
              <span>JOINT DEFENSE MATRIX // 不到 18 小时四路联防</span>
              <span>2025-04-07 15:19 — 04-08 09:18</span>
            </div>
            <div style={{ fontFamily: SANS, fontSize: 27, fontWeight: 900, color: '#1B150F', marginBottom: 16 }}>
              四路联防矩阵：分清实单、后续额度与信用底牌
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {rows.map(row => {
                const p = spring({ frame: Math.max(0, frame - row.at), fps: 30, config: { damping: 16, stiffness: 195 } })
                const show = frame >= row.at
                return (
                  <div
                    key={row.entity}
                    style={{
                      padding: '13px 18px',
                      borderRadius: 7,
                      backgroundColor: 'rgba(255, 253, 247, 0.86)',
                      border: '1px solid rgba(86, 70, 50, 0.22)',
                      borderLeft: `6px solid ${row.border}`,
                      opacity: show ? Math.min(1, p) : 0.14,
                      transform: `translateX(${show ? ((1 - p) * 24).toFixed(1) : 24}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                        <span style={{ fontFamily: SANS, fontSize: 22, fontWeight: 900, color: '#1A140E' }}>{row.entity}</span>
                        <span style={{ fontFamily: MONO, fontSize: 12, color: '#6E5F4E' }}>{row.time}</span>
                      </div>
                      <span
                        style={{
                          padding: '3px 11px',
                          borderRadius: 4,
                          backgroundColor: row.badgeBg,
                          color: '#FFF9F0',
                          fontFamily: SANS,
                          fontSize: 13,
                          fontWeight: 800,
                        }}
                      >
                        {row.badge}
                      </span>
                    </div>
                    <div style={{ fontFamily: SANS, fontSize: 18, lineHeight: 1.55, color: '#2B2219' }}>{row.body}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </ArchivalCard>

        {/* Bottom-left Sticky Note: 3-Verb Decode */}
        <ArchivalCard
          enterFrame={fStickyIn}
          enterType="pop"
          left={110}
          top={672}
          width={808}
          rotate={-0.8}
          zIndex={24}
          tapes={[{ left: 334, top: -15, width: 138, rotate: 2, delay: 6 }]}
          surfaceStyle={{
            background: 'linear-gradient(170deg, #FFF3B0 0%, #F4DB7D 100%)',
            borderBottom: '4px solid rgba(154, 118, 28, 0.35)',
          }}
        >
          <div style={{ padding: '18px 24px 20px' }}>
            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 800, color: '#7D5408', letterSpacing: '0.1em', marginBottom: 10 }}>
              INSIGHT 03 // 公告三动词拆解框架
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {verbs.map(v => {
                const active = frame >= v.at
                const p = spring({ frame: Math.max(0, frame - v.at), fps: 30, config: { damping: 14, stiffness: 200 } })
                return (
                  <div
                    key={v.tag}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 6,
                      backgroundColor: active ? 'rgba(255, 253, 245, 0.92)' : 'rgba(255, 253, 245, 0.38)',
                      borderTop: `4px solid ${v.col}`,
                      transform: `scale(${active ? interpolate(p, [0, 1], [0.92, 1]).toFixed(3) : 0.96})`,
                    }}
                  >
                    <div style={{ fontFamily: SANS, fontSize: 17, fontWeight: 900, color: v.col }}>{v.tag}</div>
                    <div style={{ fontFamily: SANS, fontSize: 16, fontWeight: 800, color: '#1E160C', marginTop: 3 }}>{v.meaning}</div>
                    <div style={{ fontFamily: SANS, fontSize: 13, color: '#5A4726', marginTop: 2 }}>{v.sub}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </ArchivalCard>
      </DeskCamera>

      <FolderChapterCover
        caseCode="CASE 03"
        period="2025.04"
        title="联军亮牌"
        subtitle="黑色星期一下的 18 小时四路联防与央行再贷款信用锚"
      />
      <DeskSubtitles cues={subtitleCues} />
    </AbsoluteFill>
  )
}