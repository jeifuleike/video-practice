import { hash, type Look } from './looks'

const COLS = 44
const ROWS = 78

const inEllipse = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2

type Cell = { u: number; v: number; level: number; eye: boolean }

const sample = (u: number, v: number, eyesOpen: boolean): Cell | null => {
  const head = inEllipse(u, v, 0.5, 0.4, 0.3, 0.24)
  const neck = Math.abs(u - 0.5) < 0.09 && v > 0.6 && v < 0.74
  const shoulders = v > 0.71 && v < 0.96 && Math.abs(u - 0.5) < 0.13 + (v - 0.71) * 1.7
  if (head > 1 && !neck && !shoulders) return null
  let level = Math.max(0.15, 1 - Math.hypot(u - 0.42, v - 0.32) / 0.5)
  if (head <= 1 && v < 0.27) level *= 0.35
  if (shoulders || neck) level *= 0.55
  const eye = [0.39, 0.61].some(cu => inEllipse(u, v, cu, 0.4, 0.06, 0.016) <= 1)
  if (eye) return { u, v, level: eyesOpen ? 1 : 0.05, eye: eyesOpen }
  if ([0.39, 0.61].some(cu => inEllipse(u, v, cu, 0.372, 0.065, 0.006) <= 1)) level *= 0.3
  if (Math.abs(u - 0.5) < 0.012 && v > 0.42 && v < 0.47) level *= 0.5
  if (inEllipse(u, v, 0.5, 0.505, 0.075, 0.008) <= 1) level *= 0.25
  return { u, v, level, eye: false }
}

export const Portrait = ({ look, width, height, reveal, eyesOpen }: { look: Look; width: number; height: number; reveal: number; eyesOpen: boolean }) => {
  const cw = width / COLS
  const ch = height / ROWS
  const cells: Cell[] = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = sample((c + 0.5) / COLS, (r + 0.5) / ROWS, eyesOpen)
    if (cell) cells.push(cell)
  }
  const shown = (cell: Cell, k: number) => (hash(k, 17) < reveal ? 1 : 0.12)
  const skin = ['#f6d3b0', '#eebb93', '#dd9a76', '#b8735a', '#6b4232']
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="paper" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="3" dy="4" stdDeviation="1.5" floodColor="#3a2414" floodOpacity="0.45" />
        </filter>
      </defs>
      {look.id === 'B' && <rect width={width} height={height} fill="#c9a982" />}
      <g filter={look.id === 'A' ? 'url(#glow)' : look.id === 'B' ? 'url(#paper)' : undefined}>
        {cells.map((cell, k) => {
          const x = cell.u * width
          const y = cell.v * height
          const opacity = shown(cell, k) * (0.25 + cell.level * 0.75)
          if (look.id === 'A') {
            const color = cell.eye ? '#ffffff' : cell.level > 0.6 ? look.accents[0] : look.accents[1]
            return <circle key={k} cx={x} cy={y} r={Math.min(cw, ch) * (0.22 + cell.level * 0.22)} fill={color} opacity={opacity} />
          }
          if (look.id === 'B') {
            const tone = cell.eye ? '#2b1d16' : skin[Math.min(4, Math.floor((1 - cell.level) * 5))]
            const rot = (hash(k, 23) - 0.5) * 30
            const s = Math.min(cw, ch) * 0.95
            return (
              <rect key={k} x={x - s / 2} y={y - s / 2} width={s} height={s} rx={1.5} fill={tone} opacity={shown(cell, k) < 1 ? 0.18 : 1} transform={`rotate(${rot} ${x} ${y})`} />
            )
          }
          const s = Math.min(cw, ch) * (0.3 + cell.level * 0.5)
          return <rect key={k} x={x - s / 2} y={y - s / 2} width={s} height={s} fill={cell.eye ? '#ffffff' : look.highlight} opacity={opacity} />
        })}
      </g>
    </svg>
  )
}
