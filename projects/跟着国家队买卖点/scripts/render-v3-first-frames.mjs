// V3 visual-direction first frames: A water-line, AB long-scroll water-line, C phone holdings.
// Each scheme renders a hero frame (11-27 breakout) and a data frame (your 100k, scene 3).
// Run: node scripts/render-v3-first-frames.mjs
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT_DIR = path.join(ROOT, 'out', 'first-frames', 'v3')
const W = 1920
const H = 1080

// ---------- data ----------
const market = JSON.parse(await fs.readFile(path.resolve(ROOT, '../国家队操作复盘/research/market-data.json'), 'utf8')).daily
const flows = JSON.parse(await fs.readFile(path.join(ROOT, 'research/sse-core-etf-flows.json'), 'utf8'))
const flowBy = new Map(flows.daily.map(r => [r.date, r]))

// Round-4 weighted cost replay (same logic as video/src/data/marketData.ts round4States)
const round4 = (() => {
  let units = 0
  let cost = 0
  const peak = flowBy.get('2026-11-27').cumFlowYi
  return market
    .filter(d => d.date >= '2026-09-01' && d.date <= '2026-12-01')
    .map(bar => {
      const f = flowBy.get(bar.date)
      if (f.netFlowYi > 0) {
        units += f.netFlowYi / bar.close
        cost += f.netFlowYi
      } else if (f.netFlowYi < 0 && units > 0) {
        const avg = cost / units
        const red = Math.min(units, -f.netFlowYi / bar.close)
        units -= red
        cost -= red * avg
      }
      const avgCost = units > 0 ? cost / units : bar.close
      const pnlPct = ((bar.close - avgCost) / avgCost) * 100
      return { ...bar, flow: f.netFlowYi, avgCost, pnlPct, pnlYi: cost * (pnlPct / 100), scaleT: Math.max(0.28, 0.3 + (f.cumFlowYi / peak) * 0.75) }
    })
})()
const hero = round4.filter(d => d.date >= '2026-10-13' && d.date <= '2026-11-27')
const brk = hero.at(-1)
const prev = hero.at(-2)
assert.equal(brk.date, '2026-11-27')
assert.ok(brk.open < brk.avgCost && brk.close > brk.avgCost, '11-27 must cross the cost line')
// Underwater trading days of the round-4 book before the breakout (after initial build-up noise)
const underwaterDays = round4.filter(d => d.date >= '2026-09-15' && d.date <= '2026-11-26' && d.pnlPct < 0).length
const deepest = round4.filter(d => d.date <= '2026-11-26').reduce((m, d) => (d.pnlPct < m.pnlPct ? d : m))

// Your 100k — CSI300 price-index proxy (placeholder until 510300 qfq data is fetched)
const csi = market.filter(d => d.date >= '2023-10-24' && d.date <= '2026-06-30')
const px = date => csi.find(d => d.date === date)
const plans = (() => {
  const buys = { a: [['2023-10-24', 100000, 'open']], b: [['2023-10-24', 30000, 'open'], ['2024-02-06', 30000, 'close'], ['2025-04-08', 40000, 'open']] }
  const out = {}
  for (const k of ['a', 'b']) {
    let units = 0
    let cash = 100000
    const series = csi.map(d => {
      for (const [dt, amt, t] of buys[k]) if (d.date === dt) { units += amt / px(dt)[t]; cash -= amt }
      if (d.date === '2026-01-26') { const half = units / 2; cash += half * d.close; units -= half }
      if (d.date === '2026-06-30') { cash += units * d.close; units = 0 }
      return { date: d.date, pnl: cash + units * d.close - 100000 }
    })
    const under = series.filter(s => s.pnl < 0)
    const worst = series.reduce((m, s) => (s.pnl < m.pnl ? s : m))
    out[k] = { series, underDays: under.length, worst, end: 100000 + series.at(-1).pnl }
  }
  return out
})()
assert.ok(plans.a.underDays > plans.b.underDays && plans.a.worst.pnl < plans.b.worst.pnl, 'all-in must be deeper underwater than tranches')
console.log({ underwaterDays, deepest: [deepest.date, deepest.pnlPct.toFixed(2)], brk: [brk.avgCost.toFixed(1), brk.pnlPct.toFixed(2), brk.pnlYi.toFixed(1), brk.scaleT.toFixed(2)],
  planA: [plans.a.underDays, Math.round(plans.a.worst.pnl), plans.a.worst.date, Math.round(plans.a.end)], planB: [plans.b.underDays, Math.round(plans.b.worst.pnl), plans.b.worst.date, Math.round(plans.b.end)] })

// ---------- helpers ----------
const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const sign = n => (n >= 0 ? '+' : '−')
const FONT = `"Noto Sans SC", "Microsoft YaHei", sans-serif`
const MONO = `"JetBrainsMono NF", "JetBrains Mono", Consolas, monospace`
const KAI = `"KaiTi", "STKaiti", "Noto Serif SC", serif`
const page = (body, bg, extraCss = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${bg};font-family:${FONT};font-variant-numeric:tabular-nums}
.abs{position:absolute}
${extraCss}</style></head><body>${body}</body></html>`

function scale(bars, top, bottom, left, right, extraVals = []) {
  const vals = bars.flatMap(b => [b.high, b.low]).concat(extraVals)
  const lo = Math.min(...vals) - 18
  const hi = Math.max(...vals) + 18
  const step = (right - left) / bars.length
  return {
    x: i => left + step * (i + 0.5),
    y: v => top + ((hi - v) / (hi - lo)) * (bottom - top),
    cw: step * 0.56,
  }
}
const candle = (s, b, i, fill, stroke, hollow = false, sw = 3) => {
  const x = s.x(i)
  const yo = s.y(b.open)
  const yc = s.y(b.close)
  const top = Math.min(yo, yc)
  const h = Math.max(3, Math.abs(yc - yo))
  return `<line x1="${x}" x2="${x}" y1="${s.y(b.high)}" y2="${s.y(b.low)}" stroke="${stroke}" stroke-width="${sw}"/>
<rect x="${x - s.cw / 2}" y="${top}" width="${s.cw}" height="${h}" fill="${hollow ? 'none' : fill}" stroke="${stroke}" stroke-width="${hollow ? sw : 0}"/>`
}
const costPath = (s, bars) => bars.map((b, i) => `${i ? 'L' : 'M'}${(s.x(i) - s.cw).toFixed(1)},${s.y(b.avgCost).toFixed(1)} L${(s.x(i) + s.cw).toFixed(1)},${s.y(b.avgCost).toFixed(1)}`).join(' ')
const waterPoly = (s, bars, bottom) => {
  const top = bars.map((b, i) => `${(i === 0 ? 0 : s.x(i) - s.cw).toFixed(1)},${s.y(b.avgCost).toFixed(1)} ${(i === bars.length - 1 ? W : s.x(i) + s.cw).toFixed(1)},${s.y(b.avgCost).toFixed(1)}`).join(' ')
  return `${top} ${W},${bottom} 0,${bottom}`
}
const lastBrkIdx = hero.length - 1

// ---------- A · water line ----------
function heroA() {
  const s = scale(hero, 330, 860, 120, 1560, hero.map(b => b.avgCost))
  const poly = waterPoly(s, hero, H)
  const xb = s.x(lastBrkIdx)
  const yw = s.y(brk.avgCost)
  const bubbles = hero.map((b, i) => (b.flow > 0 && i < lastBrkIdx ? (() => {
    const r = 4 + Math.sqrt(b.flow) * 0.9
    const cy = s.y(b.low) + 26 + r
    return `<circle cx="${s.x(i)}" cy="${cy}" r="${r}" fill="rgba(180,235,255,0.10)" stroke="rgba(200,240,255,0.75)" stroke-width="2"/><circle cx="${s.x(i) - r * 0.35}" cy="${cy - r * 0.35}" r="${Math.max(1.5, r * 0.22)}" fill="rgba(255,255,255,0.8)"/>`
  })() : '')).join('')
  const drops = [[-46, -70, 7], [-22, -104, 5], [8, -122, 6], [34, -96, 5], [58, -64, 7], [-70, -38, 4], [80, -34, 4], [0, -150, 3.5]]
    .map(([dx, dy, r]) => `<circle cx="${xb + dx}" cy="${yw + dy}" r="${r}" fill="#FFD9C9"/>`).join('')
  // depth gauge: +1% .. -4.5%
  const gTop = 330
  const gBot = 860
  const gy = p => gTop + ((1 - p) / 5.5) * (gBot - gTop)
  const ticks = [1, 0, -1, -2, -3, -4].map(p => `<line x1="1700" x2="${p === 0 ? 1760 : 1730}" y1="${gy(p)}" y2="${gy(p)}" stroke="${p === 0 ? '#F2C66D' : 'rgba(200,230,255,0.45)'}" stroke-width="${p === 0 ? 3 : 2}"/><text x="1690" y="${gy(p) + 10}" text-anchor="end" font-size="28" fill="${p === 0 ? '#F2C66D' : 'rgba(200,230,255,0.7)'}" font-family='${MONO}'>${p > 0 ? '+' : ''}${p}%</text>`).join('')
  const svg = `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}">
<defs>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A7FA8" stop-opacity="0.78"/><stop offset="0.35" stop-color="#0C4A6B" stop-opacity="0.92"/><stop offset="1" stop-color="#031522"/></linearGradient>
  <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FE3FF" stop-opacity="0.16"/><stop offset="1" stop-color="#9FE3FF" stop-opacity="0"/></linearGradient>
  <clipPath id="under"><polygon points="${poly}"/></clipPath>
  <clipPath id="above"><polygon points="0,0 ${W},0 ${poly.split(' ').slice(0, hero.length * 2).reverse().join(' ')}"/></clipPath>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="soft"><feGaussianBlur stdDeviation="22"/></filter>
</defs>
<g clip-path="url(#above)">${hero.map((b, i) => (i === lastBrkIdx ? '' : candle(s, b, i, b.close >= b.open ? '#FF5A4E' : '#3FD08A', b.close >= b.open ? '#FF5A4E' : '#3FD08A'))).join('')}</g>
<polygon points="${poly}" fill="url(#water)"/>
${[260, 640, 1010, 1380].map((x, k) => `<polygon points="${x},${yw + 10} ${x + 120},${yw + 10} ${x + 300 + k * 30},${H} ${x + 40 + k * 30},${H}" fill="url(#ray)"/>`).join('')}
<g clip-path="url(#under)" opacity="0.55">${hero.map((b, i) => (i === lastBrkIdx ? '' : candle(s, b, i, '#7FD3E6', '#7FD3E6'))).join('')}</g>
<g clip-path="url(#under)">${[0, 1, 2, 3, 4, 5].map(k => `<path d="M0 ${yw + 90 + k * 46} ${Array.from({ length: 21 }, (_, j) => `Q ${j * 96 + 48} ${yw + 90 + k * 46 + (j % 2 ? 7 : -7)} ${(j + 1) * 96} ${yw + 90 + k * 46}`).join(' ')}" fill="none" stroke="rgba(170,230,255,${0.10 - k * 0.012})" stroke-width="2"/>`).join('')}</g>
${bubbles}
<path d="${costPath(s, hero)}" fill="none" stroke="#F2C66D" stroke-width="4" filter="url(#glow)"/>
<circle cx="${xb}" cy="${yw}" r="60" fill="#FF6B4A" opacity="0.35" filter="url(#soft)"/>
${candle(s, brk, lastBrkIdx, '#FF4D3D', '#FF4D3D', false, 4)}
<ellipse cx="${xb}" cy="${yw}" rx="40" ry="9" fill="none" stroke="#FFE3B0" stroke-width="3"/>
<ellipse cx="${xb}" cy="${yw}" rx="78" ry="16" fill="none" stroke="#FFE3B0" stroke-width="2.2" opacity="0.6"/>
<ellipse cx="${xb}" cy="${yw}" rx="122" ry="24" fill="none" stroke="#FFE3B0" stroke-width="1.6" opacity="0.3"/>
${drops}
<text x="${s.x(lastBrkIdx) - s.cw - 18}" y="${yw - 16}" text-anchor="end" font-size="30" font-weight="800" fill="#F2C66D">估算成本 ${brk.avgCost.toFixed(0)}</text>
<rect x="1702" y="${gy(0)}" width="46" height="${gBot - gy(0)}" fill="rgba(26,127,168,0.35)"/>
${ticks}
<line x1="1725" x2="1725" y1="${gTop}" y2="${gBot}" stroke="rgba(200,230,255,0.3)" stroke-width="2"/>
<polygon points="1772,${gy(deepest.pnlPct)} 1796,${gy(deepest.pnlPct) - 12} 1796,${gy(deepest.pnlPct) + 12}" fill="#7FD3E6"/>
<polygon points="1772,${gy(brk.pnlPct)} 1796,${gy(brk.pnlPct) - 14} 1796,${gy(brk.pnlPct) + 14}" fill="#FF5A4E"/>
</svg>`
  const body = `${svg}
<div class="abs" style="left:120px;top:70px">
  <div style="font-family:${MONO};font-size:30px;color:#7FA6BC;letter-spacing:2px">沪深300 · 2026.11.27 · 国家队本轮估算持仓</div>
  <div style="margin-top:14px;font-size:104px;font-weight:900;color:#F4F7FA;line-height:1.05;letter-spacing:-2px">在水下泡了 <span style="color:#7FD3E6">${underwaterDays}</span> 天，</div>
  <div style="font-size:104px;font-weight:900;color:#F4F7FA;line-height:1.1;letter-spacing:-2px">今天才<span style="color:#FF5A4E">浮出水面</span></div>
</div>
<div class="abs" style="left:1600px;top:200px;width:240px;text-align:center">
  <div style="font-size:28px;color:#7FA6BC">浮盈亏 · 水深</div>
  <div style="font-size:52px;font-weight:900;color:#FF5A4E;line-height:1.2">${sign(brk.pnlPct)}${Math.abs(brk.pnlPct).toFixed(2)}%</div>
</div>
<div class="abs" style="left:1808px;top:${330 + ((1 - deepest.pnlPct) / 5.5) * 530 - 22}px;font-size:28px;color:#7FD3E6;font-weight:700;line-height:1.1">最深<br/>${deepest.pnlPct.toFixed(1)}%</div>
<div class="abs" style="left:1600px;top:880px;width:260px;text-align:center;font-size:28px;color:#9CC3D6;line-height:1.35">持仓 ~${brk.scaleT.toFixed(2)} 万亿<br/>气泡 = 当日净买入</div>
<div class="abs" style="left:0;right:0;bottom:44px;text-align:center">
  <span style="display:inline-block;padding:14px 40px;background:rgba(2,12,20,0.72);border-radius:10px;font-size:46px;font-weight:800;color:#fff">一根大阳线，收盘<span style="color:#F2C66D">站上了成本线</span>。</span>
</div>`
  return page(body, 'radial-gradient(ellipse at 70% 0%, #12293A 0%, #07121B 55%, #050A10 100%)')
}

function lanePath(series, x0, x1, yOf) {
  return series.map((p, i) => `${i ? 'L' : 'M'}${(x0 + (i / (series.length - 1)) * (x1 - x0)).toFixed(1)},${yOf(p.pnl).toFixed(1)}`).join(' ')
}
const laneWindow = k => plans[k].series.filter(p => p.date <= '2025-06-30')

function dataA() {
  const x0 = 120
  const x1 = 1300
  const lane = (k, top, title, sub) => {
    const ser = laneWindow(k)
    const hgt = 300
    const lo = -11000
    const hi = 13000
    const yOf = v => top + ((hi - v) / (hi - lo)) * hgt
    const y0 = yOf(0)
    const d = lanePath(ser, x0, x1, yOf)
    const area = `${d} L${x1},${y0} L${x0},${y0} Z`
    const worstI = ser.findIndex(p => p.date === plans[k].worst.date)
    const wx = x0 + (worstI / (ser.length - 1)) * (x1 - x0)
    return `<defs><clipPath id="u${k}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${hgt}"/></clipPath><clipPath id="o${k}"><rect x="${x0}" y="${top - 20}" width="${x1 - x0}" height="${y0 - top + 20}"/></clipPath></defs>
<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${top + hgt - y0}" fill="url(#lw)"/>
<path d="${area}" clip-path="url(#u${k})" fill="#031522" opacity="0.65"/>
<path d="${d}" fill="none" stroke="#7FD3E6" stroke-width="4" clip-path="url(#u${k})"/>
<path d="${d}" fill="none" stroke="#FF5A4E" stroke-width="4" clip-path="url(#o${k})"/>
<line x1="${x0}" x2="${x1}" y1="${y0}" y2="${y0}" stroke="#F2C66D" stroke-width="3"/>
<circle cx="${wx}" cy="${yOf(plans[k].worst.pnl)}" r="9" fill="#7FD3E6"/>
<text x="${wx + 18}" y="${yOf(plans[k].worst.pnl) + 10}" font-size="30" font-weight="800" fill="#BFEAF5">最深 ${fmt(Math.round(plans[k].worst.pnl))} 元</text>
<text x="${x0}" y="${top - 26}" font-size="40" font-weight="900" fill="#F4F7FA">${title}</text>
<text x="${x0 + 30 + title.length * 40}" y="${top - 26}" font-size="30" fill="#7FA6BC">${sub}</text>
<text x="1420" y="${top + 120}" font-size="34" fill="#7FA6BC">泡在水下</text>
<text x="1420" y="${top + 230}" font-size="120" font-weight="900" fill="#7FD3E6">${plans[k].underDays}<tspan font-size="44" fill="#BFEAF5"> 个交易日</tspan></text>`
  }
  const svg = `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}"><defs><linearGradient id="lw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A7FA8" stop-opacity="0.55"/><stop offset="1" stop-color="#062638"/></linearGradient></defs>
${lane('a', 230, '一把打满', '23.10.24 一次买 10 万')}
${lane('b', 640, '分三笔买', '3 万 + 3 万 + 4 万，跟着三次公告')}
${['2023-11', '2024-06', '2025-01', '2025-06'].map(m => { const ser = laneWindow('a'); const i = ser.findIndex(p => p.date.startsWith(m)); const x = x0 + (i / (ser.length - 1)) * (x1 - x0); return `<text x="${x}" y="985" text-anchor="middle" font-size="28" fill="#7FA6BC" font-family='${MONO}'>${m.replace('-', '.')}</text>` }).join('')}
</svg>`
  const body = `${svg}
<div class="abs" style="left:120px;top:56px;font-size:58px;font-weight:900;color:#F4F7FA">同样 10 万跟着买，差的是<span style="color:#7FD3E6">泡多久</span></div>
<div class="abs" style="left:1420px;top:900px;width:440px;font-size:28px;color:#9CC3D6;line-height:1.4">都在 26.01 / 26.06 跟着卖<br/>最后 ${fmt(Math.round(plans.a.end))} vs ${fmt(Math.round(plans.b.end))} 元</div>
<div class="abs" style="left:120px;bottom:28px;font-size:28px;color:#58798C">示意：沪深300价格指数代理，正式版改用 510300 前复权实算</div>`
  return page(body, 'radial-gradient(ellipse at 70% 0%, #12293A 0%, #07121B 55%, #050A10 100%)')
}

// ---------- AB · long scroll + ink water ----------
const PAPER_CSS = `.paper{position:absolute;inset:0;background:#EEE5D0}
.grain{position:absolute;inset:0;opacity:.55;mix-blend-mode:multiply}`
const grainSvg = `<svg class="grain" width="${W}" height="${H}"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.22 0"/></filter><rect width="100%" height="100%" filter="url(#g)"/><filter id="g2"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.08" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0.10 0"/></filter><rect width="100%" height="100%" filter="url(#g2)"/></svg>`
const seal = (x, y, text, size = 120, rot = -6, color = '#C8352B') => `<div class="abs" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color};transform:rotate(${rot}deg);border-radius:8px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 5px rgba(238,229,208,.9), inset 0 0 0 8px ${color};opacity:.94">
<span style="font-family:${KAI};font-size:${size * 0.4}px;color:#F6EEDC;line-height:1;writing-mode:vertical-rl;letter-spacing:4px;font-weight:700">${text}</span></div>`
const full3y = market.filter(d => d.date >= '2023-10-09' && d.date <= '2026-12-01')
const POINTS = [['2023-10-24', '买一', 'buy'], ['2024-02-06', '买二', 'buy'], ['2025-04-08', '买三', 'buy'], ['2026-01-26', '卖一', 'sell'], ['2026-06-30', '卖二', 'sell']]

function miniScroll(x0, x1, y0, y1, viewFrom) {
  const lo = Math.min(...full3y.map(d => d.close))
  const hi = Math.max(...full3y.map(d => d.close))
  const xa = i => x0 + (i / (full3y.length - 1)) * (x1 - x0)
  const ya = v => y0 + ((hi - v) / (hi - lo)) * (y1 - y0)
  const d = full3y.map((p, i) => `${i ? 'L' : 'M'}${xa(i).toFixed(1)},${ya(p.close).toFixed(1)}`).join(' ')
  const vi = full3y.findIndex(p => p.date >= viewFrom)
  const dots = POINTS.map(([dt, , k]) => { const i = full3y.findIndex(p => p.date === dt); return `<circle cx="${xa(i)}" cy="${ya(full3y[i].close)}" r="7" fill="${k === 'buy' ? '#C8352B' : '#2E4A6B'}"/>` }).join('')
  return `<path d="${d}" fill="none" stroke="#3B332B" stroke-width="2.4" opacity="0.75"/>${dots}
<rect x="${xa(vi) - 6}" y="${y0 - 16}" width="${x1 - xa(vi) + 12}" height="${y1 - y0 + 32}" fill="rgba(200,53,43,0.08)" stroke="#C8352B" stroke-width="3"/>`
}

function heroAB() {
  const s = scale(hero, 300, 860, 330, 1700, hero.map(b => b.avgCost))
  const poly = waterPoly(s, hero, 960)
  const xb = s.x(lastBrkIdx)
  const yw = s.y(brk.avgCost)
  const svg = `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}">
<defs>
  <linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E4A6B" stop-opacity="0.62"/><stop offset="0.5" stop-color="#2E4A6B" stop-opacity="0.32"/><stop offset="1" stop-color="#2E4A6B" stop-opacity="0.04"/></linearGradient>
  <filter id="brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.12" numOctaves="3" seed="11"/><feDisplacementMap in="SourceGraphic" scale="18"/></filter>
  <filter id="bleed"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
</defs>
<polygon points="${poly}" fill="url(#ink)" filter="url(#brush)" style="clip-path:inset(0 0 0 300px)"/>
<g filter="url(#bleed)">${hero.map((b, i) => (i === lastBrkIdx ? '' : candle(s, b, i, '#2B2622', '#2B2622', b.close < b.open, 3))).join('')}</g>
<path d="${costPath(s, hero)}" fill="none" stroke="#2B2622" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round" filter="url(#bleed)"/>
<g filter="url(#bleed)">${candle(s, brk, lastBrkIdx, '#C8352B', '#C8352B', false, 5)}</g>
<path d="M${xb - 90} ${yw} q 45 -10 90 0 t 90 0" fill="none" stroke="#C8352B" stroke-width="3" opacity="0.7"/>
<text x="${xb - s.cw - 22}" y="${yw + 46}" text-anchor="end" font-family='${KAI}' font-size="36" fill="#2B2622">估算成本 ${brk.avgCost.toFixed(0)}</text>
${miniScroll(600, 1700, 96, 176, hero[0].date)}
<text x="600" y="70" font-family='${KAI}' font-size="32" fill="#5B4F43">三年长卷 · 2023.10 — 2026.12</text>
<text x="1700" y="70" text-anchor="end" font-family='${KAI}' font-size="32" fill="#C8352B">镜头在这里</text>
${POINTS.map(([dt, label, k]) => { const i = full3y.findIndex(p => p.date === dt); const x = 600 + (i / (full3y.length - 1)) * 1100; return `<text x="${x}" y="212" text-anchor="middle" font-family='${KAI}' font-size="28" fill="${k === 'buy' ? '#C8352B' : '#2E4A6B'}">${label}</text>` }).join('')}
</svg>`
  const rod = `<div class="abs" style="right:0;top:0;width:58px;height:${H}px;background:linear-gradient(90deg,#3A2416,#6E4528 40%,#2A190F);box-shadow:-10px 0 24px rgba(40,25,10,.35)"></div>
<div class="abs" style="right:58px;top:0;width:10px;height:${H}px;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(60,40,20,.25))"></div>`
  const body = `<div class="paper"></div>${grainSvg}${svg}${rod}
<div class="abs" style="left:110px;top:90px;height:820px;writing-mode:vertical-rl;font-family:${KAI};font-size:44px;color:#5B4F43;letter-spacing:6px">国家队在水下泡了${underwaterDays}天</div>
<div class="abs" style="left:170px;top:120px;writing-mode:vertical-rl;font-family:${KAI};font-size:150px;line-height:1.0;color:#1E1A16;letter-spacing:10px;-webkit-text-stroke:3px #1E1A16">才刚翻红</div>
${seal(1530, 300, '翻红', 116, -8)}
<div class="abs" style="left:0;right:0;bottom:40px;text-align:center"><span style="display:inline-block;padding:10px 36px;border-top:3px solid #C8352B;border-bottom:3px solid #C8352B;font-size:46px;font-weight:800;color:#1E1A16;background:rgba(238,229,208,.86)">一根大阳线，收盘<span style="color:#C8352B">站上了成本线</span>。</span></div>`
  return page(body, '#EEE5D0', PAPER_CSS)
}

function dataAB() {
  const x0 = 140
  const x1 = 1700
  const lo = Math.min(...full3y.map(d => d.close)) - 80
  const hi = Math.max(...full3y.map(d => d.close)) + 80
  const xa = i => x0 + (i / (full3y.length - 1)) * (x1 - x0)
  const ya = v => 200 + ((hi - v) / (hi - lo)) * 480
  const d = full3y.map((p, i) => `${i ? 'L' : 'M'}${xa(i).toFixed(1)},${ya(p.close).toFixed(1)}`).join(' ')
  const seals = POINTS.map(([dt, label, k]) => {
    const i = full3y.findIndex(p => p.date === dt)
    const up = k === 'sell'
    return seal(xa(i) - 38, ya(full3y[i].close) + (up ? -122 : 40), label, 76, up ? 5 : -6, k === 'buy' ? '#C8352B' : '#2E4A6B')
  }).join('')
  const ribbon = (k, y, label) => {
    const ser = plans[k].series
    const segs = []
    let start = 0
    for (let i = 1; i <= ser.length; i++) {
      if (i === ser.length || (ser[i].pnl < 0) !== (ser[start].pnl < 0)) { segs.push([start, i - 1, ser[start].pnl < 0]); start = i }
    }
    const xi = date => xa(full3y.findIndex(p => p.date >= date))
    return `<text x="${x0}" y="${y - 14}" font-family='${KAI}' font-size="34" fill="#1E1A16">${label}</text>
${segs.map(([a, b, under]) => `<rect x="${xi(ser[a].date)}" y="${y}" width="${Math.max(2, xi(ser[b].date) - xi(ser[a].date))}" height="34" fill="${under ? '#2E4A6B' : 'rgba(200,53,43,0.55)'}" filter="url(#brush)"/>`).join('')}
<text x="${x1 + 14}" y="${y + 30}" font-size="30" font-weight="900" fill="#2E4A6B">${plans[k].underDays} 天</text>`
  }
  const svg = `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}"><defs><filter id="brush"><feTurbulence type="fractalNoise" baseFrequency="0.05 0.3" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter><filter id="bleed"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs>
<path d="${d}" fill="none" stroke="#2B2622" stroke-width="4" filter="url(#bleed)"/>
${['2023-10-24', '2024-10-08', '2025-10-09', '2026-11-27'].map(dt => { const i = full3y.findIndex(p => p.date >= dt); return `<text x="${xa(i)}" y="730" text-anchor="middle" font-family='${MONO}' font-size="28" fill="#6B5E50">${dt.slice(0, 7).replace('-', '.')}</text>` }).join('')}
${ribbon('a', 820, '你的 10 万 · 一把打满')}
${ribbon('b', 930, '你的 10 万 · 分三笔买')}
</svg>`
  const body = `<div class="paper"></div>${grainSvg}${svg}${seals}
<div class="abs" style="left:140px;top:60px;font-family:${KAI};font-size:72px;color:#1E1A16;-webkit-text-stroke:1.5px #1E1A16">拉开长卷：三年里，它只在<span style="color:#C8352B;-webkit-text-stroke-color:#C8352B">慌的时候</span>盖章</div>
<div class="abs" style="right:80px;top:770px;font-size:28px;color:#2E4A6B">靛蓝 = 账户在亏</div>
<div class="abs" style="left:140px;bottom:24px;font-size:28px;color:#8A7B6A">示意：沪深300价格指数代理，正式版改用 510300 前复权实算</div>`
  return page(body, '#EEE5D0', PAPER_CSS)
}

// ---------- C · phone holdings ----------
const PHONE_CSS = `.phone{position:absolute;border-radius:70px;background:#0A0A0C;box-shadow:0 40px 90px rgba(0,0,0,.6), inset 0 0 0 3px #2A2B30, inset 0 0 0 10px #0A0A0C}
.screen{position:absolute;inset:16px;border-radius:56px;overflow:hidden;background:#F5F6F8}
.island{position:absolute;top:22px;left:50%;transform:translateX(-50%);width:150px;height:40px;border-radius:20px;background:#000;z-index:5}
.status{height:78px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 44px 6px;font-size:26px;font-weight:700;color:#111}
.up{color:#E5383B}.dn{color:#1E9E5A}`
const phone = (x, y, w, h, inner) => `<div class="phone" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="screen"><div class="island"></div>${inner}</div></div>`

function heroC() {
  const s = scale(hero, 0, 210, 0, 460, hero.map(b => b.avgCost))
  const mini = `<svg width="460" height="220">${hero.map((b, i) => candle(s, b, i, b.close >= b.open ? '#E5383B' : '#1E9E5A', b.close >= b.open ? '#E5383B' : '#1E9E5A', false, 2)).join('')}<path d="${costPath(s, hero)}" fill="none" stroke="#B08A2E" stroke-width="2.5" stroke-dasharray="6 5"/></svg>`
  const per = Object.entries(flows.summary57d.perEtfYi).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const inner = `<div class="status"><span>15:00</span><span>5G ▮▮▮</span></div>
<div style="padding:10px 34px 0;display:flex;gap:30px;font-size:30px;font-weight:800;color:#999"><span style="color:#111;border-bottom:4px solid #E5383B;padding-bottom:6px">持仓</span><span>自选</span><span>行情</span></div>
<div style="margin:18px 22px 0;padding:22px 26px;border-radius:24px;background:#fff;box-shadow:0 4px 16px rgba(0,0,0,.06)">
  <div style="display:flex;justify-content:space-between;align-items:center;font-size:26px;color:#666"><span>国家队 · 本轮账户</span><span style="background:#FFF1D6;color:#A3741B;padding:2px 12px;border-radius:8px;font-weight:700">估算</span></div>
  <div style="margin-top:12px;font-size:26px;color:#888">本轮浮动盈亏</div>
  <div class="up" style="font-size:76px;font-weight:900;line-height:1.05">+${brk.pnlYi.toFixed(1)}<span style="font-size:36px">亿</span></div>
  <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:28px"><span class="up" style="font-weight:800">+${brk.pnlPct.toFixed(2)}%</span><span style="color:#888">昨日 <span class="dn" style="font-weight:800">${prev.pnlYi.toFixed(1)}亿</span></span></div>
</div>
<div style="margin:16px 22px 0;padding:16px 10px 6px;border-radius:24px;background:#fff">${mini}<div style="padding:0 16px 8px;font-size:24px;color:#A3741B">--- 估算成本 ${brk.avgCost.toFixed(0)}</div></div>
<div style="margin:16px 22px 0;border-radius:24px;background:#fff;padding:8px 26px">
${per.map(([code, yi]) => `<div style="display:flex;justify-content:space-between;padding:14px 0;border-bottom:1px solid #F0F0F0;font-size:26px"><span style="color:#111;font-weight:700">${flows.etfs[code].replace('ETF', '')}<span style="color:#999;font-weight:400;font-size:22px"> ${code}</span></span><span style="color:#111;font-family:${MONO}">${fmt(yi)}亿</span></div>`).join('')}
</div>`
  const notif = (y, title, text, op = 1, scale = 1) => `<div class="abs" style="left:1090px;top:${y}px;width:700px;padding:20px 26px;border-radius:26px;background:rgba(245,246,248,${0.92 * op});opacity:${op};transform:scale(${scale});transform-origin:left top;box-shadow:0 12px 30px rgba(0,0,0,.35)">
<div style="display:flex;justify-content:space-between;font-size:24px;color:#777"><span><b style="color:#C8352B">●</b> 公告推送</span><span>${title}</span></div><div style="margin-top:6px;font-size:30px;font-weight:800;color:#111">${text}</div></div>`
  const body = `<div class="abs" style="left:-200px;top:-300px;width:1400px;height:1400px;background:radial-gradient(circle,rgba(229,56,59,0.28),rgba(229,56,59,0) 60%)"></div>
${phone(170, 30, 560, 1020, inner)}
<div class="abs" style="left:250px;top:120px;width:400px;padding:16px 20px;border-radius:24px;background:rgba(30,30,34,.92);color:#fff;box-shadow:0 14px 34px rgba(0,0,0,.45);z-index:9">
  <div style="font-size:22px;color:#BBB">国常会 · 12:24</div><div style="font-size:28px;font-weight:800;line-height:1.3">加力发挥国家队稳市作用</div></div>
<div class="abs" style="left:820px;top:100px">
  <div style="font-size:40px;color:#9AA0A8;font-weight:700">泡了 ${underwaterDays} 天绿</div>
  <div style="font-size:200px;font-weight:900;color:#FF4D4F;line-height:1.05;letter-spacing:-6px">才刚翻红</div>
</div>
<div class="abs" style="left:820px;top:420px;font-size:34px;color:#C9CDD3;font-weight:800">它买的时候，都有推送：</div>
${notif(480, '2023.10.23', '中央汇金：买入 ETF，将继续增持', 0.55, 0.92)}
${notif(600, '2024.02.06', '中央汇金：扩大 ETF 增持范围', 0.72, 0.96)}
${notif(722, '2025.04.07', '中央汇金：发挥类平准基金作用', 0.9, 1)}
<div class="abs" style="left:1090px;top:860px;width:700px;height:96px;border:3px dashed rgba(200,205,212,.45);border-radius:26px;display:flex;align-items:center;justify-content:center;font-size:32px;color:#9AA0A8;font-weight:800">卖的时候：0 条推送</div>
<div class="abs" style="left:0;right:0;bottom:30px;text-align:center"><span style="display:inline-block;padding:12px 38px;background:rgba(0,0,0,.72);border-radius:12px;font-size:44px;font-weight:800;color:#fff">一根大阳线，收盘<span style="color:#FFD166">站上了成本线</span>。</span></div>`
  return page(body, 'radial-gradient(ellipse at 30% 40%, #2A2C33 0%, #15171C 60%, #0D0E12 100%)', PHONE_CSS)
}

function calendar(k) {
  const byDate = new Map(plans[k].series.map(p => [p.date, p.pnl]))
  const months = ['2023-11', '2023-12', '2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', '2024-07', '2024-08', '2024-09', '2024-10']
  return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px 14px;padding:0 24px">${months.map(m => {
    const [yy, mm] = m.split('-').map(Number)
    const first = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay()
    const days = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
    const cells = []
    for (let i = 0; i < (first + 6) % 7; i++) cells.push('<i></i>')
    for (let dd = 1; dd <= days; dd++) {
      const v = byDate.get(`${m}-${String(dd).padStart(2, '0')}`)
      cells.push(`<i style="background:${v === undefined ? '#EEF0F3' : v < 0 ? '#1E9E5A' : '#E5383B'}"></i>`)
    }
    return `<div><div style="font-size:22px;color:#666;font-weight:700;margin-bottom:4px">${yy % 100}.${mm}</div><div style="display:grid;grid-template-columns:repeat(7,15px);gap:3px">${cells.join('').replaceAll('<i', '<i style="display:block;width:15px;height:15px;border-radius:3px"').replaceAll('" style="', ';')}</div></div>`
  }).join('')}</div>`
}

function dataC() {
  const ph = (k, title) => `<div class="status"><span>9:30</span><span>5G ▮▮▮</span></div>
<div style="padding:8px 30px 0;font-size:30px;font-weight:900;color:#111">收益日历</div>
<div style="margin:14px 22px;padding:18px 24px;border-radius:22px;background:#fff">
  <div style="font-size:24px;color:#666">${title}</div>
  <div style="font-size:24px;color:#888;margin-top:8px">最深浮亏 · ${plans[k].worst.date.replaceAll('-', '.')}</div>
  <div class="dn" style="font-size:60px;font-weight:900;line-height:1.1">${fmt(Math.round(plans[k].worst.pnl))}<span style="font-size:28px"> 元</span></div>
</div>
<div style="margin:0 22px;padding:18px 0;border-radius:22px;background:#fff">${calendar(k)}
<div style="padding:12px 24px 0;font-size:22px;color:#888"><b class="dn">■</b> 账户在亏　<b class="up">■</b> 账户在赚</div></div>`
  const body = `${phone(110, 40, 500, 1000, ph('a', '一把打满 · 23.10.24 买 10 万'))}
${phone(660, 40, 500, 1000, ph('b', '分三笔 · 3 万 + 3 万 + 4 万'))}
<div class="abs" style="left:1240px;top:110px;width:620px">
  <div style="font-size:54px;font-weight:900;color:#F4F5F7;line-height:1.2">同样 10 万，<br/>绿的日子差多少？</div>
  <div style="margin-top:60px;font-size:32px;color:#9AA0A8">一把打满</div>
  <div style="font-size:128px;font-weight:900;color:#2BC275;line-height:1">${plans.a.underDays}<span style="font-size:44px"> 天</span></div>
  <div style="margin-top:36px;font-size:32px;color:#9AA0A8">分三笔买</div>
  <div style="font-size:128px;font-weight:900;color:#2BC275;line-height:1">${plans.b.underDays}<span style="font-size:44px"> 天</span></div>
  <div style="margin-top:44px;font-size:28px;color:#9AA0A8;line-height:1.45">都在 26.01 / 26.06 跟着卖：<br/>${fmt(Math.round(plans.a.end))} vs ${fmt(Math.round(plans.b.end))} 元</div>
</div>
<div class="abs" style="left:1240px;bottom:26px;font-size:28px;color:#6D727A">示意：沪深300指数代理，正式版改用 510300 前复权</div>`
  return page(body, 'radial-gradient(ellipse at 30% 40%, #2A2C33 0%, #15171C 60%, #0D0E12 100%)', PHONE_CSS)
}

// ---------- render ----------
async function renderOne(slug, html) {
  const htmlPath = path.join(OUT_DIR, `${slug}.html`)
  const pngPath = path.join(OUT_DIR, `${slug}.png`)
  await fs.writeFile(htmlPath, html, 'utf8')
  await run(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', `--window-size=${W},${H}`, '--force-device-scale-factor=1', '--hide-scrollbars', '--virtual-time-budget=2000', `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href])
  console.log(`${slug}.png -> ${pngPath}`)
}

await fs.mkdir(OUT_DIR, { recursive: true })
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',')
for (const [slug, fn] of [['A-hero', heroA], ['A-data', dataA], ['AB-hero', heroAB], ['AB-data', dataAB], ['C-hero', heroC], ['C-data', dataC]]) {
  if (!only || only.includes(slug)) await renderOne(slug, fn())
}
