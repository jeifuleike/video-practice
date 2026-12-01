import type { FC } from 'react'
import { EditorialStage } from '../components/EditorialChrome'
import { EVENT_ANCHOR_X, IndexChart } from '../components/IndexChart'
import { BENCHMARK, EVT_20240206, LAST_KNOWN_BAR, PRE_REVEAL_CSI300 } from '../data/sampleData'
import { fonts, layout, palette, tabularStyle, typeScale } from '../theme'

export const StillPaperEvidence: FC = () => {
  const c = palette.paper
  const quote = EVT_20240206.quote
  const idx = quote.indexOf('近日')
  return (
    <EditorialStage
      field="paper"
      eyebrow="风格样帧 01 · 暖白纸面原件"
      rightTag="2024-02-06"
      source="来源：新华社 2024-02-06 11:04 附中央汇金官网截图报道"
    >
      <div style={{ position: 'absolute', left: layout.marginX, top: layout.titleY, fontSize: typeScale.note, fontWeight: 700, color: c.secondary }}>
        中央汇金投资有限责任公司 · 2024 年 2 月 6 日公告原文
      </div>
      <div
        style={{
          position: 'absolute',
          left: layout.marginX,
          top: 232,
          width: 1460,
          borderLeft: `5px solid ${c.accent}`,
          paddingLeft: 44,
          paddingTop: 12,
          paddingBottom: 16,
          fontSize: 48,
          fontWeight: 500,
          lineHeight: 1.72,
        }}
      >
        <span style={{ opacity: 0.54 }}>{quote.slice(0, idx)}</span>
        <span
          style={{
            color: c.accent,
            fontWeight: 700,
            backgroundColor: c.accentWash,
            borderBottom: `4px solid ${c.accent}`,
            padding: '0 6px 2px',
            borderRadius: 3,
          }}
        >
          近日
        </span>
        <span style={{ opacity: 0.54 }}>{quote.slice(idx + 2)}</span>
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
        }}
      >
        <span style={{ fontSize: typeScale.note, fontWeight: 700, color: c.accent }}>可确认事实</span>
        <span style={{ fontSize: typeScale.label, fontWeight: 600 }}>
          截至 2024 年 2 月 6 日公告发布时，扩大 ETF 增持范围已经发生。
        </span>
      </div>
    </EditorialStage>
  )
}

export const StillInkChart: FC = () => {
  const c = palette.ink
  return (
    <EditorialStage
      field="ink"
      eyebrow="风格样帧 02 · 墨色底行情落标"
      rightTag={`${BENCHMARK.symbol} · ${BENCHMARK.name}`}
      source={`沪深300价格指数（点）· 截至 ${LAST_KNOWN_BAR.date} 收盘 ${LAST_KNOWN_BAR.close.toLocaleString('en-US', { minimumFractionDigits: 2 })} · 来源：公开日线行情`}
    >
      <div style={{ position: 'absolute', left: layout.marginX, top: layout.titleY, fontSize: typeScale.title, fontWeight: 700, lineHeight: 1.18 }}>
        2024 年 2 月 6 日，可以确认的标签
      </div>
      <div style={{ position: 'absolute', left: layout.marginX, top: 274 }}>
        <IndexChart
          bars={PRE_REVEAL_CSI300}
          drawProgress={1}
          highlightAnchor
          rightOverlay={
            <div style={{ position: 'absolute', left: EVENT_ANCHOR_X + 30, top: 56, width: 344, display: 'flex', flexDirection: 'column', gap: 28 }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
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
              <div style={{ borderTop: `1.5px solid ${c.hairline}`, paddingTop: 18 }}>
                <div style={{ fontSize: typeScale.note, color: c.muted }}>公告日期</div>
                <div style={{ fontFamily: fonts.mono, fontSize: typeScale.label, fontWeight: 700, color: c.accent, marginTop: 6, ...tabularStyle }}>
                  2024-02-06
                </div>
              </div>
              <div style={{ border: '1.5px dashed rgba(244, 241, 234, 0.34)', borderRadius: 6, padding: '16px 20px', backgroundColor: 'rgba(26, 30, 39, 0.72)' }}>
                <div style={{ fontSize: typeScale.note, color: c.muted }}>成交日期</div>
                <div style={{ fontSize: 32, fontWeight: 600, color: c.ink, marginTop: 6 }}>具体日期未披露</div>
              </div>
            </div>
          }
        />
      </div>
    </EditorialStage>
  )
}

export const StillTypographyQuestion: FC = () => {
  const c = palette.paper
  return (
    <EditorialStage
      field="paper"
      eyebrow="风格样帧 03 · 纯文字独立提问"
      rightTag="2024-02-06"
      source="来源：中央汇金官网公告（2024-02-06）· 先作答，再读原文核对"
    >
      <div style={{ position: 'absolute', left: layout.marginX, top: 204 }}>
        <div style={{ fontFamily: fonts.mono, fontSize: typeScale.display, fontWeight: 700, lineHeight: 0.96, letterSpacing: '-0.04em', color: c.otherData, ...tabularStyle }}>
          2024
        </div>
        <div style={{ fontSize: typeScale.title, fontWeight: 700, lineHeight: 1.32, letterSpacing: '-0.02em', marginTop: 28 }}>
          二月六日，汇金发了公告。
          <br />
          这一天，在图上该叫什么？
        </div>
        <div style={{ display: 'flex', gap: 28, marginTop: 56 }}>
          {['买入日', '公告日'].map(opt => (
            <div
              key={opt}
              style={{
                width: 260,
                height: 82,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: `2px solid ${c.ink}`,
                borderRadius: 6,
                fontSize: typeScale.label,
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              {opt}
            </div>
          ))}
        </div>
      </div>
    </EditorialStage>
  )
}
