import { Audio } from '@remotion/media'
import type { FC, ReactNode } from 'react'
import { useMemo } from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame } from 'remotion'
import { ArchivalCard } from '../components/desk/ArchivalCard'
import { DeskCamera, type CameraKeyframe } from '../components/desk/DeskCamera'
import { HandDrawnClueArrow, HighlighterSweep } from '../components/desk/HandAnnotation'
import { PaperCandleChart } from '../components/desk/PaperCandleChart'
import { TickerSlip } from '../components/desk/TickerSlip'
import { CSI1000_KEY_DAYS, HUIJIN_20240206 } from '../data/desk20sData'
import { clamp } from '../lib/anim'
import { chunkCue, type SubtitleCue } from '../lib/captions'
import { type DeskSchedule } from '../lib/deskTimeline'
import { FPS } from '../lib/timeline'

const MONO = "'JetBrainsMono NF', Consolas, monospace"
const SANS = "'Noto Sans SC', 'Microsoft YaHei', sans-serif"
const SERIF = "'SimSun', 'Noto Sans SC', serif"

const TORN_CLIP_PATH =
  'polygon(0% 2%, 7% 0%, 15% 2%, 24% 0%, 35% 2%, 47% 0%, 58% 2%, 69% 0%, 81% 2%, 91% 0%, 100% 2%, 100% 97%, 93% 100%, 84% 97%, 73% 100%, 62% 98%, 50% 100%, 39% 97%, 27% 100%, 16% 98%, 6% 100%, 0% 97%)'

const emphasizeText = (text: string, em: string[] = []): ReactNode[] => {
  if (!em.length) return [text]
  const pat = new RegExp(`(${em.map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return text.split(pat).map((part, i) =>
    em.includes(part) ? (
      <span key={i} style={{ color: '#FFD166', fontWeight: 800 }}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}

const DeskSubtitles: FC<{ cues: SubtitleCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame()
  const cue = cues.find(c => frame >= c.from && frame < c.from + c.duration)
  if (!cue) return null
  const enterOp = interpolate(frame, [cue.from, cue.from + 4], [0, 1], clamp)
  const exitOp = interpolate(frame, [cue.from + cue.duration - 4, cue.from + cue.duration], [1, 0], clamp)

  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        right: 120,
        bottom: 20,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 90,
        opacity: Math.min(enterOp, exitOp),
      }}
    >
      <div
        style={{
          maxWidth: 1460,
          padding: '8px 26px 10px',
          borderRadius: 8,
          backgroundColor: 'rgba(18, 13, 10, 0.88)',
          border: '1px solid rgba(245, 195, 88, 0.30)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.58)',
          color: '#FBF5E9',
          fontFamily: SANS,
          fontSize: 31,
          fontWeight: 600,
          lineHeight: 1.32,
          letterSpacing: '0.025em',
          textAlign: 'center',
        }}
      >
        {emphasizeText(cue.text, cue.em)}
      </div>
    </div>
  )
}

const DivergenceCardBody: FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame()
  const barP = interpolate(frame, [startFrame + 4, startFrame + 18], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  })
  const crashVal = (-6.16 * barP).toFixed(2)
  const pre5 = CSI1000_KEY_DAYS.filter(b => b.date <= '2024-02-05')
  const minP = Math.min(...pre5.map(b => b.low))
  const maxP = Math.max(...pre5.map(b => b.high))
  const pts = pre5
    .map((b, i) => {
      const x = 14 + (i / Math.max(1, pre5.length - 1)) * 220
      const y = 62 - ((b.close - minP) / Math.max(1, maxP - minP)) * 46
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <div style={{ padding: '30px 36px 34px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: MONO,
          fontSize: 13,
          color: '#7A271A',
          borderBottom: '1.5px solid rgba(180,35,24,0.32)',
          paddingBottom: 8,
          marginBottom: 14,
        }}
      >
        <span>DIVERGENCE ALERT // 2024-02-05 收盘对照</span>
        <span>000300 vs 000852</span>
      </div>
      <div style={{ fontFamily: SANS, fontSize: 27, fontWeight: 900, color: '#1F1612', marginBottom: 18 }}>
        大盘勉强收红，中小盘陷入流动性失血
      </div>

      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
          <span style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, color: '#3E352B' }}>沪深300（大盘权重）</span>
          <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 800, color: '#D9480F', fontVariantNumeric: 'tabular-nums' }}>
            +0.65%
          </span>
        </div>
        <div style={{ height: 14, backgroundColor: 'rgba(40,32,24,0.09)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${(14 * barP).toFixed(1)}%`, height: '100%', backgroundColor: '#D9480F', borderRadius: 4 }} />
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
          <span style={{ fontFamily: SANS, fontSize: 18, fontWeight: 800, color: '#912018' }}>中证1000（中小微盘）</span>
          <span style={{ fontFamily: MONO, fontSize: 38, fontWeight: 900, color: '#B42318', fontVariantNumeric: 'tabular-nums' }}>
            {crashVal}%
          </span>
        </div>
        <div style={{ height: 22, backgroundColor: 'rgba(180,35,24,0.12)', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${(92 * barP).toFixed(1)}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #D92D20, #912018)',
              borderRadius: 4,
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTop: '1px dashed rgba(40,32,24,0.25)',
        }}
      >
        <div>
          <div style={{ fontFamily: MONO, fontSize: 12, color: '#6E6151' }}>000852.SH · 02-05 收盘</div>
          <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 800, color: '#1F1612', fontVariantNumeric: 'tabular-nums' }}>
            4,293.07 <span style={{ fontSize: 14, color: '#B42318' }}>盘中低点 4,177.94</span>
          </div>
        </div>
        <svg width="248" height="72" viewBox="0 0 248 72">
          <polyline
            points={pts}
            fill="none"
            stroke="#B42318"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="340"
            strokeDashoffset={340 * (1 - barP)}
          />
        </svg>
      </div>
    </div>
  )
}

export const DeskSample20s: FC<{ schedule: DeskSchedule }> = ({ schedule }) => {
  const frame = useCurrentFrame()
  const { cues, lines, duration } = schedule
  const lastLineEnd = lines[lines.length - 1].from + lines[lines.length - 1].duration

  const subtitleCues = useMemo(
    () =>
      lines.flatMap(l =>
        chunkCue({ from: l.from, duration: l.duration, text: l.text, em: l.em, speech: l.speech }, FPS, 'zh'),
      ),
    [lines],
  )

  const cameraKeyframes: CameraKeyframe[] = useMemo(
    () => [
      { frame: 0, scale: 1.07, x: 30, y: 12, rotate: -0.35 },
      { frame: cues.fCsi300Red + 8, scale: 1.15, x: 118, y: 34, rotate: -0.2 },
      { frame: cues.fCsi1000Crash + 14, scale: 1.12, x: -78, y: 18, rotate: 0.25 },
      { frame: cues.fTickerFeed + 14, scale: 1.20, x: -185, y: 42, rotate: 0.35 },
      { frame: cues.fHighlight + 16, scale: 1.24, x: -208, y: 30, rotate: 0.3 },
      { frame: cues.fStickyIn + 14, scale: 1.18, x: -158, y: -12, rotate: 0.1 },
      { frame: cues.fRedArrow + 14, scale: 1.22, x: 112, y: 34, rotate: -0.35 },
      { frame: cues.fReboundSlip + 14, scale: 1.13, x: 6, y: -16, rotate: 0 },
      { frame: cues.fPullBack + 22, scale: 1.05, x: 0, y: -12, rotate: 0 },
      { frame: duration - 1, scale: 1.068, x: 0, y: -16, rotate: 0 },
    ],
    [cues, duration],
  )

  const chartDim =
    interpolate(frame, [cues.fTickerFeed, cues.fTickerFeed + 12], [0, 0.72], clamp) *
    interpolate(frame, [cues.fRedArrow - 2, cues.fRedArrow + 10], [1, 0], clamp)

  const upperSettleDim = interpolate(frame, [cues.fTitleSlam, cues.fTitleSlam + 12], [0, 0.28], clamp)

  const battleNodes = [
    { year: '2023.10', label: '四大行→ETF' },
    { year: '2024.02', label: '扩围止血' },
    { year: '2025.04', label: '联军+再贷款' },
    { year: '2026.11', label: '平准机制' },
  ]

  const bedVolume = (f: number) => {
    const fadeIn = interpolate(f, [0, 14], [0, 1], clamp)
    const fadeOut = interpolate(f, [duration - 16, duration - 1], [1, 0], clamp)
    const hlDuck =
      f >= cues.fHighlight - 6 && f <= cues.fHighlight + 16
        ? interpolate(f, [cues.fHighlight - 6, cues.fHighlight, cues.fHighlight + 16], [1, 0.52, 1], clamp)
        : 1
    const endLift = interpolate(f, [lastLineEnd - 4, lastLineEnd + 10], [0.27, 0.36], clamp)
    return fadeIn * fadeOut * hlDuck * endLift
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09' }}>
      <Audio src={staticFile('audio/sfx-desk/desk-bed.wav')} volume={bedVolume} />
      {lines.map(
        l =>
          l.audio && (
            <Sequence key={l.id} from={l.from} durationInFrames={l.duration}>
              <Audio src={staticFile(l.audio)} volume={1.0} />
            </Sequence>
          ),
      )}

      <Sequence from={cues.fDropChart + 2} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/paper-drop.wav')} volume={0.56} />
      </Sequence>
      <Sequence from={cues.fPinChart} durationInFrames={8}>
        <Audio src={staticFile('audio/sfx-desk/pin-click.wav')} volume={0.44} />
      </Sequence>
      <Sequence from={cues.fCsi1000Crash} durationInFrames={18}>
        <Audio src={staticFile('audio/sfx-desk/paper-slide.wav')} volume={0.5} />
      </Sequence>
      <Sequence from={cues.fCsi1000Crash + 2} durationInFrames={18}>
        <Audio src={staticFile('audio/sfx-desk/thump-low.wav')} volume={0.46} />
      </Sequence>
      <Sequence from={cues.fCsi1000Crash + 10} durationInFrames={10}>
        <Audio src={staticFile('audio/sfx-desk/tape-stick.wav')} volume={0.38} />
      </Sequence>
      <Sequence from={cues.fSweepDivergence} durationInFrames={12}>
        <Audio src={staticFile('audio/sfx-desk/paper-sweep.wav')} volume={0.48} />
      </Sequence>
      <Sequence from={cues.fTickerFeed} durationInFrames={28}>
        <Audio src={staticFile('audio/sfx-desk/ticker-feed.wav')} volume={0.46} />
      </Sequence>
      <Sequence from={cues.fClippingIn} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/paper-slide.wav')} volume={0.52} />
      </Sequence>
      <Sequence from={cues.fClippingIn + 9} durationInFrames={10}>
        <Audio src={staticFile('audio/sfx-desk/tape-stick.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={cues.fHighlight} durationInFrames={18}>
        <Audio src={staticFile('audio/sfx-desk/marker-stroke.wav')} volume={0.54} />
      </Sequence>
      <Sequence from={cues.fStickyIn} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/paper-slide.wav')} volume={0.4} />
      </Sequence>
      <Sequence from={cues.fStickyIn + 10} durationInFrames={8}>
        <Audio src={staticFile('audio/sfx-desk/pin-click.wav')} volume={0.48} />
      </Sequence>
      <Sequence from={cues.fRedArrow} durationInFrames={16}>
        <Audio src={staticFile('audio/sfx-desk/whoosh-pan.wav')} volume={0.5} />
      </Sequence>
      <Sequence from={cues.fBreakoutCandle + 2} durationInFrames={18}>
        <Audio src={staticFile('audio/sfx-desk/marker-stroke.wav')} volume={0.46} />
      </Sequence>
      <Sequence from={cues.fStampSlam} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/stamp-slam.wav')} volume={0.68} />
      </Sequence>
      <Sequence from={cues.fReboundSlip} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/paper-drop.wav')} volume={0.48} />
      </Sequence>
      <Sequence from={cues.fPullBack} durationInFrames={12}>
        <Audio src={staticFile('audio/sfx-desk/paper-sweep.wav')} volume={0.42} />
      </Sequence>
      <Sequence from={cues.fTitleSlam + 2} durationInFrames={20}>
        <Audio src={staticFile('audio/sfx-desk/thump-low.wav')} volume={0.68} />
      </Sequence>
      <Sequence from={cues.fTitleSlam + 2} durationInFrames={14}>
        <Audio src={staticFile('audio/sfx-desk/paper-drop.wav')} volume={0.54} />
      </Sequence>
      <Sequence from={cues.fTitleSlam + 10} durationInFrames={10}>
        <Audio src={staticFile('audio/sfx-desk/tape-stick.wav')} volume={0.42} />
      </Sequence>

      <DeskCamera keyframes={cameraKeyframes} shakeFrames={[cues.fStampSlam, cues.fTitleSlam + 2]}>
        <ArchivalCard
          enterFrame={cues.fDropChart}
          enterType="drop"
          left={235}
          top={118}
          width={770}
          height={528}
          rotate={-2.1}
          zIndex={12}
          dim={Math.max(chartDim, upperSettleDim)}
          pin={{ left: 372, top: -10, delay: cues.fPinChart - cues.fDropChart }}
          surfaceStyle={{
            background:
              'linear-gradient(rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(120,104,82,0.065) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(155deg, #F8F3E6 0%, #ECE1CB 100%)',
            border: '1px solid rgba(120, 102, 76, 0.36)',
          }}
        >
          <PaperCandleChart
            growStartFrame={cues.fDropChart + 8}
            feb5PulseFrame={cues.fCsi300Red}
            breakoutFrame={cues.fBreakoutCandle}
            stampFrame={cues.fStampSlam}
          />
        </ArchivalCard>

        <ArchivalCard
          enterFrame={cues.fCsi1000Crash}
          enterType="slideRight"
          exitFrame={cues.fSweepDivergence}
          exitType="sweepRight"
          left={1062}
          top={158}
          width={655}
          rotate={2.1}
          zIndex={16}
          tapes={[
            { left: 34, top: -13, width: 118, rotate: -14, delay: 9 },
            { right: 32, top: -10, width: 118, rotate: 16, delay: 13 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #FAF3EA 0%, #EFE1D3 100%)',
            borderLeft: '5px solid #B42318',
            clipPath: TORN_CLIP_PATH,
          }}
        >
          <DivergenceCardBody startFrame={cues.fCsi1000Crash} />
        </ArchivalCard>

        <TickerSlip
          enterFrame={cues.fTickerFeed}
          left={1088}
          top={76}
          width={628}
          rotate={-0.8}
          zIndex={22}
          timestamp="2024-02-06 09:57:00 CST // 盘中突发快讯"
          headline="中央汇金官网发布 ETF 增持公告"
        />

        <ArchivalCard
          enterFrame={cues.fClippingIn}
          enterType="slideRight"
          left={1062}
          top={214}
          width={678}
          rotate={1.9}
          zIndex={18}
          dim={upperSettleDim}
          tapes={[
            { left: 26, top: -14, width: 126, rotate: -17, delay: 8 },
            { right: 24, top: -8, width: 126, rotate: 20, delay: 13 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F6F0E2 0%, #E7DCC6 100%)',
            clipPath: TORN_CLIP_PATH,
          }}
        >
          <div style={{ padding: '32px 38px 38px' }}>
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
              <span>官网公告影印件 · {HUIJIN_20240206.date} {HUIJIN_20240206.time}</span>
              <span>FILE #HJ-20240206</span>
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 900, color: '#19140F', marginBottom: 14 }}>
              {HUIJIN_20240206.headline}
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 23, lineHeight: 1.76, color: '#241D16' }}>
              {HUIJIN_20240206.prefix}
              <HighlighterSweep startFrame={cues.fHighlight} duration={16}>
                {HUIJIN_20240206.highlight}
              </HighlighterSweep>
              {HUIJIN_20240206.suffix}
            </div>
          </div>
        </ArchivalCard>

        <ArchivalCard
          enterFrame={cues.fStickyIn}
          enterType="slideBottom"
          left={1188}
          top={530}
          width={412}
          rotate={-2.8}
          zIndex={24}
          dim={upperSettleDim}
          pin={{ left: 192, top: -11, delay: 10 }}
          surfaceStyle={{
            background: 'linear-gradient(165deg, #FFF099 0%, #F6DC63 100%)',
          }}
        >
          <div style={{ padding: '18px 24px 20px' }}>
            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 800, color: '#A61E1E', letterSpacing: '0.08em', marginBottom: 8 }}>
              12:00 午间同步堵漏 // 证监会
            </div>
            <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 800, lineHeight: 1.48, color: '#241D11' }}>
              暂停新增转融券规模
            </div>
            <div style={{ fontFamily: SANS, fontSize: 16, fontWeight: 600, lineHeight: 1.48, color: '#473A21', marginTop: 6 }}>
              资金扩围接住抛压 + 制度端收紧做空通道，形成盘中组合拳。
            </div>
          </div>
        </ArchivalCard>

        <HandDrawnClueArrow
          startFrame={cues.fRedArrow}
          duration={16}
          fromX={1126}
          fromY={366}
          toX={942}
          toY={332}
        />

        <ArchivalCard
          enterFrame={cues.fReboundSlip}
          enterType="pop"
          exitFrame={cues.fPullBack}
          exitType="sweepLeft"
          left={692}
          top={562}
          width={452}
          rotate={1.6}
          zIndex={26}
          tapes={[{ left: 165, top: -13, width: 112, rotate: -3, delay: 7 }]}
          surfaceStyle={{
            background: 'linear-gradient(155deg, #FBF6EC 0%, #EFE5D1 100%)',
            border: '2px solid #B42318',
          }}
        >
          <div style={{ padding: '18px 24px 20px' }}>
            <div style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, color: '#B42318', letterSpacing: '0.1em', marginBottom: 10 }}>
              REVERSAL TAPE // 2024-02-06 收盘战果
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ backgroundColor: 'rgba(180,35,24,0.07)', padding: '10px 14px', borderRadius: 6 }}>
                <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: '#534739' }}>沪深300</div>
                <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 900, color: '#C92A2A', fontVariantNumeric: 'tabular-nums' }}>
                  +3.48%
                </div>
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#6E6151' }}>3,311.69 (+111.27)</div>
              </div>
              <div style={{ backgroundColor: 'rgba(180,35,24,0.12)', padding: '10px 14px', borderRadius: 6, border: '1px solid rgba(180,35,24,0.32)' }}>
                <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: '#7A271A' }}>中证1000</div>
                <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 900, color: '#B42318', fontVariantNumeric: 'tabular-nums' }}>
                  +6.97%
                </div>
                <div style={{ fontFamily: MONO, fontSize: 12, color: '#6E6151' }}>4,592.44 暴力止血</div>
              </div>
            </div>
          </div>
        </ArchivalCard>

        <ArchivalCard
          enterFrame={cues.fTitleSlam}
          enterType="drop"
          left={345}
          top={758}
          width={1035}
          rotate={-0.8}
          zIndex={46}
          showGrain={false}
          tapes={[
            { left: 66, top: -15, width: 132, rotate: -7, delay: 8 },
            { right: 78, top: -12, width: 132, rotate: 9, delay: 12 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(155deg, #1E1915 0%, #14100D 100%)',
            border: '2px solid #D4A44C',
          }}
        >
          <div style={{ padding: '20px 36px 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'nowrap' }}>
              <span
                style={{
                  backgroundColor: '#B82925',
                  color: '#FFF8EE',
                  fontFamily: MONO,
                  fontSize: 13,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  padding: '4px 10px',
                  borderRadius: 3,
                }}
              >
                CASE ARCHIVE
              </span>
              {battleNodes.map((b, i) => {
                const litP = spring({
                  frame: frame - (cues.fTimelineRibbon + i * 11),
                  fps: 30,
                  config: { damping: 16, stiffness: 200 },
                })
                const isLit = frame >= cues.fTimelineRibbon + i * 11
                return (
                  <div key={b.year} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontFamily: MONO,
                        fontSize: 14,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 4,
                        color: isLit ? '#F7CF72' : 'rgba(246,238,222,0.38)',
                        backgroundColor: isLit ? 'rgba(212,164,76,0.16)' : 'rgba(255,255,255,0.04)',
                        border: isLit ? '1px solid rgba(212,164,76,0.52)' : '1px solid rgba(255,255,255,0.08)',
                        transform: `scale(${(0.92 + 0.08 * Math.min(1, litP)).toFixed(3)})`,
                      }}
                    >
                      {b.year} {b.label}
                    </span>
                    {i < battleNodes.length - 1 && (
                      <span style={{ color: 'rgba(212,164,76,0.45)', fontSize: 13 }}>▸</span>
                    )}
                  </div>
                )
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 24 }}>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 64,
                  fontWeight: 900,
                  letterSpacing: '0.03em',
                  color: '#FBF6EC',
                  lineHeight: 1.08,
                }}
              >
                国家队三年<span style={{ color: '#F5C358' }}>操盘进化史</span>
              </div>
              <div
                style={{
                  fontFamily: MONO,
                  fontSize: 15,
                  color: 'rgba(245, 195, 88, 0.85)',
                  letterSpacing: '0.08em',
                  whiteSpace: 'nowrap',
                }}
              >
                2023.10 — 2026.11
              </div>
            </div>
            <div style={{ marginTop: 8, fontFamily: SANS, fontSize: 20, color: 'rgba(252, 245, 232, 0.90)' }}>
              把公告、盘面与资金流向摊在桌上，看懂稳市打法怎样一步步升级
            </div>
          </div>
        </ArchivalCard>
      </DeskCamera>

      <DeskSubtitles cues={subtitleCues} />
    </AbsoluteFill>
  )
}

