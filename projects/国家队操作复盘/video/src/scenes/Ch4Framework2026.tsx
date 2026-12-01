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
import { HandDrawnRedCircle, HighlighterSweep, RubberStamp } from '../components/desk/HandAnnotation'
import { CSI300_PANORAMA_3Y } from '../data/fullFilmData'
import { clamp } from '../lib/anim'
import { cueWord, getChapter } from '../lib/fullTimeline'

const Panorama3YChart: FC<{
  drawStart: number
  fNode1: number
  fNode2: number
  fNode3: number
  fNode4: number
}> = ({ drawStart, fNode1, fNode2, fNode3, fNode4 }) => {
  const frame = useCurrentFrame()
  const pts = CSI300_PANORAMA_3Y
  const count = pts.length
  const W = 1612
  const H = 338
  const PAD_L = 62
  const PAD_R = 32
  const PAD_T = 26
  const PAD_B = 34
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B
  const minP = 3000
  const maxP = 5200
  const xOf = (i: number) => PAD_L + (i / (count - 1)) * plotW
  const yOf = (p: number) => PAD_T + ((maxP - p) / (maxP - minP)) * plotH

  const idx4 = pts.findIndex(p => p.date === '2026-11-27')
  const revealFloat = interpolate(frame, [drawStart, fNode4 + 10], [0, count - 1], {
    ...clamp,
    easing: Easing.out(Easing.quad),
  })
  const visCount = Math.min(count, Math.max(2, Math.floor(revealFloat) + 1))

  const polyPts = pts
    .slice(0, visCount)
    .map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.close).toFixed(1)}`)
    .join(' ')
  const areaPts = `${xOf(0).toFixed(1)},${(PAD_T + plotH).toFixed(1)} ${polyPts} ${xOf(visCount - 1).toFixed(1)},${(PAD_T + plotH).toFixed(1)}`

  const milestones = [
    { date: '2023-10-11', at: fNode1, tag: '① 2023.10 四大行→ETF', col: '#8F5B14', dx: 12, dy: -52 },
    { date: '2024-02-06', at: fNode2, tag: '② 2024.02 扩围救中小盘', col: '#C92A2A', dx: 18, dy: 24 },
    { date: '2025-04-08', at: fNode3, tag: '③ 2025.04 四路联防+再贷款', col: '#B42318', dx: -40, dy: 30 },
    { date: '2026-11-27', at: fNode4, tag: '④ 2026.11.27 4063点 (+4.17%)', col: '#147D54', dx: -240, dy: -56, circle: true },
  ]

  const grids = [3200, 3800, 4400, 5000]
  const yearTicks = [
    { label: '2023.10', idx: 5 },
    { label: '2024.02', idx: 24 },
    { label: '2024.10', idx: 58 },
    { label: '2025.04', idx: 83 },
    { label: '2025.10', idx: 109 },
    { label: '2026.06 (高点5064)', idx: 143 },
    { label: '2026.11.27', idx: idx4 },
  ]

  return (
    <div style={{ padding: '20px 34px 18px 46px', position: 'relative' }}>
      {[94, 232, 370].map(hy => (
        <div
          key={hy}
          style={{
            position: 'absolute',
            left: 12,
            top: hy,
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: 'rgba(34, 24, 15, 0.34)',
            boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.45)',
          }}
        />
      ))}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid #262019', paddingBottom: 8, marginBottom: 8 }}>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.12em', color: '#6B5D4D' }}>
            MASTER EVOLUTION MAP // 000300.SH · 2023.09 — 2026.12（785个交易日全周期实盘）
          </div>
          <div style={{ fontFamily: SANS, fontSize: 25, fontWeight: 900, color: '#1F1912', marginTop: 2 }}>
            从应急救火到常态化稳市：国家队三年四战操盘进化全图
          </div>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 14, fontWeight: 800, color: '#7D5408' }}>
          3Y LOW 3,108.35 → 3Y HIGH 5,064.27 → 2026-11-27 4,063.06
        </div>
      </div>

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="panoFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(43, 76, 126, 0.24)" />
            <stop offset="100%" stopColor="rgba(43, 76, 126, 0.01)" />
          </linearGradient>
        </defs>

        {grids.map(g => {
          const y = yOf(g)
          return (
            <g key={g}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="rgba(40,34,26,0.13)" strokeDasharray="4 6" strokeWidth={1} />
              <text x={PAD_L - 10} y={y + 4} textAnchor="end" fill="rgba(55,46,36,0.68)" fontFamily={MONO} fontSize={13}>
                {g}
              </text>
            </g>
          )
        })}

        <polygon points={areaPts} fill="url(#panoFill)" />
        <polyline points={polyPts} fill="none" stroke="#1E3A5F" strokeWidth={3.4} strokeLinejoin="round" />

        {yearTicks.map(t => (
          <text
            key={t.label}
            x={xOf(t.idx)}
            y={H - 8}
            textAnchor="middle"
            fill={t.idx === idx4 ? '#147D54' : 'rgba(55,46,36,0.72)'}
            fontFamily={MONO}
            fontWeight={t.idx === idx4 ? 800 : 400}
            fontSize={12}
          >
            {t.label}
          </text>
        ))}

        {milestones.map(m => {
          const idx = pts.findIndex(p => p.date === m.date)
          if (idx < 0 || frame < m.at) return null
          const cx = xOf(idx)
          const cy = yOf(pts[idx].close)
          const p = spring({ frame: frame - m.at, fps: 30, config: { damping: 14, stiffness: 195 } })
          const boxW = m.tag.length * 11 + 42
          const lx = Math.max(PAD_L + 8, Math.min(W - PAD_R - boxW, cx + m.dx))
          const ly = Math.max(12, Math.min(PAD_T + plotH - 36, cy + m.dy))
          return (
            <g key={m.date}>
              {m.circle && <HandDrawnRedCircle cx={cx} cy={cy} rx={24} ry={24} startFrame={m.at + 3} duration={14} />}
              <g opacity={Math.min(1, p)}>
                <line x1={cx} y1={cy} x2={lx + boxW / 2} y2={ly + 15} stroke={m.col} strokeWidth={2} strokeDasharray="4 4" />
                <circle cx={cx} cy={cy} r={6} fill={m.col} stroke="#FFF8EE" strokeWidth={2} />
                <rect x={lx} y={ly} width={boxW} height={30} rx={5} fill={m.col} />
                <text x={lx + boxW / 2} y={ly + 20} textAnchor="middle" fill="#FFF9F0" fontFamily={SANS} fontSize={14} fontWeight={800}>
                  {m.tag}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export const Ch4Framework2026: FC = () => {
  const frame = useCurrentFrame()
  const schedule = useMemo(() => getChapter('ch4-2026'), [])
  const { byId, duration, subtitleCues } = schedule

  const c1 = byId['c4-01']
  const c2 = byId['c4-02']
  const c3 = byId['c4-03']
  const c4 = byId['c4-04']
  const c5 = byId['c4-05']
  const c6 = byId['c4-06']
  const c7 = byId['c4-07']
  const c8 = byId['c4-08']
  const c9 = byId['c4-09']

  const fPanoIn = c1.from + 4
  const fNode1 = c2.from + 2
  const fNode2 = cueWord(c2, '扩围救中小盘')
  const fNode3 = cueWord(c2, '央行再贷款')
  const fScIn = c3.from + 4
  const fHlOpt = cueWord(c3, '类平准基金功能')
  const fHlLiq = cueWord(c3, '充足流动性保障')
  const fNode4 = cueWord(c4, '大涨4.17%')
  const fStampNorm = cueWord(c4, '常态化稳市机制')
  const fClearUpper = c5.from - 6
  const fRulerHeader = c5.from + 6
  const fRuler1 = c6.from + 2
  const fRuler2 = c7.from + 2
  const fRuler3 = c8.from + 2
  const fFinale = c9.from + 2

  const cameraKeyframes: CameraKeyframe[] = useMemo(
    () => [
      { frame: 0, scale: 1.04, x: 0, y: 0, rotate: 0 },
      { frame: fNode1 + 16, scale: 1.08, x: 90, y: 34, rotate: -0.15 },
      { frame: fNode3 + 14, scale: 1.08, x: -30, y: 24, rotate: 0.1 },
      { frame: fHlOpt + 14, scale: 1.13, x: -16, y: -62, rotate: 0.15 },
      { frame: fNode4 + 14, scale: 1.10, x: -120, y: 12, rotate: 0.2 },
      { frame: fRulerHeader + 14, scale: 1.05, x: 0, y: 10, rotate: 0 },
      { frame: fRuler1 + 18, scale: 1.14, x: 210, y: 12, rotate: -0.2 },
      { frame: fRuler2 + 18, scale: 1.14, x: 0, y: 10, rotate: 0 },
      { frame: fRuler3 + 18, scale: 1.14, x: -210, y: 12, rotate: 0.2 },
      { frame: fFinale + 20, scale: 1.045, x: 0, y: -14, rotate: 0 },
      { frame: duration - 1, scale: 1.06, x: 0, y: -16, rotate: 0 },
    ],
    [fNode1, fNode3, fHlOpt, fNode4, fRulerHeader, fRuler1, fRuler2, fRuler3, fFinale, duration],
  )

  const foleys: FoleyCue[] = useMemo(
    () => [
      { at: 8, sfx: 'folder-flip', vol: 0.62, dur: 22 },
      { at: fPanoIn + 2, sfx: 'paper-drop', vol: 0.54, dur: 16 },
      { at: fNode1, sfx: 'pin-click', vol: 0.42, dur: 10 },
      { at: fNode2, sfx: 'pin-click', vol: 0.42, dur: 10 },
      { at: fNode3, sfx: 'pin-click', vol: 0.44, dur: 10 },
      { at: fScIn + 2, sfx: 'paper-slide', vol: 0.5, dur: 18 },
      { at: fHlOpt, sfx: 'marker-stroke', vol: 0.55, dur: 18 },
      { at: fHlLiq, sfx: 'marker-stroke', vol: 0.55, dur: 18 },
      { at: fNode4, sfx: 'whoosh-pan', vol: 0.48, dur: 16 },
      { at: fStampNorm, sfx: 'stamp-slam', vol: 0.66, dur: 16 },
      { at: fClearUpper, sfx: 'paper-sweep', vol: 0.52, dur: 18 },
      { at: fRulerHeader + 2, sfx: 'paper-drop', vol: 0.46, dur: 14 },
      { at: fRuler1 + 2, sfx: 'paper-drop', vol: 0.54, dur: 16 },
      { at: fRuler1 + 12, sfx: 'tape-stick', vol: 0.4, dur: 10 },
      { at: fRuler2 + 2, sfx: 'paper-drop', vol: 0.54, dur: 16 },
      { at: fRuler2 + 12, sfx: 'tape-stick', vol: 0.4, dur: 10 },
      { at: fRuler3 + 2, sfx: 'paper-drop', vol: 0.54, dur: 16 },
      { at: fRuler3 + 12, sfx: 'tape-stick', vol: 0.4, dur: 10 },
      { at: fFinale + 2, sfx: 'thump-low', vol: 0.64, dur: 20 },
      { at: fFinale + 4, sfx: 'paper-drop', vol: 0.5, dur: 16 },
    ],
    [fPanoIn, fNode1, fNode2, fNode3, fScIn, fHlOpt, fHlLiq, fNode4, fStampNorm, fClearUpper, fRulerHeader, fRuler1, fRuler2, fRuler3, fFinale],
  )

  const rulers = [
    {
      num: '01',
      title: '看信号层次',
      subtitle: '不把单一动作当成全部信号',
      enter: fRuler1,
      left: 112,
      rotate: -1.0,
      accent: '#1E4E79',
      points: [
        { k: '宽基大盘放量', v: '识别托底承接，重在缓释单边跌幅' },
        { k: '失血板块放量 + 制度堵漏', v: '观察流动性踩踏是否迎来真实拐点' },
        { k: '央行亮牌再贷款', v: '锚定系统性风险的最终信用底线' },
      ],
    },
    {
      num: '02',
      title: '辨公告动词',
      subtitle: '先读措辞，再看大数字标题',
      enter: fRuler2,
      left: 692,
      rotate: 0.4,
      accent: '#B5700A',
      points: [
        { k: '“今日” vs “近日”', v: '结合放量日反推资金是否已提前接筹' },
        { k: '“已增持” vs “将以”', v: '严格区分已落袋实单与后续计划额度' },
        { k: '“必要时”再贷款', v: '识别有条件信用背书与直接入市的区别' },
      ],
    },
    {
      num: '03',
      title: '避盲目抄底',
      subtitle: '托底机制不等于立刻单边走牛',
      enter: fRuler3,
      left: 1272,
      rotate: 1.0,
      accent: '#912018',
      points: [
        { k: '护底与反转存在时差', v: '2023.10 护盘后仍历经 3 个月磨底' },
        { k: '理解“类平准”定位', v: '目标是平抑极端流动性错杀而非拉高估值' },
        { k: '敬畏左侧波动仓位', v: '控制杠杆与节奏，留在牌桌上才有主动权' },
      ],
    },
  ]

  const rulerDim = interpolate(frame, [fFinale, fFinale + 14], [0, 0.22], clamp)

  return (
    <AbsoluteFill style={{ backgroundColor: '#160E09' }}>
      <DeskChapterAudio schedule={schedule} foleys={foleys} duckAt={[fHlOpt, fStampNorm, fFinale]} />

      <DeskCamera keyframes={cameraKeyframes} shakeFrames={[fStampNorm, fFinale + 2]}>
        {/* Act A Card 1: Wide 3-Year Panorama Blueprint */}
        <ArchivalCard
          enterFrame={fPanoIn}
          enterType="drop"
          exitFrame={fClearUpper}
          exitType="sweepLeft"
          left={112}
          top={70}
          width={1696}
          height={468}
          rotate={-0.35}
          zIndex={14}
          pin={{ left: 836, top: -10, delay: 9 }}
          surfaceStyle={{
            background: GRID_PAPER_BG,
            border: '1px solid rgba(120, 102, 76, 0.36)',
          }}
        >
          <Panorama3YChart drawStart={fPanoIn + 6} fNode1={fNode1} fNode2={fNode2} fNode3={fNode3} fNode4={fNode4} />
        </ArchivalCard>

        {/* Act A Card 2: 2026-11-27 State Council Policy Clipping */}
        <ArchivalCard
          enterFrame={fScIn}
          enterType="slideBottom"
          exitFrame={fClearUpper}
          exitType="sweepRight"
          left={248}
          top={562}
          width={1424}
          rotate={0.45}
          zIndex={18}
          tapes={[
            { left: 36, top: -13, width: 128, rotate: -14, delay: 8 },
            { right: 36, top: -11, width: 128, rotate: 14, delay: 12 },
          ]}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #F6F0E2 0%, #E7DCC6 100%)',
            clipPath: TORN_CLIP,
          }}
        >
          <div style={{ padding: '26px 40px 30px', position: 'relative' }}>
            <RubberStamp text="常态化稳市机制" slamFrame={fStampNorm} right={38} top={22} />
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
              <span>新华网政策原稿 · 2026-11-27 12:24 · 国务院常务会议</span>
              <span>FILE #SC-20261127</span>
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 26, lineHeight: 1.72, color: '#1F1811', paddingRight: 185 }}>
              要推动上市公司加大分红回购力度，加力发挥“国家队”稳市作用，
              <HighlighterSweep startFrame={fHlOpt} duration={16}>
                进一步优化中央汇金公司的类“平准基金”功能
              </HighlighterSweep>
              ，
              <HighlighterSweep startFrame={fHlLiq} duration={16}>
                提供充足流动性保障
              </HighlighterSweep>
              。
            </div>
          </div>
        </ArchivalCard>

        {/* Act B: Header Banner for 3 Practical Rulers */}
        <ArchivalCard
          enterFrame={fRulerHeader}
          enterType="drop"
          left={400}
          top={68}
          width={1120}
          rotate={-0.3}
          zIndex={16}
          dim={rulerDim}
          surfaceStyle={{
            background: 'linear-gradient(155deg, #251C14 0%, #17110C 100%)',
            border: '2px solid rgba(245, 195, 88, 0.45)',
            borderRadius: 6,
          }}
        >
          <div style={{ padding: '16px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.16em', color: '#E8B856' }}>
                INVESTOR FRAMEWORK // 复盘三年四战带走的实战思考框架
              </div>
              <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 900, color: '#FFF7E8', marginTop: 2 }}>
                普通投资者的三把思考尺子
              </div>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 16, fontWeight: 800, color: '#D7C39F' }}>
              SIGNAL · VERB · RISK
            </div>
          </div>
        </ArchivalCard>

        {/* Act B: Three Side-by-Side Practical Checklist Cards */}
        {rulers.map(r => (
          <ArchivalCard
            key={r.num}
            enterFrame={r.enter}
            enterType="drop"
            left={r.left}
            top={192}
            width={536}
            height={458}
            rotate={r.rotate}
            zIndex={18}
            dim={rulerDim}
            tapes={[{ left: 204, top: -15, width: 128, rotate: r.rotate * -2, delay: 8 }]}
            surfaceStyle={{
              background: 'linear-gradient(160deg, #FAF5E9 0%, #ECE0CA 100%)',
              borderTop: `6px solid ${r.accent}`,
              borderRadius: 4,
            }}
          >
            <div style={{ padding: '24px 26px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1.5px solid rgba(40,32,22,0.2)', paddingBottom: 10, marginBottom: 16 }}>
                <div>
                  <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 900, color: r.accent, letterSpacing: '0.14em' }}>
                    RULER {r.num} // 实战尺子
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 900, color: '#1B150E', marginTop: 3 }}>
                    {r.title}
                  </div>
                </div>
                <div style={{ fontFamily: MONO, fontSize: 36, fontWeight: 900, color: 'rgba(30,22,14,0.14)' }}>
                  {r.num}
                </div>
              </div>

              <div style={{ fontFamily: SANS, fontSize: 16, fontWeight: 700, color: '#5A4A36', marginBottom: 14 }}>
                {r.subtitle}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {r.points.map((pt, idx) => {
                  const pf = r.enter + 14 + idx * 14
                  const p = spring({ frame: Math.max(0, frame - pf), fps: 30, config: { damping: 16, stiffness: 190 } })
                  return (
                    <div
                      key={pt.k}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 6,
                        backgroundColor: 'rgba(255, 253, 247, 0.85)',
                        borderLeft: `4px solid ${r.accent}`,
                        opacity: frame >= pf ? Math.min(1, p) : 0.2,
                        transform: `translateY(${frame >= pf ? ((1 - p) * 10).toFixed(1) : 10}px)`,
                      }}
                    >
                      <div style={{ fontFamily: SANS, fontSize: 17, fontWeight: 900, color: '#1F1811' }}>{pt.k}</div>
                      <div style={{ fontFamily: SANS, fontSize: 15, color: '#4B3E2E', marginTop: 2, lineHeight: 1.4 }}>
                        {pt.v}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </ArchivalCard>
        ))}

        {/* Act C: Hardcover Finale Title & Provenance Plaque */}
        <ArchivalCard
          enterFrame={fFinale}
          enterType="slideBottom"
          left={240}
          top={682}
          width={1440}
          rotate={0}
          zIndex={26}
          surfaceStyle={{
            background: 'linear-gradient(160deg, #211811 0%, #120C08 100%)',
            border: '2px solid rgba(245, 195, 88, 0.56)',
            borderRadius: 8,
          }}
        >
          <div style={{ padding: '22px 40px 24px', textAlign: 'center' }}>
            <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: '0.2em', color: '#E8B856' }}>
              ARCHIVE CLOSED // 2023.10 — 2026.11 · 国家队三年操盘进化史
            </div>
            <div style={{ fontFamily: SANS, fontSize: 38, fontWeight: 900, color: '#FFF8EA', marginTop: 6, letterSpacing: '0.03em' }}>
              看懂操盘规则，方能在极端波动中守住筹码
            </div>
            <div style={{ fontFamily: SANS, fontSize: 14, color: '#BFA988', marginTop: 10, lineHeight: 1.5 }}>
              数据溯源：沪深300 / 中证1000 / 510300 / 510500 / 512100 真实日线行情（截至 2026-12-01） · 公告源自中央汇金、四大行、中国诚通、中国国新、央行及国常会公开披露 · 仅作历史复盘研究，不构成投资建议
            </div>
          </div>
        </ArchivalCard>
      </DeskCamera>

      <FolderChapterCover
        caseCode="CASE 04"
        period="2026.11"
        title="制度定型"
        subtitle="三年 785 个交易日全景演进与普通投资者的三把尺子"
      />
      <DeskSubtitles cues={subtitleCues} />
    </AbsoluteFill>
  )
}