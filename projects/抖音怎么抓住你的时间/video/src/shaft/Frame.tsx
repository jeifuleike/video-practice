import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { hash, looks, MONO, SANS, type LookId, type Look, type Shot } from './looks'
import { Portrait } from './Portrait'
import { DEPTH, H, Shaft, W } from './Shaft'

const Streaks = ({ look }: { look: Look }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    {Array.from({ length: 70 }, (_, k) => {
      const a = hash(k, 31) * Math.PI * 2
      const r1 = 380 + hash(k, 37) * 300
      const r2 = r1 + 260 + hash(k, 41) * 500
      const [cx, cy] = [W / 2, H / 2]
      if (look.id === 'B') {
        const r = (r1 + r2) / 2
        return <rect key={k} x={cx + Math.cos(a) * r} y={cy + Math.sin(a) * r} width={22} height={34} fill={look.accents[k % look.accents.length]} opacity={0.85} transform={`rotate(${a * 57} ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r})`} />
      }
      return (
        <line key={k} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke={look.id === 'A' ? look.accents[k % 2] : '#ffffff'} strokeWidth={look.id === 'A' ? 3 : 1.5} opacity={0.45} />
      )
    })}
  </svg>
)

const Subtitle = ({ look, before, hit, after }: { look: Look; before: string; hit: string; after: string }) => {
  const text = { A: { color: '#fff', textShadow: `0 0 18px ${look.accents[0]}, 0 4px 0 #000` }, B: { color: look.ink }, C: { color: '#fff' } }[look.id]
  const hitStyle = { A: { color: look.highlight, textShadow: `0 0 24px ${look.highlight}, 0 4px 0 #000` }, B: { color: look.highlight }, C: { color: look.highlight } }[look.id]
  const wrap = {
    A: { background: 'rgba(3,4,11,0.82)', padding: '14px 34px', borderRadius: 14, border: `2px solid ${look.accents[0]}88`, boxShadow: `0 0 30px ${look.accents[0]}55` },
    B: { background: '#fbf3e4', padding: '18px 34px', borderRadius: 6, boxShadow: '8px 10px 0 rgba(40,20,10,0.45)', transform: 'rotate(-1.5deg)' },
    C: { background: '#000', padding: '14px 30px', borderLeft: `8px solid ${look.highlight}` },
  }[look.id]
  return (
    <div style={{ position: 'absolute', left: 80, width: 840, top: 1290, display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 66, letterSpacing: 2, ...wrap, ...text }}>
        {before}
        <span style={hitStyle}>{hit}</span>
        {after}
      </div>
    </div>
  )
}

const Caption = ({ look, children }: { look: Look; children: ReactNode }) => (
  <div style={{ position: 'absolute', left: 80, width: 840, top: 1170, textAlign: 'center', fontFamily: SANS, fontSize: 30, lineHeight: 1.45, fontWeight: 500, color: look.muted, textShadow: '0 2px 6px #000' }}>
    {children}
  </div>
)

const FACE = { left: 352, top: 582, width: 376, height: 534 }

const Hud = ({ shot }: { shot: Shot }) => {
  const red = looks.C.highlight
  const corner = (style: CSSProperties) => <div style={{ position: 'absolute', width: 56, height: 56, borderColor: red, borderStyle: 'solid', borderWidth: 0, ...style }} />
  return (
    <>
      <div style={{ position: 'absolute', left: 80, top: 210, fontFamily: MONO, fontSize: 30, color: red, letterSpacing: 2 }}>
        ● REC　{shot === 'hook' ? '正在记录你的停留' : '画像已完成'}
      </div>
      {shot === 'portrait' && (
        <>
          <div style={{ position: 'absolute', ...FACE }}>
            {corner({ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5 })}
            {corner({ right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5 })}
            {corner({ left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5 })}
            {corner({ right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5 })}
          </div>
          {['深夜美食', '猫', '失眠', '想减肥'].map((tag, k) => (
            <div key={tag} style={{ position: 'absolute', left: k % 2 ? 760 : 90, top: 640 + k * 110, fontFamily: SANS, fontSize: 32, fontWeight: 700, color: '#fff', border: `2px solid ${red}`, padding: '6px 14px', background: 'rgba(0,0,0,0.6)' }}>
              {tag}
            </div>
          ))}
        </>
      )}
    </>
  )
}

export const Frame = ({ look: lookId, shot }: { look: LookId; shot: Shot }) => {
  const look = looks[lookId]
  const hook = shot === 'hook'
  const camZ = hook ? 250 : DEPTH - 520
  const floor = <Portrait look={look} width={W} height={H} reveal={hook ? 0.08 : 1} eyesOpen={!hook} />
  return (
    <AbsoluteFill style={{ background: look.bg }}>
      <Shaft look={look} camZ={camZ} floor={floor} />
      {hook && <Streaks look={look} />}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)' }} />
      {lookId === 'C' && <Hud shot={shot} />}
      {hook ? (
        <Subtitle look={look} before="其实，你在" hit="往下掉" after="。" />
      ) : (
        <>
          <Caption look={look}>
            “算法的本质是通过数学计算预估用户行为概率。”
            <br />
            ——抖音安全与信任中心
          </Caption>
          <Subtitle look={look} before="是你会在哪儿" hit="停下" after="。" />
        </>
      )}
    </AbsoluteFill>
  )
}
