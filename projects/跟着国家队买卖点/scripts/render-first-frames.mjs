import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const ROOT = path.resolve(import.meta.dirname, '..')
const MARKET_PATH = path.resolve(ROOT, '../国家队操作复盘/research/market-data.json')
const DESK_IMG = pathToFileURL(path.resolve(ROOT, '../国家队操作复盘/video/public/img/desk-bg.png')).href
const PAPER_IMG = pathToFileURL(path.resolve(ROOT, '../国家队操作复盘/video/public/img/paper-grain.png')).href
const OUT_DIR = path.join(ROOT, 'out', 'first-frames')

const CHECKPOINTS = [
  { id: 'b1', date: '2023-10-24', kind: 'buy', tag: '买1', sub: '23.10 · 3482' },
  { id: 'b2', date: '2024-02-06', kind: 'buy', tag: '买2', sub: '24.02 · 3312' },
  { id: 'b3', date: '2025-04-08', kind: 'buy', tag: '买3', sub: '25.04 · 3598' },
  { id: 's1', date: '2026-01-26', kind: 'sell', tag: '隐身卖1', sub: '26.01 · 4707' },
  { id: 's2', date: '2026-06-30', kind: 'sell', tag: '隐身卖2', sub: '26.06 · 4979' },
  { id: 'b4', date: '2026-11-27', kind: 'mega', tag: '11-27 巨阳 +4.17%', sub: '4063.06' },
]

function loadSeries(raw) {
  const daily = raw.daily.filter(d => d.date >= '2023-10-09' && d.date <= '2026-12-01')
  const byDate = new Map(daily.map((d, idx) => [d.date, { ...d, idx }]))
  const recent = daily.slice(-24)
  return { daily, byDate, recent }
}

function buildChartSvg({
  daily,
  byDate,
  width,
  height,
  pad = { top: 44, right: 32, bottom: 48, left: 64 },
  theme,
}) {
  const minVal = 3050
  const maxVal = 5200
  const iw = width - pad.left - pad.right
  const ih = height - pad.top - pad.bottom
  const xAt = i => pad.left + (i / (daily.length - 1)) * iw
  const yAt = v => pad.top + ((maxVal - v) / (maxVal - minVal)) * ih

  // Downsample curve cleanly while preserving every checkpoint and local extrema
  const pts = []
  const keepDates = new Set(CHECKPOINTS.map(c => c.date))
  keepDates.add('2024-09-13')
  keepDates.add('2026-06-22')
  keepDates.add('2026-11-25')
  keepDates.add('2026-11-26')
  keepDates.add('2026-11-27')
  keepDates.add('2026-12-01')
  for (let i = 0; i < daily.length; i++) {
    if (i === 0 || i === daily.length - 1 || i % 3 === 0 || keepDates.has(daily[i].date)) {
      pts.push({ x: xAt(i), y: yAt(daily[i].close), d: daily[i] })
    }
  }
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(pad.top + ih).toFixed(1)} L${pts[0].x.toFixed(1)},${(pad.top + ih).toFixed(1)} Z`

  // Shaded Oct-Nov 2026 stealth support window
  const supStart = daily.findIndex(d => d.date >= '2026-10-08')
  const supEnd = daily.findIndex(d => d.date === '2026-11-27')
  const supX = xAt(supStart)
  const supW = Math.max(24, xAt(supEnd) - supX)

  const gridLines = [3200, 3600, 4000, 4400, 4800, 5200].map(val => {
    const y = yAt(val).toFixed(1)
    return `
      <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${theme.grid}" stroke-width="1" stroke-dasharray="${theme.gridDash || ''}" />
      <text x="${pad.left - 10}" y="${Number(y) + 5}" fill="${theme.axis}" font-size="16" font-family="'Ubuntu Sans Mono', Consolas, monospace" text-anchor="end">${val}</text>
    `
  }).join('')

  const yearTicks = [
    ['2023-10-24', '2023.10'],
    ['2024-02-06', '2024.02'],
    ['2025-04-08', '2025.04'],
    ['2026-01-26', '2026.01'],
    ['2026-06-30', '2026.06'],
    ['2026-11-27', '26.11.27'],
  ].map(([dt, label]) => {
    const rec = byDate.get(dt)
    if (!rec) return ''
    const x = xAt(rec.idx).toFixed(1)
    return `<text x="${x}" y="${height - 14}" fill="${theme.axis}" font-size="15" font-family="'Ubuntu Sans Mono', Consolas, monospace" text-anchor="middle">${label}</text>`
  }).join('')

  // Checkpoint markers with custom vertical offsets so zero labels overlap
  const offsets = {
    b1: { dx: 18, dy: 52, anchor: 'start' },
    b2: { dx: 14, dy: 56, anchor: 'start' },
    b3: { dx: 14, dy: 56, anchor: 'start' },
    s1: { dx: -16, dy: -46, anchor: 'end' },
    s2: { dx: -14, dy: -34, anchor: 'end' },
    b4: { dx: -18, dy: -82, anchor: 'end' },
  }

  const pins = CHECKPOINTS.map(cp => {
    const rec = byDate.get(cp.date)
    if (!rec) return ''
    const x = xAt(rec.idx)
    const y = yAt(rec.close)
    const off = offsets[cp.id]
    const lx = x + off.dx
    const ly = y + off.dy
    const color = cp.kind === 'buy' ? theme.buy : cp.kind === 'sell' ? theme.sell : theme.mega
    const pillBg = cp.kind === 'mega' ? theme.megaPillBg : theme.pillBg
    const pillText = cp.kind === 'mega' ? theme.megaPillText : color
    const isMega = cp.kind === 'mega'
    const labelText = isMega ? cp.tag : `${cp.tag} ${rec.close.toFixed(0)}`
    const pillW = isMega ? 204 : 118
    const rx = off.anchor === 'end' ? lx - pillW : lx
    return `
      <line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(off.anchor === 'end' ? lx - 6 : lx + 6).toFixed(1)}" y2="${(ly + (off.dy > 0 ? -16 : 12)).toFixed(1)}" stroke="${color}" stroke-width="${isMega ? 2.6 : 1.8}" stroke-dasharray="${cp.kind === 'sell' ? '4,3' : ''}" />
      ${isMega ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22" fill="${color}" opacity="0.22" /><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="${color}" opacity="0.38" />` : ''}
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isMega ? 7 : 6}" fill="${color}" stroke="${theme.dotStroke}" stroke-width="2.5" />
      <rect x="${rx.toFixed(1)}" y="${(ly - 22).toFixed(1)}" width="${pillW}" height="32" rx="${theme.pillRadius}" fill="${pillBg}" stroke="${color}" stroke-width="${isMega ? 2.2 : 1.5}" />
      <text x="${(rx + pillW / 2).toFixed(1)}" y="${(ly - 1).toFixed(1)}" fill="${pillText}" font-size="${isMega ? 17 : 15}" font-weight="800" font-family="'Noto Sans SC', 'Ubuntu Sans Mono', sans-serif" text-anchor="middle">${labelText}</text>
    `
  }).join('')

  // Highlight 11-27 mega red candle directly on chart
  const rec1127 = byDate.get('2026-11-27')
  const x27 = xAt(rec1127.idx)
  const yOpen27 = yAt(rec1127.open)
  const yClose27 = yAt(rec1127.close)
  const yHigh27 = yAt(rec1127.high)
  const yLow27 = yAt(rec1127.low)

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${theme.gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${theme.areaTop}" stop-opacity="${theme.areaTopOpacity}" />
          <stop offset="100%" stop-color="${theme.areaTop}" stop-opacity="0.01" />
        </linearGradient>
        ${theme.glow ? `<filter id="glowLine"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : ''}
      </defs>
      <rect x="${supX.toFixed(1)}" y="${pad.top}" width="${supW.toFixed(1)}" height="${ih}" fill="${theme.supportBand}" />
      <text x="${(supX + supW / 2).toFixed(1)}" y="${pad.top + 20}" fill="${theme.mega}" font-size="14" font-weight="700" font-family="'Noto Sans SC', sans-serif" text-anchor="middle">10-11月护盘 8000亿</text>
      ${gridLines}
      ${yearTicks}
      <path d="${areaPath}" fill="url(#${theme.gradId})" />
      <path d="${linePath}" fill="none" stroke="${theme.line}" stroke-width="${theme.lineWidth || 3}" stroke-linejoin="round" ${theme.glow ? 'filter="url(#glowLine)"' : ''} />
      <!-- 11-27 Mega Candle emphasized -->
      <line x1="${x27.toFixed(1)}" y1="${yHigh27.toFixed(1)}" x2="${x27.toFixed(1)}" y2="${yLow27.toFixed(1)}" stroke="${theme.mega}" stroke-width="3" />
      <rect x="${(x27 - 5).toFixed(1)}" y="${Math.min(yOpen27, yClose27).toFixed(1)}" width="10" height="${Math.max(12, Math.abs(yOpen27 - yClose27)).toFixed(1)}" rx="1.5" fill="${theme.mega}" />
      ${pins}
    </svg>
  `
}

function buildRecentCandlesSvg(recent, width, height, palette) {
  const pad = { top: 20, right: 16, bottom: 26, left: 14 }
  const vals = recent.flatMap(d => [d.high, d.low])
  const minV = Math.min(...vals) - 25
  const maxV = Math.max(...vals) + 25
  const iw = width - pad.left - pad.right
  const ih = height - pad.top - pad.bottom
  const step = iw / recent.length
  const yAt = v => pad.top + ((maxV - v) / (maxV - minV)) * ih

  const bars = recent.map((d, i) => {
    const cx = pad.left + i * step + step * 0.5
    const up = d.close >= d.open
    const isMega = d.date === '2026-11-27'
    const col = isMega ? palette.mega : up ? palette.up : palette.down
    const yH = yAt(d.high)
    const yL = yAt(d.low)
    const yTop = yAt(Math.max(d.open, d.close))
    const yBot = yAt(Math.min(d.open, d.close))
    const bw = isMega ? step * 0.72 : step * 0.54
    return `
      ${isMega ? `<rect x="${(cx - step * 0.8).toFixed(1)}" y="${pad.top}" width="${(step * 1.6).toFixed(1)}" height="${ih}" fill="${palette.mega}" opacity="0.16" rx="4" />` : ''}
      <line x1="${cx.toFixed(1)}" y1="${yH.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yL.toFixed(1)}" stroke="${col}" stroke-width="${isMega ? 2.8 : 1.6}" />
      <rect x="${(cx - bw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, yBot - yTop).toFixed(1)}" rx="1" fill="${col}" />
    `
  }).join('')

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      ${bars}
      <text x="${pad.left}" y="${height - 6}" fill="${palette.muted}" font-size="13" font-family="'Ubuntu Sans Mono', Consolas, monospace">10-28</text>
      <text x="${width - pad.right}" y="${height - 6}" fill="${palette.mega}" font-size="13" font-weight="700" font-family="'Ubuntu Sans Mono', Consolas, monospace" text-anchor="end">11-27 +4.17%</text>
    </svg>
  `
}

function styleAHtml(data) {
  const chart = buildChartSvg({
    daily: data.daily,
    byDate: data.byDate,
    width: 1030,
    height: 610,
    theme: {
      grid: 'rgba(130,104,70,0.22)',
      gridDash: '3,4',
      axis: '#6E5A42',
      line: '#2A2118',
      lineWidth: 3.2,
      areaTop: '#C92A2A',
      areaTopOpacity: 0.12,
      gradId: 'gradA',
      buy: '#C92A2A',
      sell: '#0F766E',
      mega: '#B42318',
      pillBg: '#FFFDF7',
      megaPillBg: '#C92A2A',
      megaPillText: '#FFFDF7',
      pillRadius: 4,
      dotStroke: '#F8F3E6',
      supportBand: 'rgba(201,42,42,0.11)',
      glow: false,
    },
  })

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden; position: relative;
      background: #1B130E url("${DESK_IMG}") center/cover no-repeat;
      font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .lamp {
      position: absolute; inset: 0;
      background: radial-gradient(circle at 14% 22%, rgba(255,214,142,0.28), rgba(20,12,7,0.48) 72%);
    }
    .badge-top {
      position: absolute; top: 34px; left: 54px; z-index: 20;
      display: flex; align-items: center; gap: 14px;
      background: rgba(25,21,18,0.92); border: 1.5px solid #F5C358;
      padding: 10px 22px; border-radius: 4px; color: #FBF5E9;
      box-shadow: 10px 14px 28px rgba(0,0,0,0.45);
    }
    .badge-id { background: #C92A2A; color: #FFFDF7; font-weight: 900; padding: 3px 11px; border-radius: 3px; font-size: 20px; }
    .badge-title { font-size: 21px; font-weight: 700; letter-spacing: 0.5px; }
    .paper-sheet {
      position: absolute; top: 104px; left: 54px; width: 1126px; height: 822px;
      background-color: #F8F3E6;
      background-image:
        linear-gradient(to right, rgba(160,136,102,0.14) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(160,136,102,0.14) 1px, transparent 1px),
        url("${PAPER_IMG}");
      background-size: 28px 28px, 28px 28px, 256px 256px;
      border: 1px solid #D9CCB3;
      transform: rotate(-0.65deg);
      box-shadow: 20px 26px 46px rgba(0,0,0,0.56);
      padding: 36px 42px 26px;
    }
    .pin {
      position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
      width: 24px; height: 24px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #FCE29B, #B8862D 70%, #6D4B12);
      box-shadow: 4px 6px 10px rgba(0,0,0,0.45);
    }
    .paper-kicker {
      font-family: 'Ubuntu Sans Mono', Consolas, monospace;
      font-size: 18px; font-weight: 700; color: #8B261D; letter-spacing: 1px;
      text-transform: uppercase;
    }
    .paper-h1 {
      margin-top: 6px; font-size: 46px; font-weight: 900; color: #1F1912; line-height: 1.15;
    }
    .paper-h1 em {
      font-style: normal; color: #C92A2A;
      background: linear-gradient(transparent 62%, rgba(255,238,56,0.72) 62%);
      padding: 0 6px;
    }
    .paper-sub {
      margin-top: 8px; font-size: 21px; color: #544637; font-weight: 500;
    }
    .chart-wrap { margin-top: 16px; }

    .right-col {
      position: absolute; top: 96px; right: 54px; width: 634px; height: 836px;
      display: flex; flex-direction: column; gap: 24px;
    }
    .clipping {
      position: relative; background: #F5EFE1 url("${PAPER_IMG}") repeat;
      padding: 28px 30px 26px; transform: rotate(0.9deg);
      box-shadow: 16px 20px 36px rgba(0,0,0,0.52);
      border-top: 3px solid #2A2118; border-bottom: 3px dashed #B9A78C;
    }
    .tape {
      position: absolute; top: -12px; right: 42px; width: 118px; height: 28px;
      background: rgba(242,232,199,0.68); transform: rotate(-6deg);
      border-left: 1px dashed rgba(120,100,70,0.3); border-right: 1px dashed rgba(120,100,70,0.3);
    }
    .clip-head { font-family: 'SimSun', serif; font-size: 20px; font-weight: 700; color: #6B5742; letter-spacing: 1px; }
    .clip-body { margin-top: 10px; font-family: 'SimSun', serif; font-size: 27px; font-weight: 700; color: #19140F; line-height: 1.48; }
    .hl { background: #FFEE38; padding: 0 5px; }

    .sticky {
      position: relative; background: linear-gradient(155deg, #FFF3A6, #F7DE68);
      padding: 28px 32px; transform: rotate(-1.3deg);
      box-shadow: 16px 22px 38px rgba(0,0,0,0.5);
      display: flex; align-items: center; justify-content: space-between;
    }
    .sticky-left { color: #241D11; }
    .sticky-label { font-size: 22px; font-weight: 800; color: #6E4F12; }
    .sticky-big { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 108px; font-weight: 900; color: #B42318; line-height: 1.02; margin-top: 4px; }
    .sticky-note { font-size: 21px; font-weight: 700; color: #3A2C12; margin-top: 6px; }
    .stamp {
      border: 5px solid #B42318; color: #B42318; padding: 10px 18px;
      font-size: 28px; font-weight: 900; transform: rotate(-8deg);
      border-radius: 6px; letter-spacing: 2px; opacity: 0.92;
      box-shadow: inset 0 0 0 2px rgba(180,35,24,0.35);
    }

    .index-card {
      background: #191512; border: 2px solid #F5C358; border-radius: 4px;
      padding: 26px 30px; color: #FBF6EC; transform: rotate(0.5deg);
      box-shadow: 18px 24px 40px rgba(0,0,0,0.58);
    }
    .ic-head { font-size: 19px; color: #F5C358; font-weight: 700; letter-spacing: 1.5px; }
    .ic-grid { margin-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .ic-box { background: rgba(255,255,255,0.05); padding: 14px 16px; border-left: 4px solid #C92A2A; }
    .ic-box.muted { border-left-color: #7D8B99; }
    .ic-k { font-size: 18px; color: #D8CBB8; }
    .ic-v { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 38px; font-weight: 800; color: #FFD166; margin-top: 4px; }
    .ic-box.muted .ic-v { color: #F2B5A7; }
    .ic-foot { margin-top: 12px; font-size: 17px; color: #BBAE9B; }

    .subtitle {
      position: absolute; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 30;
      background: rgba(18,13,10,0.92); border: 1.5px solid #F5C358; border-radius: 6px;
      padding: 13px 34px; font-size: 34px; font-weight: 800; color: #FBF5E9;
      white-space: nowrap; box-shadow: 0 10px 26px rgba(0,0,0,0.6);
    }
    .subtitle span { color: #FFD166; }
  </style></head><body>
    <div class="lamp"></div>
    <div class="badge-top">
      <div class="badge-id">方案 A</div>
      <div class="badge-title">调查桌与动态档案拼贴风 · desk-dossier</div>
    </div>
    <div class="paper-sheet">
      <div class="pin"></div>
      <div class="paper-kicker">DOSSIER NO.000300 · 2023.10 — 2026.12.01 真实收盘曲线</div>
      <div class="paper-h1">11-27 放量巨阳 <em>+4.17%</em> · 三年买卖全追踪</div>
      <div class="paper-sub">三次恐慌明牌进场垒出 1.53 万亿持仓，2026 上半年零公告隐身撤退，近两月水下再砸 8000 亿</div>
      <div class="chart-wrap">${chart}</div>
    </div>
    <div class="right-col">
      <div class="clipping">
        <div class="tape"></div>
        <div class="clip-head">市场档案剪报 · 2026 年 11 月 27 日</div>
        <div class="clip-body">国常会首次点名优化中央汇金类平准基金，午后半小时宽基放量 <span class="hl">300 亿元</span>（平时 3.6 倍），两月净申购超 <span class="hl">8000 亿</span>。</div>
      </div>
      <div class="sticky">
        <div class="sticky-left">
          <div class="sticky-label">上轮三买二卖实算综合年化</div>
          <div class="sticky-big">20%</div>
          <div class="sticky-note">每轮投 1 万共 3 万 → 滚成 41,996 元</div>
        </div>
        <div class="stamp">实盘复算</div>
      </div>
      <div class="index-card">
        <div class="ic-head">反差对照 · 漏看隐身卖点的代价</div>
        <div class="ic-grid">
          <div class="ic-box">
            <div class="ic-k">跟买也跟卖（XIRR）</div>
            <div class="ic-v">19.1%–20.1%</div>
          </div>
          <div class="ic-box muted">
            <div class="ic-k">死拿到 12-01（XIRR）</div>
            <div class="ic-v">6.74%</div>
          </div>
        </div>
        <div class="ic-foot">死拿硬吃高点回撤 -22.95% · 基准 沪深 300 价格指数（不含分红费用）</div>
      </div>
    </div>
    <div class="subtitle">11月27号放量巨阳暴涨 <span>4.17%</span>，跟着国家队三买二卖，年化高达 <span>20%</span>！</div>
  </body></html>`
}

function styleBHtml(data) {
  const chart = buildChartSvg({
    daily: data.daily,
    byDate: data.byDate,
    width: 1120,
    height: 550,
    theme: {
      grid: 'rgba(148,163,184,0.12)',
      gridDash: '2,4',
      axis: '#94A3B8',
      line: '#E2E8F0',
      lineWidth: 2.8,
      areaTop: '#EF4444',
      areaTopOpacity: 0.22,
      gradId: 'gradB',
      buy: '#EF4444',
      sell: '#10B981',
      mega: '#FF3B30',
      pillBg: '#111622',
      megaPillBg: '#EF4444',
      megaPillText: '#FFFFFF',
      pillRadius: 5,
      dotStroke: '#10131A',
      supportBand: 'rgba(239,68,68,0.14)',
      glow: true,
    },
  })
  const candles = buildRecentCandlesSvg(data.recent, 520, 165, {
    up: '#EF4444',
    down: '#10B981',
    mega: '#F59E0B',
    muted: '#94A3B8',
  })

  // Stylized real-scale ETF flow waterfall bars (relative magnitudes from verified Stage 0 facts)
  const flows = [
    { label: '23.10 买1', val: '+千亿级', pct: 34, pos: true },
    { label: '24.02 买2', val: '+3000亿+', pct: 52, pos: true },
    { label: '25.04 买3', val: '+2000亿+', pct: 46, pos: true },
    { label: '26.01 卖1', val: '-7382亿', pct: 68, pos: false },
    { label: '26.H1 卖2', val: '-1.5万亿', pct: 95, pos: false },
    { label: '26.10-11', val: '+8000亿', pct: 84, pos: true, glow: true },
  ]
  const flowHtml = flows.map(f => `
    <div class="wf-item">
      <div class="wf-val ${f.pos ? 'pos' : 'neg'}">${f.val}</div>
      <div class="wf-track">
        <div class="wf-bar ${f.pos ? 'pos' : 'neg'} ${f.glow ? 'glow' : ''}" style="height:${f.pct}%"></div>
      </div>
      <div class="wf-lbl">${f.label}</div>
    </div>
  `).join('')

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden; position: relative;
      background-color: #0D1017;
      background-image:
        radial-gradient(circle at 82% 18%, rgba(245,158,11,0.16), transparent 44%),
        radial-gradient(circle at 22% 84%, rgba(239,68,68,0.13), transparent 45%),
        linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 40px 40px, 40px 40px;
      color: #F8FAFC;
      font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .topbar {
      height: 68px; padding: 0 44px; display: flex; align-items: center; justify-content: space-between;
      background: rgba(15,19,29,0.92); border-bottom: 1px solid rgba(255,255,255,0.09);
    }
    .tb-left { display: flex; align-items: center; gap: 16px; }
    .tag-b { background: #F59E0B; color: #0D1017; font-weight: 900; font-size: 18px; padding: 4px 12px; border-radius: 4px; }
    .tb-code { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 20px; font-weight: 700; color: #E2E8F0; }
    .tb-up { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 20px; font-weight: 800; color: #FF4D4F; background: rgba(239,68,68,0.16); border: 1px solid rgba(239,68,68,0.45); padding: 4px 12px; border-radius: 4px; }
    .tb-right { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 18px; color: #94A3B8; }

    .grid {
      display: grid; grid-template-columns: 1180px 1fr; gap: 28px;
      padding: 26px 44px 0; height: 896px;
    }
    .panel {
      background: rgba(20,25,36,0.92); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 12px; padding: 24px 28px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .p-head { display: flex; align-items: baseline; justify-content: space-between; }
    .p-title { font-size: 36px; font-weight: 900; letter-spacing: -0.5px; }
    .p-title span { color: #FF4D4F; }
    .p-pill { font-size: 18px; font-weight: 700; color: #F59E0B; background: rgba(245,158,11,0.13); border: 1px solid rgba(245,158,11,0.4); padding: 5px 14px; border-radius: 999px; }
    .wf-wrap {
      margin-top: 8px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.08);
    }
    .wf-head { font-size: 17px; color: #94A3B8; font-weight: 700; margin-bottom: 10px; display: flex; justify-content: space-between; }
    .wf-bars { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; height: 150px; align-items: end; }
    .wf-item { display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 6px; }
    .wf-val { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 16px; font-weight: 800; }
    .wf-val.pos { color: #FF6B6B; }
    .wf-val.neg { color: #34D399; }
    .wf-track { width: 58%; height: 92px; background: rgba(255,255,255,0.04); border-radius: 6px; display: flex; align-items: flex-end; overflow: hidden; }
    .wf-bar { width: 100%; border-radius: 6px 6px 0 0; }
    .wf-bar.pos { background: linear-gradient(180deg, #FF4D4F, #B91C1C); }
    .wf-bar.neg { background: linear-gradient(180deg, #10B981, #047857); }
    .wf-bar.glow { background: linear-gradient(180deg, #FBBF24, #EF4444); box-shadow: 0 0 22px rgba(245,158,11,0.55); }
    .wf-lbl { font-size: 15px; color: #CBD5E1; font-weight: 700; }

    .side { display: flex; flex-direction: column; gap: 22px; }
    .hero-kpi {
      background: linear-gradient(150deg, #1B2130, #121622);
      border: 1.5px solid rgba(245,158,11,0.52); border-radius: 12px;
      padding: 28px 30px; box-shadow: 0 0 38px rgba(245,158,11,0.12);
    }
    .hk-kicker { font-size: 20px; font-weight: 700; color: #FBBF24; letter-spacing: 0.5px; }
    .hk-num {
      font-family: 'Ubuntu Sans Mono', Consolas, monospace;
      font-size: 132px; font-weight: 900; line-height: 0.98; margin-top: 8px;
      background: linear-gradient(180deg, #FFF7D6 0%, #F59E0B 100%);
      -webkit-background-clip: text; color: transparent;
    }
    .hk-sub { margin-top: 10px; font-size: 22px; font-weight: 700; color: #E2E8F0; }
    .hk-sub strong { color: #FF6B6B; }

    .duel-card {
      background: rgba(20,25,36,0.92); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 12px; padding: 22px 26px;
    }
    .d-title { font-size: 20px; font-weight: 800; color: #CBD5E1; margin-bottom: 16px; }
    .d-row { margin-bottom: 14px; }
    .d-meta { display: flex; justify-content: space-between; font-size: 19px; font-weight: 700; margin-bottom: 7px; }
    .d-bar-bg { height: 22px; background: rgba(255,255,255,0.06); border-radius: 6px; overflow: hidden; }
    .d-bar-a { width: 92%; height: 100%; background: linear-gradient(90deg, #EF4444, #F59E0B); border-radius: 6px; }
    .d-bar-b { width: 32%; height: 100%; background: #475569; border-radius: 6px; }
    .d-warn { margin-top: 10px; display: inline-block; background: rgba(239,68,68,0.16); border: 1px solid rgba(239,68,68,0.45); color: #FCA5A5; font-size: 17px; font-weight: 700; padding: 6px 12px; border-radius: 6px; }

    .candle-card {
      background: rgba(20,25,36,0.92); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 12px; padding: 18px 24px 14px; flex: 1;
    }
    .cc-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .cc-t { font-size: 19px; font-weight: 800; color: #F8FAFC; }
    .cc-s { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 17px; font-weight: 700; color: #F59E0B; }

    .subtitle {
      position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%);
      background: rgba(10,13,20,0.95); border: 1.5px solid rgba(245,158,11,0.7); border-radius: 10px;
      padding: 13px 34px; font-size: 34px; font-weight: 900; color: #FFFFFF;
      white-space: nowrap; box-shadow: 0 12px 32px rgba(0,0,0,0.65);
    }
    .subtitle .hot { color: #FF4D4F; }
    .subtitle .gold { color: #FBBF24; }
  </style></head><body>
    <div class="topbar">
      <div class="tb-left">
        <div class="tag-b">方案 B · 暗黑交易室暴击数据流</div>
        <div class="tb-code">000300.SH 沪深300</div>
        <div class="tb-up">11-27 4063.06 (+4.17%)</div>
      </div>
      <div class="tb-right">统计截至 2026-12-01 · 不复权价格指数</div>
    </div>
    <div class="grid">
      <div class="panel">
        <div class="p-head">
          <div class="p-title">国家队三年买卖全景 · <span>11-27 放量巨阳</span></div>
          <div class="p-pill">10–11月 ETF 净申购超 8,000 亿</div>
        </div>
        <div>${chart}</div>
        <div class="wf-wrap">
          <div class="wf-head">
            <span>宽基 ETF 关键波段资金流向对比（红买 / 绿卖）</span>
            <span>2026 上半年零公告抽走约 1.5 万亿</span>
          </div>
          <div class="wf-bars">${flowHtml}</div>
        </div>
      </div>
      <div class="side">
        <div class="hero-kpi">
          <div class="hk-kicker">跟买跟卖实算年化（XIRR）</div>
          <div class="hk-num">20.1%</div>
          <div class="hk-sub">三买二卖本金 3 万 → <strong>41,996 元 (+39.99%)</strong></div>
        </div>
        <div class="duel-card">
          <div class="d-title">同本金 3 万实盘收益反差</div>
          <div class="d-row">
            <div class="d-meta"><span>三买二卖（看懂撤退）</span><span style="color:#FBBF24">19.1%–20.1%</span></div>
            <div class="d-bar-bg"><div class="d-bar-a"></div></div>
          </div>
          <div class="d-row">
            <div class="d-meta"><span>漏卖死拿至 12-01</span><span style="color:#94A3B8">6.74%</span></div>
            <div class="d-bar-bg"><div class="d-bar-b"></div></div>
          </div>
          <div class="d-warn">漏看卖点硬吃高点最大回撤 -22.95%</div>
        </div>
        <div class="candle-card">
          <div class="cc-head">
            <div class="cc-t">近 24 日放大 · 11-27 午后 30 分钟放量 300 亿</div>
            <div class="cc-s">平时 3.6×</div>
          </div>
          ${candles}
        </div>
      </div>
    </div>
    <div class="subtitle">11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</div>
  </body></html>`
}

function styleCHtml(data) {
  const chart = buildChartSvg({
    daily: data.daily,
    byDate: data.byDate,
    width: 1080,
    height: 610,
    theme: {
      grid: 'rgba(17,19,24,0.11)',
      gridDash: '',
      axis: '#475569',
      line: '#111318',
      lineWidth: 3.4,
      areaTop: '#D92D20',
      areaTopOpacity: 0.1,
      gradId: 'gradC',
      buy: '#D92D20',
      sell: '#0284C7',
      mega: '#D92D20',
      pillBg: '#FFFFFF',
      megaPillBg: '#111318',
      megaPillText: '#FDE047',
      pillRadius: 2,
      dotStroke: '#F4F1EA',
      supportBand: 'rgba(217,45,32,0.1)',
      glow: false,
    },
  })

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden; position: relative;
      display: grid; grid-template-columns: 1190px 1fr;
      font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .left-act {
      background: #F4F1EA; color: #111318; padding: 44px 52px 110px;
      border-right: 4px solid #111318; display: flex; flex-direction: column; justify-content: space-between;
    }
    .l-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111318; padding-bottom: 16px; }
    .l-tag { background: #111318; color: #F4F1EA; font-size: 18px; font-weight: 900; padding: 6px 14px; letter-spacing: 1px; }
    .l-date { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 19px; font-weight: 700; color: #475569; }
    .l-headline { margin-top: 22px; }
    .l-kicker { font-size: 23px; font-weight: 900; color: #D92D20; letter-spacing: 1px; }
    .l-h1 { font-size: 56px; font-weight: 900; line-height: 1.12; margin-top: 8px; letter-spacing: -1px; }
    .l-h1 span { color: #D92D20; }
    .l-strip {
      margin-top: 16px; display: flex; gap: 28px; font-size: 20px; font-weight: 700; color: #334155;
    }
    .l-strip strong { color: #111318; border-bottom: 3px solid #D92D20; padding-bottom: 2px; }
    .chart-box { margin-top: 14px; }

    .right-act {
      background: #111318; color: #F8FAFC; padding: 48px 54px 116px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .r-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.16); padding-bottom: 16px; }
    .r-pill { color: #38BDF8; font-size: 18px; font-weight: 800; letter-spacing: 1px; }
    .r-seq { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 18px; color: #64748B; }

    .kinetic-stack { margin-top: 16px; display: flex; flex-direction: column; gap: 10px; }
    .k-row { display: flex; align-items: baseline; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.12); }
    .k-word { font-size: 46px; font-weight: 900; letter-spacing: -0.5px; }
    .k-word.buy { color: #F87171; }
    .k-word.sell { color: #38BDF8; }
    .k-desc { font-size: 21px; font-weight: 700; color: #CBD5E1; }

    .r-hero { margin-top: 18px; padding: 26px 0; border-top: 3px solid #D92D20; border-bottom: 1px solid rgba(255,255,255,0.14); }
    .r-hlbl { font-size: 21px; color: #94A3B8; font-weight: 700; }
    .r-hnum { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 138px; font-weight: 900; line-height: 0.96; color: #FFFFFF; margin-top: 8px; }
    .r-hnum span { color: #EF4444; }
    .r-hsub { margin-top: 12px; font-size: 22px; color: #E2E8F0; font-weight: 700; }

    .r-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 18px; }
    .rc-box { padding: 18px 20px; background: rgba(255,255,255,0.05); border-top: 3px solid #38BDF8; }
    .rc-box.warn { border-top-color: #EF4444; }
    .rc-k { font-size: 18px; color: #94A3B8; font-weight: 700; }
    .rc-v { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 42px; font-weight: 900; margin-top: 6px; color: #F8FAFC; }
    .rc-box.warn .rc-v { color: #F87171; }
    .rc-s { font-size: 16px; color: #94A3B8; margin-top: 4px; }

    .subtitle {
      position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 30;
      background: #111318; border: 2px solid #F4F1EA;
      padding: 13px 36px; font-size: 34px; font-weight: 900; color: #FFFFFF;
      white-space: nowrap;
    }
    .subtitle .r { color: #F87171; }
    .subtitle .y { color: #FDE047; }
  </style></head><body>
    <section class="left-act">
      <div>
        <div class="l-top">
          <div class="l-tag">方案 C · 高反差双幕杂志简报流</div>
          <div class="l-date">CSI 300 · 2023.10 — 2026.12.01</div>
        </div>
        <div class="l-headline">
          <div class="l-kicker">ACT I · 亮牌买点与 11-27 巨阳</div>
          <div class="l-h1">沪深 300 放量暴涨 <span>+4.17%</span></div>
          <div class="l-strip">
            <span>10–11 月护盘 <strong>超 8,000 亿</strong></span>
            <span>11-27 午后半小时 <strong>放量 300 亿</strong></span>
          </div>
        </div>
      </div>
      <div class="chart-box">${chart}</div>
    </section>
    <section class="right-act">
      <div class="r-top">
        <div class="r-pill">ACT II · 隐身撤退与真账反差</div>
        <div class="r-seq">HARD CUT</div>
      </div>
      <div class="kinetic-stack">
        <div class="k-row"><span class="k-word buy">明牌买</span><span class="k-desc">3 次恐慌发公告</span></div>
        <div class="k-row"><span class="k-word sell">隐身卖</span><span class="k-desc">半年零公告抽走 1.5 万亿</span></div>
      </div>
      <div class="r-hero">
        <div class="r-hlbl">跟买也跟卖 · 实算综合年化</div>
        <div class="r-hnum">20<span>%</span></div>
        <div class="r-hsub">3 万分三笔进场 → 落袋 41,996 元</div>
      </div>
      <div class="r-compare">
        <div class="rc-box">
          <div class="rc-k">死拿到 12-01 年化</div>
          <div class="rc-v">6.74%</div>
          <div class="rc-s">收益蒸发超六成</div>
        </div>
        <div class="rc-box warn">
          <div class="rc-k">漏卖硬吃回撤</div>
          <div class="rc-v">-22.95%</div>
          <div class="rc-s">5059 点回落至 3898 点</div>
        </div>
      </div>
    </section>
    <div class="subtitle">11月27号放量巨阳暴涨 <span class="r">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="y">20%</span>！</div>
  </body></html>`
}

function styleDHtml(data) {
  const chart = buildChartSvg({
    daily: data.daily,
    byDate: data.byDate,
    width: 1120,
    height: 600,
    theme: {
      grid: 'rgba(148,163,184,0.14)',
      gridDash: '2,6',
      axis: '#94A3B8',
      line: '#F8FAFC',
      lineWidth: 3.4,
      areaTop: '#F43F5E',
      areaTopOpacity: 0.28,
      gradId: 'gradD',
      buy: '#FB7185',
      sell: '#38BDF8',
      mega: '#F59E0B',
      pillBg: 'rgba(8,11,18,0.9)',
      megaPillBg: '#F43F5E',
      megaPillText: '#FFFFFF',
      pillRadius: 6,
      dotStroke: '#080B12',
      supportBand: 'rgba(245,158,11,0.14)',
      glow: true,
    },
  })

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden; position: relative;
      background:
        radial-gradient(ellipse at 64% 48%, rgba(244,63,94,0.22), transparent 54%),
        radial-gradient(ellipse at 72% 36%, rgba(245,158,11,0.18), transparent 40%),
        radial-gradient(ellipse at 20% 25%, rgba(56,189,248,0.12), transparent 48%),
        linear-gradient(180deg, #070A12 0%, #0C1220 55%, #070910 100%);
      color: #F8FAFC;
      font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .letterbox-top, .letterbox-bot {
      position: absolute; left: 0; right: 0; background: #030407; z-index: 25;
    }
    .letterbox-top { top: 0; height: 54px; display: flex; align-items: center; justify-content: space-between; padding: 0 56px; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .letterbox-bot { bottom: 0; height: 92px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: center; }
    .lb-tag { font-size: 17px; font-weight: 800; color: #F43F5E; letter-spacing: 2px; }
    .lb-meta { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 16px; color: #64748B; letter-spacing: 1px; }

    /* Volumetric impact beam behind 11-27 breakout */
    .impact-beam {
      position: absolute; top: 54px; bottom: 92px; left: 1020px; width: 170px;
      background: linear-gradient(90deg, transparent, rgba(244,63,94,0.22) 45%, rgba(255,244,214,0.34) 50%, rgba(245,158,11,0.22) 55%, transparent);
      filter: blur(8px); z-index: 2;
    }
    .vignette {
      position: absolute; inset: 0; pointer-events: none; z-index: 15;
      background: radial-gradient(circle at 52% 48%, transparent 56%, rgba(2,4,9,0.72) 100%);
    }

    .stage {
      position: absolute; top: 54px; bottom: 92px; left: 0; right: 0;
      padding: 36px 58px; display: flex; align-items: center; justify-content: space-between;
      z-index: 10;
    }
    .wall-wrap {
      width: 1150px; perspective: 1500px;
    }
    .wall-head { margin-bottom: 18px; }
    .wh-kicker {
      display: inline-flex; align-items: center; gap: 10px;
      background: rgba(244,63,94,0.18); border: 1px solid rgba(244,63,94,0.6);
      color: #FDA4AF; padding: 6px 16px; border-radius: 4px; font-size: 19px; font-weight: 800; letter-spacing: 1px;
    }
    .wh-title {
      margin-top: 12px; font-size: 56px; font-weight: 900; line-height: 1.08; letter-spacing: -1px;
      text-shadow: 0 8px 34px rgba(0,0,0,0.75);
    }
    .wh-title .flash {
      color: #FBBF24;
      text-shadow: 0 0 28px rgba(245,158,11,0.65), 0 0 8px rgba(255,255,255,0.45);
    }
    .wall-card {
      transform: rotateY(7deg) rotateX(2.5deg);
      transform-origin: left center;
      background: linear-gradient(155deg, rgba(16,22,36,0.9), rgba(9,13,22,0.95));
      border: 1.5px solid rgba(255,255,255,0.16);
      border-radius: 14px; padding: 14px 16px 8px;
      box-shadow: -18px 28px 65px rgba(0,0,0,0.75), 0 0 42px rgba(244,63,94,0.16);
    }

    .poster-col {
      width: 604px; display: flex; flex-direction: column; gap: 24px;
      padding-left: 16px;
    }
    .p-badge {
      font-size: 20px; font-weight: 800; color: #FBBF24; letter-spacing: 2px;
      border-left: 4px solid #F43F5E; padding-left: 14px;
    }
    .p-hero {
      background: linear-gradient(145deg, rgba(244,63,94,0.16), rgba(15,20,34,0.92));
      border: 1.5px solid rgba(244,63,94,0.55); border-radius: 14px;
      padding: 32px 34px; box-shadow: 0 20px 55px rgba(0,0,0,0.65), 0 0 44px rgba(244,63,94,0.18);
    }
    .p-lbl { font-size: 22px; color: #E2E8F0; font-weight: 700; }
    .p-big {
      font-family: 'Ubuntu Sans Mono', Consolas, monospace;
      font-size: 146px; font-weight: 900; line-height: 0.94; margin-top: 10px;
      color: #FFFFFF;
      text-shadow: 0 0 36px rgba(244,63,94,0.65), 0 6px 18px rgba(0,0,0,0.85);
    }
    .p-big span { color: #FBBF24; }
    .p-desc { margin-top: 14px; font-size: 22px; font-weight: 700; color: #FDE68A; }

    .p-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .ps-box {
      background: rgba(12,17,28,0.88); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 10px; padding: 20px 22px;
    }
    .ps-k { font-size: 18px; color: #94A3B8; font-weight: 700; }
    .ps-v { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 44px; font-weight: 900; margin-top: 6px; color: #F8FAFC; }
    .ps-v.cyan { color: #38BDF8; }
    .ps-v.rose { color: #FB7185; }
    .ps-s { margin-top: 6px; font-size: 16px; color: #CBD5E1; }

    .p-footer {
      background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.42);
      border-radius: 10px; padding: 16px 22px; font-size: 20px; font-weight: 700; color: #FEF3C7;
      display: flex; justify-content: space-between; align-items: center;
    }
    .p-footer strong { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 26px; color: #FBBF24; }

    .subtitle {
      font-size: 35px; font-weight: 900; color: #FFFFFF; letter-spacing: 0.5px;
      text-shadow: 0 3px 16px rgba(0,0,0,0.95);
    }
    .subtitle .hot { color: #FB7185; }
    .subtitle .gold { color: #FBBF24; }
  </style></head><body>
    <div class="letterbox-top">
      <div class="lb-tag">方案 D · 电影高能悬疑反转流</div>
      <div class="lb-meta">SCENE 01 // 2026-11-27 13:00 BREAKOUT // 000300.SH</div>
    </div>
    <div class="impact-beam"></div>
    <div class="vignette"></div>
    <div class="stage">
      <div class="wall-wrap">
        <div class="wall-head">
          <div class="wh-kicker">近两月水下狂买 8,000 亿 · 11-27 午后亮牌</div>
          <div class="wh-title">一根巨阳暴涨 <span class="flash">+4.17%</span>，国家队又出手了</div>
        </div>
        <div class="wall-card">${chart}</div>
      </div>
      <div class="poster-col">
        <div class="p-badge">回算前三年真账 · 揭开买卖反差</div>
        <div class="p-hero">
          <div class="p-lbl">跟着三买二卖 · 综合年化</div>
          <div class="p-big">20<span>%</span></div>
          <div class="p-desc">3 万分三笔 → 实算落袋 41,996 元</div>
        </div>
        <div class="p-stats">
          <div class="ps-box">
            <div class="ps-k">漏看卖点死拿</div>
            <div class="ps-v cyan">6.74%</div>
            <div class="ps-s">年化直接打三折</div>
          </div>
          <div class="ps-box">
            <div class="ps-k">高点最大回撤</div>
            <div class="ps-v rose">-22.95%</div>
            <div class="ps-s">半年隐身抽走 1.5 万亿</div>
          </div>
        </div>
        <div class="p-footer">
          <span>11-27 午后 30 分钟宽基成交</span>
          <strong>300 亿 (3.6×)</strong>
        </div>
      </div>
    </div>
    <div class="letterbox-bot">
      <div class="subtitle">11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</div>
    </div>
  </body></html>`
}

async function renderOne(slug, html) {
  const htmlPath = path.join(OUT_DIR, `${slug}.html`)
  const pngPath = path.join(OUT_DIR, `${slug}.png`)
  await fs.writeFile(htmlPath, html, 'utf8')
  await run(EDGE, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    '--virtual-time-budget=2000',
    `--screenshot=${pngPath}`,
    pathToFileURL(htmlPath).href,
  ])
  const stat = await fs.stat(pngPath)
  console.log(`${slug}.png: ${stat.size} bytes -> ${pngPath}`)
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const marketRaw = JSON.parse(await fs.readFile(MARKET_PATH, 'utf8'))
  const data = loadSeries(marketRaw)
  const specs = [
    ['style-A', styleAHtml(data)],
    ['style-B', styleBHtml(data)],
    ['style-C', styleCHtml(data)],
    ['style-D', styleDHtml(data)],
  ]
  for (const [slug, html] of specs) {
    await renderOne(slug, html)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
