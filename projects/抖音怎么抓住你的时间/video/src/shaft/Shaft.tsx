import type { CSSProperties, ReactNode } from 'react'
import { hash, SANS, type Look } from './looks'

export const W = 1080
export const H = 1920
export const DEPTH = 6000
const ALONG = 320
const STEP = 400

const TAGS = ['#深夜美食', '#猫', '#变美', '#搞笑', '#情感', '#健身', '#旅行', '#游戏', '#萌宠', '#穿搭', '#剧情', '#八卦']
const ICONS = ['🍜', '🐱', '💄', '😂', '💔', '💪', '✈️', '🎮', '🐶', '👗', '🎬', '👀']

type WallId = 'left' | 'right' | 'top' | 'bottom'

const wallBox: Record<WallId, CSSProperties> = {
  left: { left: -W / 2, top: -H / 2, width: DEPTH, height: H, transformOrigin: 'left center', transform: 'rotateY(90deg)' },
  right: { left: W / 2 - DEPTH, top: -H / 2, width: DEPTH, height: H, transformOrigin: 'right center', transform: 'rotateY(-90deg)' },
  top: { left: -W / 2, top: -H / 2, width: W, height: DEPTH, transformOrigin: 'center top', transform: 'rotateX(-90deg)' },
  bottom: { left: -W / 2, top: H / 2 - DEPTH, width: W, height: DEPTH, transformOrigin: 'center bottom', transform: 'rotateX(90deg)' },
}

const fogDirection: Record<WallId, string> = { left: 'to right', right: 'to left', top: 'to bottom', bottom: 'to top' }

const Card = ({ look, seed, fog }: { look: Look; seed: number; fog: number }) => {
  const i = Math.floor(hash(seed, 3) * TAGS.length)
  const accent = look.accents[Math.floor(hash(seed, 5) * look.accents.length)]
  const marked = look.id === 'C' && hash(seed, 9) < 0.18
  const base: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 18, overflow: 'hidden', fontFamily: SANS }
  const skin: Record<Look['id'], CSSProperties> = {
    A: { background: `linear-gradient(160deg, ${accent}55, #12082e 70%)`, border: `3px solid ${accent}`, boxShadow: `0 0 24px ${accent}aa` },
    B: {
      background: `${accent}`,
      border: '12px solid #fbf3e4',
      borderRadius: 6,
      boxShadow: '10px 14px 0 rgba(60,35,20,0.35)',
      transform: `rotate(${(hash(seed, 7) - 0.5) * 8}deg)`,
    },
    C: { background: 'linear-gradient(160deg, #2a2a2a, #0d0d0d)', border: '2px solid rgba(255,255,255,0.22)', filter: 'grayscale(1)' },
  }
  const textColor = look.id === 'B' ? look.ink : '#fff'
  return (
    <div style={{ ...base, ...skin[look.id] }}>
      <div style={{ position: 'absolute', top: '22%', width: '100%', textAlign: 'center', fontSize: 130 }}>{ICONS[i]}</div>
      <div style={{ position: 'absolute', left: 22, bottom: 58, fontSize: 40, fontWeight: 800, color: textColor }}>{TAGS[i]}</div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 30, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.25)' }}>
        <div style={{ width: `${30 + hash(seed, 11) * 60}%`, height: '100%', borderRadius: 4, background: look.id === 'B' ? look.highlight : accent }} />
      </div>
      <div style={{ position: 'absolute', right: 20, top: 18, fontSize: 44, color: textColor }}>♥</div>
      {marked && (
        <div style={{ position: 'absolute', inset: 10, border: `4px solid ${look.highlight}`, borderRadius: 8, color: look.highlight, fontSize: 34, fontWeight: 800, padding: 8 }}>
          已记录
        </div>
      )}
      <div style={{ position: 'absolute', inset: -12, background: look.fog, opacity: fog }} />
    </div>
  )
}

const Wall = ({ id, look, camZ }: { id: WallId; look: Look; camZ: number }) => {
  const side = id === 'left' || id === 'right'
  const across = side ? H : W
  const cardAcross = side ? 420 : 300
  const lanes = Math.floor(across / (cardAcross + 60))
  const gap = (across - lanes * cardAcross) / (lanes + 1)
  const cards: ReactNode[] = []
  for (let depth = 40; depth < DEPTH - ALONG; depth += STEP) {
    if (depth < camZ + 60) continue
    for (let lane = 0; lane < lanes; lane++) {
      const seed = depth * 7 + lane * 13 + id.length * 101
      const offset = gap + lane * (cardAcross + gap)
      const fog = Math.min(look.fogMax, ((depth - camZ) / (DEPTH * 0.75)) * look.fogMax)
      const pos: CSSProperties =
        id === 'left'
          ? { left: depth, top: offset, width: ALONG, height: cardAcross }
          : id === 'right'
            ? { left: DEPTH - depth - ALONG, top: offset, width: ALONG, height: cardAcross }
            : id === 'top'
              ? { top: depth, left: offset, width: cardAcross, height: ALONG }
              : { top: DEPTH - depth - ALONG, left: offset, width: cardAcross, height: ALONG }
      cards.push(
        <div key={seed} style={{ position: 'absolute', ...pos }}>
          <Card look={look} seed={seed} fog={fog} />
        </div>,
      )
    }
  }
  return (
    <div style={{ position: 'absolute', ...wallBox[id], background: look.panel }}>
      {cards}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${fogDirection[id]}, transparent 0%, ${look.fog}cc 85%)`, pointerEvents: 'none' }} />
    </div>
  )
}

export const Shaft = ({ look, camZ, floor }: { look: Look; camZ: number; floor: ReactNode }) => (
  <div style={{ position: 'absolute', inset: 0, perspective: 700, perspectiveOrigin: '50% 50%', overflow: 'hidden', background: look.bg }}>
    <div style={{ position: 'absolute', left: W / 2, top: H / 2, transformStyle: 'preserve-3d', transform: `translateZ(${camZ}px)` }}>
      {(['left', 'right', 'top', 'bottom'] as WallId[]).map(id => (
        <Wall key={id} id={id} look={look} camZ={camZ} />
      ))}
      <div style={{ position: 'absolute', left: -W / 2, top: -H / 2, width: W, height: H, transform: `translateZ(${-DEPTH}px)`, background: look.bg }}>{floor}</div>
    </div>
  </div>
)
