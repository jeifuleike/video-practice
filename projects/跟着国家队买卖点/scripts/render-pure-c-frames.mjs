// Finalized Pure-C (phone-holdings-briefing) first-frame renderer using REAL 510300.SH qfq data.
// Renders pure-C-hero.png (Act I) and pure-C-data.png (Act III) + contact-sheet-pure-C.png.
// Run: node scripts/render-pure-c-frames.mjs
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

// ---------- Real Data ----------
const market = JSON.parse(await fs.readFile(path.resolve(ROOT, '../国家队操作复盘/research/market-data.json'), 'utf8')).daily
const flows = JSON.parse(await fs.readFile(path.join(ROOT, 'research/sse-core-etf-flows.json'), 'utf8'))
const etf510300 = JSON.parse(await fs.readFile(path.join(ROOT, 'research/etf-510300-qfq.json'), 'utf8'))
const flowBy = new Map(flows.daily.map(r => [r.date, r]))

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
      return {
        ...bar,
        flow: f.netFlowYi,
        avgCost,
        pnlPct,
        pnlYi: cost * (pnlPct / 100),
        scaleT: Math.max(0.28, 0.3 + (f.cumFlowYi / peak) * 0.75),
      }
    })
})()

const hero = round4.filter(d => d.date >= '2026-10-13' && d.date <= '2026-11-27')
const brk = hero.at(-1)
const prev = hero.at(-2)
assert.equal(brk.date, '2026-11-27')
assert.ok(brk.open < brk.avgCost && brk.close > brk.avgCost)
const underwaterDays = round4.filter(d => d.date >= '2026-09-15' && d.date <= '2026-11-26' && d.pnlPct < 0).length

const btA = etf510300.backtests.allInFollowSell
const btB = etf510300.backtests.tranchesFollowSell
const btBHold = etf510300.backtests.tranchesHoldDec01
const lossCutPct = Math.round((1 - Math.abs(btB.worstPnlYuan) / Math.abs(btA.worstPnlYuan)) * 100)
const lostProfitYuan = btB.profitYuan - btBHold.profitYuan

const fmt = n => Math.round(n).toLocaleString('en-US')

// ---------- Shared Pure-C CSS ----------
const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0E1015;font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;color:#F8FAFC}
.bg-stage{position:absolute;inset:0;background:radial-gradient(ellipse at 28% 36%, #232630 0%, #13151B 56%, #0B0D11 100%)}
.abs{position:absolute}
.mono{font-family:"JetBrainsMono NF","JetBrains Mono","Ubuntu Mono",Consolas,monospace}
.phone{position:absolute;border-radius:58px;background:#0A0B0E;box-shadow:0 36px 86px rgba(0,0,0,0.65),0 0 0 2px rgba(255,255,255,0.11),inset 0 0 0 9px #0A0B0E}
.screen{position:absolute;inset:13px;border-radius:46px;overflow:hidden;background:#F3F5F8;color:#11161E}
.island{position:absolute;top:15px;left:50%;transform:translateX(-50%);width:118px;height:30px;border-radius:16px;background:#090A0D;z-index:8}
.status{height:58px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 32px 6px;font-size:21px;font-weight:800;color:#11161E}
.up{color:#E5383B}
.dn{color:#129A61}
.red{color:#FF4D4F}
.green{color:#22C57E}
.gold{color:#F5C85B}
.sub-wrap{position:absolute;left:0;right:0;bottom:26px;display:flex;justify-content:center;z-index:30}
.sub-bar{padding:11px 38px;border-radius:12px;background:rgba(10,12,16,0.90);border:1.5px solid rgba(255,255,255,0.22);font-size:38px;font-weight:800;color:#FFFFFF;letter-spacing:0.4px;box-shadow:0 12px 30px rgba(0,0,0,0.5)}
`

const page = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}${extra}</style></head><body><div class="bg-stage"></div>${body}</body></html>`

// ---------- Pure-C Hero Frame (Act I: 11-27 Flip Red + Push vs 0 Push) ----------
function pureCHero() {
  // Mini K-line inside phone
  const mw = 432
  const mh = 180
  const vals = hero.flatMap(b => [b.high, b.low, b.avgCost])
  const lo = Math.min(...vals) - 18
  const hi = Math.max(...vals) + 18
  const step = mw / hero.length
  const cw = step * 0.56
  const sx = i => step * (i + 0.5)
  const sy = v => 10 + ((hi - v) / (hi - lo)) * (mh - 20)
  const costPts = hero.map((b, i) => `${sx(i).toFixed(1)},${sy(b.avgCost).toFixed(1)}`).join(' ')
  const miniSvg = `<svg width="${mw}" height="${mh}" style="display:block">
    ${hero.map((b, i) => {
      const x = sx(i)
      const yo = sy(b.open)
      const yc = sy(b.close)
      const col = b.close >= b.open ? '#E5383B' : '#129A61'
      return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${sy(b.high).toFixed(1)}" y2="${sy(b.low).toFixed(1)}" stroke="${col}" stroke-width="2"/>
      <rect x="${(x - cw / 2).toFixed(1)}" y="${Math.min(yo, yc).toFixed(1)}" width="${cw.toFixed(1)}" height="${Math.max(2.5, Math.abs(yc - yo)).toFixed(1)}" fill="${col}"/>`
    }).join('')}
    <polyline points="${costPts}" fill="none" stroke="#B7881F" stroke-width="2.6" stroke-dasharray="6 4"/>
  </svg>`

  const topEtfs = [
    ['华泰柏瑞沪深300', '510300', '1,343亿'],
    ['易方达沪深300', '510310', '799亿'],
    ['华夏科创50', '588000', '763亿'],
  ]

  const phoneInner = `
    <div class="status"><span>15:00</span><span>5G ▮▮▮</span></div>
    <!-- In-flow Notification Banner: zero overlap with tabs/cards -->
    <div style="margin:6px 18px 0;padding:13px 18px;border-radius:18px;background:#171A21;color:#FFFFFF;box-shadow:0 8px 20px rgba(0,0,0,0.22)">
      <div style="display:flex;justify-content:space-between;font-size:19px;color:#9BA6B8">
        <span><b style="color:#FF4D4F">●</b> 国常会快讯</span><span class="mono">12:24</span>
      </div>
      <div style="margin-top:4px;font-size:24px;font-weight:800;line-height:1.25">加力发挥国家队稳市作用</div>
    </div>

    <div style="padding:14px 24px 6px;display:flex;justify-content:space-between;align-items:center">
      <div style="display:flex;gap:22px;font-size:24px;font-weight:800;color:#94A3B8">
        <span style="color:#11161E;border-bottom:3.5px solid #E5383B;padding-bottom:4px">持仓</span>
        <span>自选</span>
        <span>行情</span>
      </div>
      <span style="font-size:19px;font-weight:800;background:#FFF2D6;color:#9B6B12;padding:3px 12px;border-radius:8px">公开口径估算</span>
    </div>

    <!-- Main PnL Card -->
    <div style="margin:8px 18px 0;padding:18px 22px;border-radius:22px;background:#FFFFFF;box-shadow:0 4px 16px rgba(15,23,42,0.06)">
      <div style="display:flex;justify-content:space-between;font-size:20px;color:#64748B;font-weight:700">
        <span>国家队 · 本轮新仓浮盈亏</span>
        <span>11.27 收盘</span>
      </div>
      <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:8px">
        <div class="up" style="font-size:66px;font-weight:900;line-height:1">+${brk.pnlYi.toFixed(1)}<span style="font-size:30px">亿</span></div>
        <div class="up" style="font-size:30px;font-weight:900">+${brk.pnlPct.toFixed(2)}%</div>
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #EEF2F6;display:flex;justify-content:space-between;font-size:21px;color:#64748B;font-weight:700">
        <span>昨日 <b class="dn">${prev.pnlYi.toFixed(1)}亿</b></span>
        <span>总在市 <b style="color:#11161E">~${brk.scaleT.toFixed(2)}万亿</b></span>
      </div>
    </div>

    <!-- Mini K-Line Card -->
    <div style="margin:12px 18px 0;padding:12px 14px 10px;border-radius:22px;background:#FFFFFF;box-shadow:0 4px 14px rgba(15,23,42,0.05)">
      ${miniSvg}
      <div style="display:flex;justify-content:space-between;padding:4px 6px 0;font-size:19px;font-weight:700">
        <span style="color:#A37416">┅ 本轮估算成本 ${brk.avgCost.toFixed(0)}</span>
        <span class="up">11.27 +4.17%</span>
      </div>
    </div>

    <!-- Top 3 Bought ETFs -->
    <div style="margin:12px 18px 0;padding:10px 22px;border-radius:22px;background:#FFFFFF;box-shadow:0 4px 14px rgba(15,23,42,0.05)">
      ${topEtfs.map(([name, code, amt], idx) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;${idx < 2 ? 'border-bottom:1px solid #F1F5F9;' : ''}">
          <div><span style="font-size:22px;font-weight:800;color:#11161E">${name}</span> <span class="mono" style="font-size:18px;color:#94A3B8">${code}</span></div>
          <span class="mono up" style="font-size:22px;font-weight:800">+${amt}</span>
        </div>`).join('')}
    </div>
  `

  const pushes = [
    ['2023.10.23', '中央汇金：买入 ETF，并将继续增持', 0.88],
    ['2024.02.06', '中央汇金：扩大 ETF 增持范围', 0.94],
    ['2025.04.07', '中央汇金：发挥类平准基金作用', 1.0],
  ]

  const body = `
    <!-- Warm red ambient glow behind phone -->
    <div class="abs" style="left:-140px;top:-160px;width:1100px;height:1100px;background:radial-gradient(circle,rgba(229,56,59,0.22) 0%,rgba(229,56,59,0) 62%)"></div>

    <!-- Phone cleanly stops at y=920, zero contact with bottom subtitle -->
    <div class="phone" style="left:140px;top:46px;width:524px;height:874px">
      <div class="screen"><div class="island"></div>${phoneInner}</div>
    </div>

    <!-- Right Editorial Stage -->
    <div class="abs" style="left:756px;top:64px;width:1030px">
      <div style="font-size:36px;font-weight:800;color:#9BA6B8">
        泡了 <span class="green" style="font-size:44px;font-weight:900">${underwaterDays}</span> 天绿，终于等到这一根
      </div>
      <div class="red" style="margin-top:8px;font-size:158px;font-weight:900;line-height:1.02;letter-spacing:-5px">
        才刚翻红
      </div>

      <div style="margin-top:46px;font-size:30px;font-weight:800;color:#CBD5E1">
        前三年也是同套路——买的时候，连弹推送：
      </div>

      <div style="margin-top:20px;display:flex;flex-direction:column;gap:16px;width:960px">
        ${pushes.map(([dt, text, op]) => `
          <div style="padding:18px 26px;border-radius:22px;background:rgba(244,246,249,${op});color:#0F172A;box-shadow:0 12px 28px rgba(0,0,0,0.34);border-left:7px solid #E5383B;display:flex;justify-content:space-between;align-items:center">
            <div>
              <div style="font-size:22px;color:#475569;font-weight:700"><b style="color:#E5383B">●</b> 公告推送</div>
              <div style="margin-top:4px;font-size:30px;font-weight:900;color:#0F172A">${text}</div>
            </div>
            <div class="mono" style="font-size:24px;font-weight:800;color:#64748B;white-space:nowrap">${dt}</div>
          </div>`).join('')}

        <!-- Signature Quiet Sell Card -->
        <div style="margin-top:6px;padding:20px 28px;border-radius:22px;background:rgba(255,255,255,0.04);border:2.5px dashed rgba(148,163,184,0.58);display:flex;justify-content:space-between;align-items:center">
          <div style="font-size:30px;font-weight:900;color:#E2E8F0">
            卖的时候（2026 上半年）：<span class="gold">0 条推送</span>
          </div>
          <div style="font-size:26px;font-weight:800;color:#94A3B8">隐身抽走 1.5 万亿</div>
        </div>
      </div>
    </div>

    <div class="sub-wrap"><div class="sub-bar">一根大阳线收盘<span class="gold">站上成本线</span>，这批仓位才刚翻红。</div></div>
  `
  return page(body)
}

// ---------- Pure-C Data Frame (Act III: REAL 510300.SH qfq Dual-Phone PnL Calendar) ----------
function calendarGrid(dailyPnl) {
  const byDate = new Map(dailyPnl)
  const months = ['2023-11', '2023-12', '2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', '2024-07', '2024-08', '2024-09', '2024-10']
  return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:13px 12px;padding:0 18px">${months.map(m => {
    const [yy, mm] = m.split('-').map(Number)
    const first = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay()
    const days = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
    const cells = []
    for (let i = 0; i < (first + 6) % 7; i++) cells.push('<span class="cell empty"></span>')
    for (let dd = 1; dd <= days; dd++) {
      const v = byDate.get(`${m}-${String(dd).padStart(2, '0')}`)
      const cls = v === undefined ? 'off' : v < 0 ? 'neg' : 'pos'
      cells.push(`<span class="cell ${cls}"></span>`)
    }
    return `<div><div class="mono" style="font-size:18px;color:#64748B;font-weight:800;margin-bottom:4px">${yy % 100}.${String(mm).padStart(2, '0')}</div><div class="cgrid">${cells.join('')}</div></div>`
  }).join('')}</div>`
}

function pureCData() {
  const buildPhone = (bt, title, badge, badgeBg, badgeCol) => `
    <div class="status"><span>09:30</span><span>5G ▮▮▮</span></div>
    <div style="padding:4px 24px 0;display:flex;justify-content:space-between;align-items:center">
      <span style="font-size:26px;font-weight:900;color:#11161E">收益日历</span>
      <span style="font-size:19px;font-weight:800;padding:3px 12px;border-radius:8px;background:${badgeBg};color:${badgeCol}">${badge}</span>
    </div>
    <div style="margin:10px 16px;padding:16px 20px;border-radius:20px;background:#FFFFFF;box-shadow:0 4px 14px rgba(15,23,42,0.06)">
      <div style="font-size:20px;color:#475569;font-weight:700">${title}</div>
      <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:8px">
        <div class="dn" style="font-size:52px;font-weight:900;line-height:1">${fmt(bt.worstPnlYuan)}<span style="font-size:24px"> 元</span></div>
        <div style="text-align:right">
          <div style="font-size:19px;color:#64748B;font-weight:700">最深浮亏</div>
          <div class="mono" style="font-size:18px;color:#94A3B8">${bt.worstDate.replaceAll('-', '.')}</div>
        </div>
      </div>
    </div>
    <div style="margin:0 16px;padding:14px 0 12px;border-radius:20px;background:#FFFFFF;box-shadow:0 4px 14px rgba(15,23,42,0.05)">
      ${calendarGrid(bt.dailyPnl)}
      <div style="padding:11px 20px 0;display:flex;justify-content:space-between;font-size:19px;color:#64748B;font-weight:700">
        <span><b class="dn">■</b> 账户浮亏　<b class="up">■</b> 账户浮盈</span>
        <span class="mono">首年 12 个月</span>
      </div>
    </div>
  `

  const extra = `
    .cgrid{display:grid;grid-template-columns:repeat(7,14px);gap:3px}
    .cell{display:block;width:14px;height:14px;border-radius:3px}
    .cell.empty{background:transparent}
    .cell.off{background:#EDF1F5}
    .cell.neg{background:#129A61}
    .cell.pos{background:#E5383B}
  `

  const body = `
    <div class="phone" style="left:80px;top:46px;width:484px;height:874px">
      <div class="screen"><div class="island"></div>${buildPhone(btA, '23.10.24 一次买 10 万', '方案 A · 打满', '#E2F7EE', '#0F7A4D')}</div>
    </div>
    <div class="phone" style="left:602px;top:46px;width:484px;height:874px">
      <div class="screen"><div class="island"></div>${buildPhone(btB, '3万 + 3万 + 4万 随公告分批买', '方案 B · 分仓', '#FEECEE', '#C82333')}</div>
    </div>

    <!-- Right Clean Conclusion Panel -->
    <div class="abs" style="left:1150px;top:56px;width:694px">
      <div class="mono" style="font-size:26px;color:#F5C85B;letter-spacing:1px">华泰柏瑞沪深300ETF (510300.SH) · 10 万实算</div>
      <div style="margin-top:10px;font-size:62px;font-weight:900;line-height:1.12;letter-spacing:-1px">
        同样 10 万跟着买，<br/><span class="green">绿的日子</span>差多少？
      </div>

      <!-- ① Buy Method Contrast -->
      <div style="margin-top:30px;padding:24px 28px;border-radius:22px;background:rgba(255,255,255,0.05);border:1.5px solid rgba(34,197,126,0.38)">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:26px;color:#9BA6B8;font-weight:800">
          <span>① 买法决定扛不扛得住</span>
          <span class="green">最深浮亏少 ${lossCutPct}%</span>
        </div>
        <div style="display:flex;gap:30px;margin-top:18px;align-items:flex-end">
          <div style="flex:1">
            <div style="font-size:26px;color:#94A3B8;font-weight:700">一把打满</div>
            <div class="green" style="font-size:92px;font-weight:900;line-height:1">${btA.underwaterDays}<span style="font-size:32px"> 天</span></div>
            <div style="font-size:24px;color:#94A3B8;margin-top:6px">最长连绿 ${btA.maxConsecUnderwaterDays} 个交易日</div>
          </div>
          <div style="width:2px;height:132px;background:rgba(255,255,255,0.12)"></div>
          <div style="flex:1">
            <div style="font-size:26px;color:#94A3B8;font-weight:700">分三笔买</div>
            <div style="font-size:92px;font-weight:900;line-height:1;color:#86EFAC">${btB.underwaterDays}<span style="font-size:32px"> 天</span></div>
            <div style="font-size:24px;color:#94A3B8;margin-top:6px">仍要连绿 ${btB.maxConsecUnderwaterDays} 个交易日</div>
          </div>
        </div>
      </div>

      <!-- ② Sell Method Contrast -->
      <div style="margin-top:20px;padding:24px 28px;border-radius:22px;background:rgba(255,255,255,0.05);border:1.5px solid rgba(255,77,79,0.38)">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:26px;color:#9BA6B8;font-weight:800">
          <span>② 卖法决定最后赚多少</span>
          <span style="color:#CBD5E1">漏卖少赚 ¥${fmt(lostProfitYuan)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:16px">
          <div>
            <div style="font-size:24px;color:#94A3B8;font-weight:700">26.01 / 06 跟着卖（32个月）</div>
            <div class="red" style="font-size:58px;font-weight:900;margin-top:4px">¥${fmt(btB.endValYuan)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:24px;color:#94A3B8;font-weight:700">漏卖死拿到 26.12</div>
            <div style="font-size:58px;font-weight:900;color:#CBD5E1;margin-top:4px">¥${fmt(btBHold.endValYuan)}</div>
          </div>
        </div>
      </div>

      <div style="margin-top:16px;font-size:24px;color:#8392A5;font-weight:600">
        口径：510300.SH 前复权含分红、不含佣金 · 截至 2026-12-01（不构成投资建议）
      </div>
    </div>

    <div class="sub-wrap"><div class="sub-bar">哪怕最稳的分仓法，前期也要对着<span class="green">一片绿</span>连熬五十天。</div></div>
  `
  return page(body, extra)
}

async function renderOne(slug, html, w = W, h = H) {
  const htmlPath = path.join(OUT_DIR, `${slug}.html`)
  const pngPath = path.join(OUT_DIR, `${slug}.png`)
  await fs.writeFile(htmlPath, html, 'utf8')
  await run(EDGE, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--window-size=${w},${h}`,
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    '--virtual-time-budget=2000',
    `--screenshot=${pngPath}`,
    pathToFileURL(htmlPath).href,
  ])
  const stat = await fs.stat(pngPath)
  console.log(`${slug}.png (${stat.size} bytes) -> ${pngPath}`)
  return pngPath
}

await fs.mkdir(OUT_DIR, { recursive: true })
// Clean up rejected CA fusion drafts if present
for (const old of ['CA-1-hero.html', 'CA-1-hero.png', 'CA-2-history.html', 'CA-2-history.png', 'CA-3-calendar.html', 'CA-3-calendar.png']) {
  await fs.rm(path.join(OUT_DIR, old), { force: true })
}
await fs.rm(path.join(ROOT, 'scripts', 'render-v3-fusion-frames.mjs'), { force: true })

const p1 = await renderOne('pure-C-hero', pureCHero())
const p2 = await renderOne('pure-C-data', pureCData())

// Side-by-side contact sheet for fast visual sign-off
const csHtml = `<!doctype html><html><body style="margin:0;background:#0B0D11;padding:24px;font-family:'Noto Sans SC',sans-serif;color:#F8FAFC">
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">
    <div><div style="font-size:24px;font-weight:800;margin-bottom:10px;color:#F5C85B">纯 C 定稿首帧 ① · 第一幕「11-27 才刚翻红」</div><img src="${pathToFileURL(p1).href}" style="width:100%;display:block;border:2px solid #2A303C"/></div>
    <div><div style="font-size:24px;font-weight:800;margin-bottom:10px;color:#22C57E">纯 C 定稿数据帧 ② · 第三幕「10万 510300.SH 双手机收益日历」</div><img src="${pathToFileURL(p2).href}" style="width:100%;display:block;border:2px solid #2A303C"/></div>
  </div>
</body></html>`
await renderOne('contact-sheet-pure-C', csHtml, 1920, 620)
