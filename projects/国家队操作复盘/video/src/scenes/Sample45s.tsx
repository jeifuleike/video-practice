import { Audio } from '@remotion/media'
import type { FC, ReactNode } from 'react'
import { useMemo } from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { EditorialStage } from '../components/EditorialChrome'
import { EVENT_ANCHOR_X, IndexChart } from '../components/IndexChart'
import { Subtitles } from '../components/Subtitles'
import { BENCHMARK, EVT_20231023, EVT_20240206, LAST_KNOWN_BAR, PRE_REVEAL_CSI300 } from '../data/sampleData'
import { clamp, easeOut, progress } from '../lib/anim'
import { chunkCue, cueTextFrame, type SubtitleCue } from '../lib/captions'
import { FPS, type LineTiming, type SampleTiming, type SceneTiming } from '../lib/timeline'
import { fonts, layout, palette, tabularStyle, typeScale } from '../theme'

const safeCueFrame = (line: LineTiming | undefined, phrase: string) => {
  if (!line) return 0
  return cueTextFrame({ from: line.from, duration: line.duration, text: line.text, em: line.em, speech: line.speech }, phrase, FPS)
}

const renderHighlightedQuote = (quote: string, keyword: string, lit: number): ReactNode => {
  const idx = quote.indexOf(keyword)
  if (idx < 0) return quote
  const before = quote.slice(0, idx)
  const after = quote.slice(idx + keyword.length)
  const c = palette.paper
  const dimOpacity = interpolate(lit, [0, 1], [1, 0.54], clamp)
  const bgAlpha = interpolate(lit, [0, 1], [0, 0.18], clamp)
  return (
    <>
      <span style={{ opacity: dimOpacity }}>{before}</span>
      <span
        style={{
          color: lit > 0.15 ? c.accent : c.ink,
          fontWeight: 700,
          backgroundColor: `rgba(180, 83, 9, ${bgAlpha.toFixed(3)})`,
          borderBottom: lit > 0.15 ? `4px solid rgba(180, 83, 9, ${lit.toFixed(3)})` : '4px solid transparent',
          padding: '0 6px 2px',
          borderRadius: 3,
        }}
      >
        {keyword}
      </span>
      <span style={{ opacity: dimOpacity }}>{after}</span>
    </>
  )
}

const Scene01Notice: FC<{ timing: SceneTiming }> = () => {
  const frame = useCurrentFrame()
  const c = palette.paper
  const dateIn = progress(frame, 4, 14, easeOut)
  const cardIn = progress(frame, 12, 16, easeOut)

  return (
    <EditorialStage
      field="paper"
      eyebrow="第二章 · 哪天买的"
      rightTag="2024-02-06"
      source="来源：中央汇金投资有限责任公司官网公告（新华社 2024-02-06 附官网截图报道）"
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 158,
          opacity: dateIn,
          transform: `translateY(${(1 - dateIn) * 16}px)`,
        }}
      >
        <div
          style={{
            fontFamily: fonts.mono,
            fontSize: typeScale.figure,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            lineHeight: 1.0,
            ...tabularStyle,
          }}
        >
          <span>2024 </span>
          <span style={{ color: c.muted }}>/</span>
          <span style={{ color: c.accent }}> 02 </span>
          <span style={{ color: c.muted }}>/</span>
          <span style={{ color: c.accent }}> 06</span>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 340,
          width: layout.contentWidth,
          borderTop: `3px solid ${c.ink}`,
          borderBottom: `1.5px solid ${c.hairline}`,
          padding: '44px 0 48px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 14}px)`,
        }}
      >
        <div style={{ maxWidth: 1080 }}>
          <div style={{ fontSize: typeScale.note, color: c.secondary, marginBottom: 18 }}>公开披露文件 · 官网公告</div>
          <div style={{ fontSize: typeScale.title, fontWeight: 700, lineHeight: 1.22, letterSpacing: '-0.02em' }}>
            中央汇金公司公告
          </div>
          <div style={{ fontSize: typeScale.label, color: c.secondary, marginTop: 22, lineHeight: 1.55 }}>
            宣布扩大交易型开放式指数基金（ETF）增持范围
          </div>
        </div>

        <div
          style={{
            width: 520,
            borderLeft: `1.5px solid ${c.hairline}`,
            paddingLeft: 40,
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          <div>
            <div style={{ fontSize: typeScale.note, color: c.muted }}>发布机构</div>
            <div style={{ fontSize: typeScale.label, fontWeight: 700, marginTop: 6, whiteSpace: 'nowrap' }}>{EVT_20240206.entity}</div>
          </div>
          <div>
            <div style={{ fontSize: typeScale.note, color: c.muted }}>披露日期</div>
            <div style={{ fontFamily: fonts.mono, fontSize: typeScale.label, fontWeight: 700, color: c.accent, marginTop: 6, ...tabularStyle }}>
              {EVT_20240206.disclosureDate}
            </div>
          </div>
        </div>
      </div>
    </EditorialStage>
  )
}

const Scene02Question: FC<{ timing: SceneTiming }> = ({ timing }) => {
  const frame = useCurrentFrame()
  const c = palette.ink
  const line0 = timing.lines[0]
  const line1 = timing.lines[1]
  const drawProgress = interpolate(frame, [4, Math.max(36, (line0?.from ?? 10) + (line0?.duration ?? 54))], [0, 1], clamp)
  const optionsStart = line1?.from ?? 64
  const optionsIn = progress(frame, optionsStart, 12, easeOut)

  return (
    <EditorialStage
      field="ink"
      eyebrow="第二章 · 哪天买的"
      rightTag={`${BENCHMARK.symbol} · ${BENCHMARK.name}`}
      source={`沪深300价格指数（点）· 截至 ${LAST_KNOWN_BAR.date} 收盘 ${LAST_KNOWN_BAR.close.toLocaleString('en-US', { minimumFractionDigits: 2 })} · 公告后走势未展开`}
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: layout.titleY,
          fontSize: typeScale.title,
          fontWeight: 700,
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
        }}
      >
        2024 年 2 月 6 日，在图上该叫什么？
      </div>

      <div style={{ position: 'absolute', left: layout.marginX, top: 274 }}>
        <IndexChart
          bars={PRE_REVEAL_CSI300}
          drawProgress={drawProgress}
          rightOverlay={
            <div
              style={{
                position: 'absolute',
                left: EVENT_ANCHOR_X + 34,
                top: 96,
                width: 310,
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
                opacity: optionsIn,
                transform: `translateY(${(1 - optionsIn) * 12}px)`,
              }}
            >
              {['买入日', '公告日'].map(choice => (
                <div
                  key={choice}
                  style={{
                    height: 82,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: c.surface,
                    border: '2px solid rgba(244, 241, 234, 0.48)',
                    borderRadius: 6,
                    fontSize: typeScale.label,
                    fontWeight: 700,
                    color: c.ink,
                    letterSpacing: '0.06em',
                  }}
                >
                  {choice}
                </div>
              ))}
              <div style={{ fontSize: typeScale.note, color: c.muted, lineHeight: 1.45, marginTop: 4 }}>
                右侧为公告后区间
                <br />
                先按已知信息判断
              </div>
            </div>
          }
        />
      </div>
    </EditorialStage>
  )
}

const Scene03Evidence: FC<{ timing: SceneTiming }> = ({ timing }) => {
  const frame = useCurrentFrame()
  const c = palette.paper
  const line0 = timing.lines[0]
  const line1 = timing.lines[1]
  const recentCue = safeCueFrame(line0, '近日')
  const lit = interpolate(frame, [recentCue - 2, recentCue + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
  const takeawayIn = progress(frame, line1?.from ?? recentCue + 36, 12, easeOut)

  return (
    <EditorialStage
      field="paper"
      eyebrow="原件核对 · 中央汇金公司公告"
      rightTag="2024-02-06"
      source="来源：新华社 2024-02-06 11:04 附中央汇金官网截图报道"
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: layout.titleY,
          fontSize: typeScale.note,
          fontWeight: 700,
          color: c.secondary,
          letterSpacing: '0.04em',
        }}
      >
        中央汇金投资有限责任公司 · 2024 年 2 月 6 日公告原文
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 232,
          width: 1460,
          borderLeft: `5px solid ${lit > 0.2 ? c.accent : c.ink}`,
          paddingLeft: 44,
          paddingTop: 12,
          paddingBottom: 16,
        }}
      >
        <div style={{ fontSize: 48, fontWeight: 500, lineHeight: 1.72, letterSpacing: '0.01em', color: c.ink }}>
          {renderHighlightedQuote(EVT_20240206.quote, '近日', lit)}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 668,
          width: layout.contentWidth,
          borderTop: `1.5px solid ${c.hairline}`,
          paddingTop: 32,
          display: 'flex',
          alignItems: 'baseline',
          gap: 32,
          opacity: takeawayIn,
          transform: `translateY(${(1 - takeawayIn) * 12}px)`,
        }}
      >
        <span style={{ fontSize: typeScale.note, fontWeight: 700, color: c.accent, flexShrink: 0 }}>可确认事实</span>
        <span style={{ fontSize: typeScale.label, fontWeight: 600, color: c.ink, lineHeight: 1.45 }}>
          截至 2024 年 2 月 6 日公告发布时，扩大 ETF 增持范围已经发生。
        </span>
      </div>
    </EditorialStage>
  )
}

const Scene04Label: FC<{ timing: SceneTiming }> = ({ timing }) => {
  const frame = useCurrentFrame()
  const c = palette.ink
  const line0 = timing.lines[0]
  const line1 = timing.lines[1]
  const stampCue = safeCueFrame(line0, '公告日')
  const stamped = interpolate(frame, [stampCue - 1, stampCue + 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
  const detailIn = progress(frame, line1?.from ?? stampCue + 36, 12, easeOut)

  return (
    <EditorialStage
      field="ink"
      eyebrow="第二章 · 哪天买的"
      rightTag={`${BENCHMARK.symbol} · ${BENCHMARK.name}`}
      source={`沪深300价格指数（点）· 截至 ${LAST_KNOWN_BAR.date} 收盘 ${LAST_KNOWN_BAR.close.toLocaleString('en-US', { minimumFractionDigits: 2 })} · 来源：公开日线行情`}
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: layout.titleY,
          fontSize: typeScale.title,
          fontWeight: 700,
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
        }}
      >
        2024 年 2 月 6 日，可以确认的标签
      </div>

      <div style={{ position: 'absolute', left: layout.marginX, top: 274 }}>
        <IndexChart
          bars={PRE_REVEAL_CSI300}
          drawProgress={1}
          highlightAnchor={stamped > 0.25}
          rightOverlay={
            <div
              style={{
                position: 'absolute',
                left: EVENT_ANCHOR_X + 30,
                top: 56,
                width: 344,
                display: 'flex',
                flexDirection: 'column',
                gap: 28,
              }}
            >
              <div
                style={{
                  opacity: stamped,
                  transform: `scale(${interpolate(stamped, [0, 1], [1.08, 1], clamp)})`,
                  transformOrigin: 'left center',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '16px 32px',
                    backgroundColor: c.accent,
                    color: c.bg,
                    borderRadius: 6,
                    fontSize: 42,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                  }}
                >
                  公告日
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                  opacity: detailIn,
                  transform: `translateY(${(1 - detailIn) * 10}px)`,
                }}
              >
                <div style={{ borderTop: `1.5px solid ${c.hairline}`, paddingTop: 18 }}>
                  <div style={{ fontSize: typeScale.note, color: c.muted }}>公告日期</div>
                  <div style={{ fontFamily: fonts.mono, fontSize: typeScale.label, fontWeight: 700, color: c.accent, marginTop: 6, ...tabularStyle }}>
                    2024-02-06
                  </div>
                </div>
                <div
                  style={{
                    border: '1.5px dashed rgba(244, 241, 234, 0.34)',
                    borderRadius: 6,
                    padding: '16px 20px',
                    backgroundColor: 'rgba(26, 30, 39, 0.72)',
                  }}
                >
                  <div style={{ fontSize: typeScale.note, color: c.muted }}>成交日期</div>
                  <div style={{ fontSize: 32, fontWeight: 600, color: c.ink, marginTop: 6 }}>具体日期未披露</div>
                </div>
              </div>
            </div>
          }
        />
      </div>
    </EditorialStage>
  )
}

const Scene05Compare: FC<{ timing: SceneTiming }> = ({ timing }) => {
  const frame = useCurrentFrame()
  const c = palette.paper
  const line0 = timing.lines[0]
  const line1 = timing.lines[1]
  const todayCue = safeCueFrame(line0, '今日')
  const recentCue = safeCueFrame(line0, '近日')
  const todayLit = interpolate(frame, [todayCue - 2, todayCue + 8], [0, 1], clamp)
  const recentLit = interpolate(frame, [recentCue - 2, recentCue + 8], [0, 1], clamp)
  const verdictIn = progress(frame, line1?.from ?? recentCue + 30, 12, easeOut)

  const cards = [
    {
      date: EVT_20231023.disclosureDate,
      tag: '2023 年 10 月 23 日公告',
      quote: EVT_20231023.quote,
      keyword: '今日',
      lit: todayLit,
      verdict: '可标当日买入（2023-10-23）',
    },
    {
      date: EVT_20240206.disclosureDate,
      tag: '2024 年 2 月 6 日公告',
      quote: '……已于近日扩大交易型开放式指数基金（ETF）增持范围，并将持续加大增持力度、扩大增持规模……',
      keyword: '近日',
      lit: recentLit,
      verdict: '可标公告日（具体成交日未披露）',
    },
  ]

  return (
    <EditorialStage
      field="paper"
      eyebrow="对读原文 · 两个日期限定词"
      rightTag="2023-10-23 / 2024-02-06"
      source="来源：中央汇金官网公告（2023-10-23 央视新闻转载；2024-02-06 新华社附截图报道）"
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: layout.titleY,
          fontSize: typeScale.title,
          fontWeight: 700,
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
        }}
      >
        一字之差，决定横轴怎么标
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 268,
          width: layout.contentWidth,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 64,
        }}
      >
        {cards.map(card => (
          <div
            key={card.date}
            style={{
              borderTop: `3px solid ${card.lit > 0.2 ? c.accent : c.ink}`,
              paddingTop: 28,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: 510,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: typeScale.note,
                  fontWeight: 700,
                  color: card.lit > 0.2 ? c.accent : c.secondary,
                  ...tabularStyle,
                }}
              >
                {card.tag}
              </div>
              <div style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.68, marginTop: 26, color: c.ink }}>
                {renderHighlightedQuote(card.quote, card.keyword, card.lit)}
              </div>
            </div>

            <div
              style={{
                borderTop: `1.5px solid ${c.hairline}`,
                paddingTop: 22,
                marginTop: 28,
                opacity: verdictIn,
                transform: `translateY(${(1 - verdictIn) * 8}px)`,
              }}
            >
              <div style={{ fontSize: typeScale.note, color: c.muted }}>横轴标记结论</div>
              <div style={{ fontSize: typeScale.label, fontWeight: 700, color: c.ink, marginTop: 8 }}>{card.verdict}</div>
            </div>
          </div>
        ))}
      </div>
    </EditorialStage>
  )
}

const Scene06Close: FC<{ timing: SceneTiming }> = () => {
  const c = palette.paper
  const dark = palette.ink
  return (
    <EditorialStage
      field="paper"
      eyebrow="第二章 · 样片小结"
      rightTag="2024-02-06"
      source="来源：中央汇金官网公告（2023-10-23 / 2024-02-06）· 下一段进入公告后行情与市场宽度"
    >
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: layout.titleY,
          fontSize: typeScale.title,
          fontWeight: 700,
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
        }}
      >
        下次读到「近日」，你会怎么标？
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 280,
          width: layout.contentWidth,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 48,
        }}
      >
        <div style={{ backgroundColor: c.surface, padding: '30px 36px', borderLeft: `5px solid ${c.ink}` }}>
          <div style={{ fontFamily: fonts.mono, fontSize: typeScale.note, color: c.secondary, ...tabularStyle }}>
            2023-10-23 · 原词「今日」
          </div>
          <div style={{ fontSize: typeScale.label, fontWeight: 700, marginTop: 14 }}>当日买入（2023-10-23）</div>
        </div>
        <div style={{ backgroundColor: c.surface, padding: '30px 36px', borderLeft: `5px solid ${c.accent}` }}>
          <div style={{ fontFamily: fonts.mono, fontSize: typeScale.note, color: c.accent, fontWeight: 700, ...tabularStyle }}>
            2024-02-06 · 原词「近日」
          </div>
          <div style={{ fontSize: typeScale.label, fontWeight: 700, marginTop: 14 }}>公告日 · 具体成交日未披露</div>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 526,
          width: layout.contentWidth,
          height: 224,
          backgroundColor: dark.bg,
          color: dark.ink,
          padding: '38px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
          <div style={{ fontFamily: fonts.mono, fontSize: 52, fontWeight: 700, color: dark.accent, ...tabularStyle }}>
            2024-02-06
          </div>
          <div
            style={{
              padding: '12px 26px',
              backgroundColor: dark.accent,
              color: dark.bg,
              fontSize: typeScale.label,
              fontWeight: 700,
              borderRadius: 4,
            }}
          >
            公告日
          </div>
        </div>
        <div style={{ fontSize: typeScale.label, color: dark.secondary }}>下段展开：公告后宽基指数与市场宽度 →</div>
      </div>
    </EditorialStage>
  )
}

const SCENE_MAP: Record<string, FC<{ timing: SceneTiming }>> = {
  's01-notice': Scene01Notice,
  's02-question': Scene02Question,
  's03-evidence': Scene03Evidence,
  's04-label': Scene04Label,
  's05-compare': Scene05Compare,
  's06-close': Scene06Close,
}

const buildBedGain = (timing: SampleTiming) => {
  const speaking = new Uint8Array(timing.duration + 1)
  const quietPause = new Uint8Array(timing.duration + 1)
  for (const s of timing.scenes) {
    for (const l of s.lines) {
      const a = Math.max(0, s.from + l.from - 5)
      const b = Math.min(timing.duration, s.from + l.from + l.duration + 6)
      speaking.fill(1, a, b)
      if ((l.pause ?? 0) >= 1.5) {
        const qa = Math.min(timing.duration, s.from + l.from + l.duration + 6)
        const qb = Math.min(timing.duration, s.from + l.from + l.duration + Math.round((l.pause ?? 0) * FPS) - 4)
        if (qb > qa) quietPause.fill(1, qa, qb)
      }
    }
  }
  const gain = new Float32Array(timing.duration + 1)
  let level = 0.12
  for (let f = 0; f <= timing.duration; f++) {
    const target = quietPause[f] ? 0.015 : speaking[f] ? 0.075 : 0.14
    level += (target - level) * 0.1
    gain[f] = level
  }
  return gain
}

export const Sample45s: FC<{ timing: SampleTiming; includeBed?: boolean }> = ({ timing, includeBed = true }) => {
  const frame = useCurrentFrame()
  const cues: SubtitleCue[] = useMemo(
    () =>
      timing.scenes.flatMap(s =>
        s.lines.flatMap(l => chunkCue({ from: s.from + l.from, duration: l.duration, text: l.text, em: l.em, speech: l.speech }, FPS, 'zh')),
      ),
    [timing],
  )
  const bedGain = useMemo(() => buildBedGain(timing), [timing])

  const activeScene = timing.scenes.find(s => frame >= s.from && frame < s.from + s.duration) ?? timing.scenes[timing.scenes.length - 1]
  const s04 = timing.scenes.find(s => s.scene.id === 's04-label')
  const stampGlobalFrame = s04 ? s04.from + safeCueFrame(s04.lines[0], '公告日') : null

  return (
    <AbsoluteFill style={{ backgroundColor: palette[activeScene.scene.act].bg }}>
      {timing.scenes.map(s => {
        const Comp = SCENE_MAP[s.scene.id]
        if (!Comp) throw new Error(`Missing scene component: ${s.scene.id}`)
        return (
          <Sequence key={s.scene.id} from={s.from} durationInFrames={s.duration}>
            <Comp timing={s} />
          </Sequence>
        )
      })}

      <Subtitles cues={cues} field={activeScene.scene.act} />

      {timing.scenes.flatMap(s =>
        s.lines
          .filter(l => l.audio)
          .map(l => (
            <Sequence key={l.id} from={s.from + l.from} durationInFrames={l.duration + 6} layout="none">
              <Audio src={staticFile(l.audio as string)} volume={1} />
            </Sequence>
          )),
      )}

      {stampGlobalFrame !== null ? (
        <Sequence from={Math.max(0, stampGlobalFrame - 1)} durationInFrames={10} layout="none">
          <Audio src={staticFile('audio/sfx/stamp.wav')} volume={0.5} />
        </Sequence>
      ) : null}

      {includeBed ? (
        <Sequence from={0} durationInFrames={timing.duration} layout="none">
          <Audio
            src={staticFile('audio/sfx/calm-bed.wav')}
            loop
            loopVolumeCurveBehavior="extend"
            volume={f => {
              const fadeIn = interpolate(f, [0, 24], [0, 1], clamp)
              const fadeOut = interpolate(f, [timing.duration - 30, timing.duration - 1], [1, 0], clamp)
              return bedGain[Math.min(bedGain.length - 1, f)] * fadeIn * fadeOut
            }}
          />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  )
}
