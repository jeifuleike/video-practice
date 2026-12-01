import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT_DIR = path.join(ROOT, 'out', 'first-frames')
const PLATES_DIR = path.join(OUT_DIR, '3d-plates')

const plateUrl = name => pathToFileURL(path.join(PLATES_DIR, name)).href

const SHARED_RESET = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px; height: 1080px; overflow: hidden; position: relative;
    font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
    font-variant-numeric: tabular-nums;
    -webkit-font-smoothing: antialiased;
  }
  .plate {
    position: absolute; inset: 0; width: 1920px; height: 1080px;
    object-fit: cover; display: block;
  }
`

function styleEHtml() {
  const bg = plateUrl('plate-E.png')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    ${SHARED_RESET}
    body { background: #121620; color: #F8FAFC; }
    .scrim-top {
      position: absolute; inset: 0; pointer-events: none;
      background:
        radial-gradient(ellipse at 22% 18%, rgba(11,15,24,0.72), transparent 55%),
        linear-gradient(180deg, rgba(11,15,24,0.52) 0%, transparent 28%, transparent 82%, rgba(10,13,21,0.82) 100%);
    }
    .hero-block {
      position: absolute; left: 72px; top: 46px; width: 1080px; z-index: 12;
    }
    .tag-row { display: flex; align-items: center; gap: 14px; }
    .tag-id {
      background: #E11D48; color: #FFFFFF; font-size: 18px; font-weight: 900;
      padding: 6px 16px; border-radius: 5px; letter-spacing: 1px;
    }
    .tag-name {
      font-size: 19px; font-weight: 700; color: #CBD5E1; letter-spacing: 0.8px;
      background: rgba(18,22,32,0.72); border: 1px solid rgba(255,255,255,0.14);
      padding: 5px 16px; border-radius: 5px;
    }
    .title {
      margin-top: 14px; font-size: 50px; font-weight: 900; line-height: 1.1; white-space: nowrap;
      color: #F8F4EC; letter-spacing: -0.5px;
      text-shadow: 0 6px 26px rgba(0,0,0,0.65);
    }
    .title em { font-style: normal; color: #FB7185; }
    .sub {
      margin-top: 8px; font-size: 21px; font-weight: 600; color: #CBD5E1;
      text-shadow: 0 3px 14px rgba(0,0,0,0.75);
    }

    .kpi-strip {
      margin-top: 18px; display: inline-flex; align-items: stretch; gap: 26px;
      background: rgba(15,19,29,0.74); border: 1px solid rgba(245,158,11,0.34);
      border-radius: 12px; padding: 16px 26px;
      backdrop-filter: blur(10px);
      box-shadow: 0 18px 44px rgba(0,0,0,0.48);
    }
    .kpi-main { display: flex; flex-direction: column; justify-content: center; padding-right: 26px; border-right: 1px solid rgba(255,255,255,0.14); }
    .kpi-label { font-size: 18px; font-weight: 700; color: #FCD34D; letter-spacing: 0.6px; }
    .kpi-big {
      font-size: 100px; font-weight: 900; line-height: 0.96; margin-top: 4px;
      background: linear-gradient(180deg, #FFFBEB 0%, #FCD34D 52%, #F59E0B 100%);
      -webkit-background-clip: text; color: transparent;
      filter: drop-shadow(0 6px 18px rgba(245,158,11,0.3));
    }
    .kpi-big span { font-size: 58px; margin-left: 2px; }
    .kpi-rows { display: flex; flex-direction: column; justify-content: center; gap: 9px; }
    .kr { display: flex; align-items: baseline; gap: 14px; font-size: 19px; color: #E2E8F0; }
    .kr-k { color: #94A3B8; font-weight: 700; min-width: 146px; }
    .kr-v { font-weight: 900; font-size: 24px; color: #FEF3C7; }
    .kr-v.muted { color: #5EEAD4; }
    .kr-s { font-size: 17px; color: #94A3B8; }

    .overlay-svg { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 10; pointer-events: none; }
    .pin {
      position: absolute; z-index: 12; border-radius: 7px; padding: 8px 15px;
      font-weight: 800; line-height: 1.28; white-space: nowrap;
      box-shadow: 0 10px 26px rgba(0,0,0,0.52);
    }
    .pin-buy {
      background: rgba(18,22,32,0.88); border: 1.5px solid #FB7185; color: #FFE4E6; font-size: 18px;
    }
    .pin-buy strong { color: #FB7185; margin-right: 6px; }
    .pin-sell {
      background: rgba(12,26,28,0.9); border: 1.5px solid #2DD4BF; color: #CCFBF1; font-size: 18px;
    }
    .pin-sell strong { color: #2DD4BF; }
    .pin-mega {
      background: linear-gradient(135deg, rgba(225,29,72,0.94), rgba(159,18,57,0.94));
      border: 1.5px solid #FDA4AF; color: #FFFFFF; padding: 11px 18px;
    }
    .pin-mega .pm-top { font-size: 23px; font-weight: 900; }
    .pin-mega .pm-sub { font-size: 16px; color: #FFE4E6; font-weight: 700; margin-top: 2px; }
    .pin-gold {
      background: rgba(24,20,14,0.9); border: 1.5px solid #F59E0B; color: #FEF3C7; font-size: 19px;
      padding: 9px 17px;
    }
    .pin-gold strong { color: #FBBF24; }

    .subtitle {
      position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 20;
      background: rgba(12,16,24,0.92); border: 1.5px solid rgba(245,158,11,0.72);
      border-radius: 8px; padding: 13px 34px; font-size: 34px; font-weight: 900; color: #F8FAFC;
      white-space: nowrap; box-shadow: 0 12px 30px rgba(0,0,0,0.65);
    }
    .subtitle .hot { color: #FB7185; }
    .subtitle .gold { color: #FBBF24; }
  </style></head><body>
    <img class="plate" src="${bg}" alt="E" />
    <div class="scrim-top"></div>

    <svg class="overlay-svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <line x1="290" y1="628" x2="290" y2="716" stroke="#FB7185" stroke-width="2" stroke-dasharray="4,3" />
      <circle cx="290" cy="718" r="5" fill="#FB7185" stroke="#121620" stroke-width="2" />
      <line x1="588" y1="540" x2="588" y2="628" stroke="#FB7185" stroke-width="2" stroke-dasharray="4,3" />
      <circle cx="588" cy="630" r="5" fill="#FB7185" stroke="#121620" stroke-width="2" />
      <line x1="885" y1="482" x2="885" y2="548" stroke="#FB7185" stroke-width="2" stroke-dasharray="4,3" />
      <circle cx="885" cy="550" r="5" fill="#FB7185" stroke="#121620" stroke-width="2" />
      <polyline points="1296,216 1296,434" fill="none" stroke="#2DD4BF" stroke-width="2.2" stroke-dasharray="4,3" />
      <circle cx="1296" cy="436" r="5.5" fill="#2DD4BF" stroke="#121620" stroke-width="2" />
      <line x1="1584" y1="234" x2="1662" y2="234" stroke="#FDA4AF" stroke-width="2.4" />
      <circle cx="1666" cy="234" r="6" fill="#FB7185" stroke="#FFFFFF" stroke-width="2" />
      <line x1="1685" y1="775" x2="1685" y2="852" stroke="#F59E0B" stroke-width="2.2" />
      <circle cx="1685" cy="772" r="5.5" fill="#FBBF24" stroke="#121620" stroke-width="2" />
    </svg>

    <div class="hero-block">
      <div class="tag-row">
        <div class="tag-id">方案 E</div>
        <div class="tag-name">3D 微缩金融沙盘 · 立体 K 线地貌</div>
      </div>
      <div class="title">11-27 放量巨阳 <em>+4.17%</em> · 三年买卖实算</div>
      <div class="sub">三次低谷亮灯明牌进场，山顶磨砂滑道零公告抽身，近两月水下再砸 8,000 亿</div>
      <div class="kpi-strip">
        <div class="kpi-main">
          <div class="kpi-label">跟买跟卖 · 实算年化</div>
          <div class="kpi-big">20<span>%</span></div>
        </div>
        <div class="kpi-rows">
          <div class="kr"><span class="kr-k">01-19 全退实算</span><span class="kr-v">20.13%</span><span class="kr-s">3万 → 40,929 元</span></div>
          <div class="kr"><span class="kr-k">分两批卖出实算</span><span class="kr-v">19.09%</span><span class="kr-s">3万 → 41,996 元</span></div>
          <div class="kr"><span class="kr-k">漏卖死拿 12-01</span><span class="kr-v muted">6.74%</span><span class="kr-s">硬吃高点回撤 -22.95%</span></div>
        </div>
      </div>
    </div>

    <div class="pin pin-buy" style="left: 162px; top: 582px;"><strong>买1</strong>23.10 开盘 3482</div>
    <div class="pin pin-buy" style="left: 460px; top: 494px;"><strong>买2</strong>24.02 收盘 3312</div>
    <div class="pin pin-buy" style="left: 780px; top: 438px;"><strong>买3</strong>25.04 开盘 3598</div>
    <div class="pin pin-sell" style="left: 1094px; top: 146px;">
      <strong>隐身双卖</strong> · 零公告抽走 1.5 万亿<br/>
      <span style="font-size:15px;color:#99F6E4;font-weight:600;">26.01 (4707) → 26.06 (4979)</span>
    </div>
    <div class="pin pin-mega" style="left: 1326px; top: 192px;">
      <div class="pm-top">11-27 巨阳 +4.17%</div>
      <div class="pm-sub">收 4063.06 · 午后半小时 300 亿 (3.6×)</div>
    </div>
    <div class="pin pin-gold" style="left: 1528px; top: 852px;">
      10–11月护盘 <strong>超 8,000 亿</strong>
    </div>

    <div class="subtitle">11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</div>
  </body></html>`
}

function styleFHtml() {
  const bg = plateUrl('plate-F.png')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    ${SHARED_RESET}
    body { background: #F5EDE1; color: #261B15; }
    .badge-top {
      position: absolute; right: 56px; top: 38px; z-index: 15;
      display: inline-flex; align-items: center; gap: 10px;
      background: #FFFFFF; border: 3px solid #2A1E17; border-radius: 999px;
      padding: 8px 22px 8px 10px; box-shadow: 0 6px 0 #2A1E17;
    }
    .b-pill {
      background: #EF4444; color: #FFFFFF; font-size: 18px; font-weight: 900;
      padding: 4px 14px; border-radius: 999px;
    }
    .b-txt { font-size: 19px; font-weight: 800; color: #2A1E17; }

    .sky-stage {
      position: absolute; left: 860px; top: 72px; width: 996px; z-index: 12;
    }
    .kicker-chip {
      display: inline-flex; align-items: center; gap: 10px;
      background: #FFF7ED; border: 3px solid #EA580C; color: #9A3412;
      padding: 7px 20px; border-radius: 999px; font-size: 21px; font-weight: 900;
      box-shadow: 0 5px 0 rgba(234,88,12,0.22);
      transform: rotate(-1deg);
    }
    .kicker-chip span { color: #DC2626; }

    .hero-row {
      margin-top: 16px; display: flex; align-items: flex-end; gap: 22px;
    }
    .hero-title {
      font-size: 62px; font-weight: 900; line-height: 1.08; color: #261B15;
      text-shadow: 0 3px 0 #FFFFFF, 0 8px 20px rgba(82,48,20,0.12);
    }
    .hero-num {
      font-size: 146px; font-weight: 900; line-height: 0.86; letter-spacing: -3px;
      color: #EF4444;
      -webkit-text-stroke: 7px #FFFFFF; paint-order: stroke fill;
      filter: drop-shadow(0 8px 0 #991B1B) drop-shadow(0 16px 26px rgba(153,27,27,0.28));
      transform: rotate(-2deg);
    }
    .hero-num small { font-size: 76px; }

    .tile-row {
      margin-top: 16px; display: grid; grid-template-columns: 1.15fr 1fr; gap: 18px;
      max-width: 920px;
    }
    .clay-tile {
      background: #FFFFFF; border: 3px solid #2A1E17; border-radius: 18px;
      padding: 16px 22px; box-shadow: 0 8px 0 #E5D5C0, 0 14px 26px rgba(68,42,20,0.12);
    }
    .clay-tile.warn { background: #FFFDF8; border-color: #0F766E; box-shadow: 0 8px 0 #99F6E4, 0 14px 26px rgba(15,118,110,0.12); }
    .ct-k { font-size: 18px; font-weight: 800; color: #7C5A43; }
    .clay-tile.warn .ct-k { color: #0F766E; }
    .ct-v { margin-top: 4px; font-size: 27px; font-weight: 900; color: #1F1510; }
    .ct-v em { font-style: normal; color: #DC2626; }
    .clay-tile.warn .ct-v em { color: #0F766E; }
    .ct-s { margin-top: 4px; font-size: 17px; font-weight: 700; color: #6B5746; }

    .overlay-svg { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 10; pointer-events: none; }
    .sticker-pin {
      position: absolute; z-index: 13; border-radius: 14px; padding: 8px 16px;
      font-weight: 900; white-space: nowrap;
      border: 2.5px solid #2A1E17; box-shadow: 0 5px 0 rgba(42,30,23,0.22);
    }
    .sp-red { background: #EF4444; color: #FFFFFF; font-size: 20px; transform: rotate(2deg); }
    .sp-teal { background: #CCFBF1; border-color: #0F766E; color: #115E59; font-size: 18px; transform: rotate(-1.5deg); }
    .sp-gold { background: #FEF3C7; border-color: #B45309; color: #78350F; font-size: 18px; }

    .subtitle {
      position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 20;
      background: #261B15; border: 3px solid #FBBF24; border-radius: 999px;
      padding: 13px 38px; font-size: 34px; font-weight: 900; color: #FFFBF5;
      white-space: nowrap; box-shadow: 0 10px 26px rgba(38,27,21,0.45);
    }
    .subtitle .hot { color: #FCA5A5; }
    .subtitle .gold { color: #FDE047; }
  </style></head><body>
    <img class="plate" src="${bg}" alt="F" />

    <div class="badge-top">
      <div class="b-pill">方案 F</div>
      <div class="b-txt">3D 黏土盲盒剧场 · 故事化角色演绎</div>
    </div>

    <svg class="overlay-svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <line x1="946" y1="478" x2="878" y2="492" stroke="#EF4444" stroke-width="3" stroke-linecap="round" />
      <circle cx="876" cy="493" r="6" fill="#EF4444" stroke="#FFFFFF" stroke-width="2.5" />
      <line x1="1256" y1="600" x2="1282" y2="646" stroke="#0F766E" stroke-width="2.6" stroke-dasharray="5,4" />
      <circle cx="1284" cy="648" r="5.5" fill="#0F766E" stroke="#FFFFFF" stroke-width="2" />
    </svg>

    <div class="sky-stage">
      <div class="kicker-chip">11-27 放量巨阳 <span>+4.17%</span> · 两月狂砸 <span>8,000 亿</span>护盘</div>
      <div class="hero-row">
        <div class="hero-title">跟着三买二卖<br/>实算年化高达</div>
        <div class="hero-num">20<small>%</small></div>
      </div>
      <div class="tile-row">
        <div class="clay-tile">
          <div class="ct-k">前三年跟买跟卖真账（本金 3 万）</div>
          <div class="ct-v">全退 <em>20.13%</em> · 两卖 <em>19.09%</em></div>
          <div class="ct-s">分别滚成 40,929 元 / 41,996 元</div>
        </div>
        <div class="clay-tile warn">
          <div class="ct-k">漏看隐身卖点 · 死拿到 12-01</div>
          <div class="ct-v">年化掉回 <em>6.74%</em></div>
          <div class="ct-s">高点硬吃 -22.95% 大回撤</div>
        </div>
      </div>
    </div>

    <div class="sticker-pin sp-red" style="left: 940px; top: 452px;">11-27 巨阳 +4.17% · 午后 300 亿</div>
    <div class="sticker-pin sp-teal" style="left: 1092px; top: 554px;">隐身卖脚印 · 半年抽走 1.5 万亿</div>
    <div class="sticker-pin sp-gold" style="left: 48px; top: 962px;">三次明牌买 · 3482 / 3312 / 3598</div>

    <div class="subtitle">11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</div>
  </body></html>`
}

function styleGHtml() {
  const bg = plateUrl('plate-G.png')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    ${SHARED_RESET}
    body { background: #070A10; color: #F8FAFC; }
    .scrim {
      position: absolute; inset: 0; pointer-events: none;
      background:
        linear-gradient(90deg, rgba(6,8,14,0.68) 0%, transparent 42%, transparent 62%, rgba(6,8,14,0.82) 100%),
        linear-gradient(180deg, rgba(5,7,12,0.58) 0%, transparent 26%, transparent 78%, rgba(5,7,12,0.72) 100%);
    }
    .lb-top, .lb-bot {
      position: absolute; left: 0; right: 0; background: #030408; z-index: 25;
      display: flex; align-items: center;
    }
    .lb-top {
      top: 0; height: 50px; justify-content: space-between; padding: 0 58px;
      border-bottom: 1px solid rgba(212,163,89,0.24);
    }
    .lb-bot {
      bottom: 0; height: 88px; justify-content: center;
      border-top: 1px solid rgba(212,163,89,0.24);
    }
    .lb-tag { font-size: 17px; font-weight: 800; color: #E2B978; letter-spacing: 2px; }
    .lb-meta { font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 15px; color: #94A3B8; letter-spacing: 1.5px; }

    .left-title {
      position: absolute; left: 68px; top: 86px; width: 700px; z-index: 15;
    }
    .lt-kicker {
      font-size: 18px; font-weight: 800; color: #E2B978; letter-spacing: 2.5px;
      padding-left: 14px; border-left: 3px solid #F43F5E;
    }
    .lt-h1 {
      margin-top: 14px; font-size: 58px; font-weight: 900; line-height: 1.14;
      color: #F8FAFC; letter-spacing: 1px;
      text-shadow: 0 8px 30px rgba(0,0,0,0.85);
    }
    .lt-h1 em {
      font-style: normal; color: #FB7185;
      text-shadow: 0 0 28px rgba(244,63,94,0.62);
    }
    .lt-sub {
      margin-top: 12px; font-size: 21px; font-weight: 600; color: #CBD5E1;
      text-shadow: 0 4px 18px rgba(0,0,0,0.9);
    }

    .right-hero {
      position: absolute; right: 70px; top: 104px; width: 520px; z-index: 15;
      text-align: right;
    }
    .rh-kicker { font-size: 20px; font-weight: 800; color: #E2B978; letter-spacing: 2px; }
    .rh-num {
      margin-top: 4px; font-size: 164px; font-weight: 900; line-height: 0.94;
      background: linear-gradient(180deg, #FFFDF5 0%, #F5D598 48%, #C88A32 100%);
      -webkit-background-clip: text; color: transparent;
      filter: drop-shadow(0 10px 32px rgba(212,163,89,0.34));
    }
    .rh-num span { font-size: 84px; margin-left: 4px; }
    .rh-rule {
      margin: 18px 0 20px auto; width: 420px; height: 2px;
      background: linear-gradient(90deg, transparent, #D4A359 45%, #F43F5E 100%);
    }
    .rh-list { display: flex; flex-direction: column; gap: 14px; align-items: flex-end; }
    .rh-item {
      display: flex; align-items: baseline; justify-content: flex-end; gap: 16px;
      text-shadow: 0 4px 18px rgba(0,0,0,0.92);
    }
    .rh-lbl { font-size: 19px; font-weight: 700; color: #94A3B8; }
    .rh-val { font-size: 28px; font-weight: 900; color: #F8FAFC; }
    .rh-val.gold { color: #FCD34D; }
    .rh-val.cyan { color: #38BDF8; }
    .rh-val.rose { color: #FB7185; }
    .rh-note { font-size: 17px; color: #CBD5E1; font-weight: 600; }

    .overlay-svg { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 12; pointer-events: none; }
    .hud-pin {
      position: absolute; z-index: 15; padding: 8px 16px; border-radius: 4px;
      font-weight: 800; white-space: nowrap; backdrop-filter: blur(8px);
    }
    .hp-cyan {
      background: rgba(7,18,28,0.84); border: 1px solid rgba(56,189,248,0.68);
      color: #BAE6FD; font-size: 18px;
    }
    .hp-cyan strong { color: #38BDF8; }
    .hp-gold {
      background: rgba(20,14,7,0.86); border: 1px solid rgba(212,163,89,0.72);
      color: #FEF3C7; font-size: 19px;
    }
    .hp-gold strong { color: #FBBF24; }
    .hp-red {
      background: rgba(34,7,14,0.88); border: 1px solid rgba(244,63,94,0.82);
      color: #FFE4E6; font-size: 19px;
      box-shadow: 0 0 24px rgba(244,63,94,0.28);
    }
    .hp-red strong { color: #FB7185; }

    .subtitle {
      font-size: 35px; font-weight: 900; color: #FFFFFF; letter-spacing: 0.6px;
    }
    .subtitle .hot { color: #FB7185; }
    .subtitle .gold { color: #F5D598; }
  </style></head><body>
    <img class="plate" src="${bg}" alt="G" />
    <div class="scrim"></div>

    <div class="lb-top">
      <div class="lb-tag">方案 G · 暗黑 3D 电影金库</div>
      <div class="lb-meta">VAULT ARCHIVE // CSI 300 // 2023.10 — 2026.12.01</div>
    </div>

    <svg class="overlay-svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <polyline points="722,258 622,330" fill="none" stroke="#38BDF8" stroke-width="1.8" stroke-dasharray="4,3" />
      <circle cx="620" cy="332" r="5" fill="#38BDF8" />
      <line x1="1062" y1="816" x2="1062" y2="758" stroke="#FB7185" stroke-width="2" />
      <circle cx="1062" cy="756" r="5.5" fill="#FB7185" stroke="#FFFFFF" stroke-width="2" />
      <line x1="252" y1="620" x2="252" y2="668" stroke="#F5D598" stroke-width="1.8" />
      <circle cx="252" cy="670" r="5" fill="#FBBF24" />
    </svg>

    <div class="left-title">
      <div class="lt-kicker">国家队三年真账 · 11-27 巨阳亮牌</div>
      <div class="lt-h1">放量暴涨 <em>+4.17%</em><br/>看清买点与隐身撤退</div>
      <div class="lt-sub">三次明牌进场 · 3482 / 3312 / 3598</div>
    </div>

    <div class="right-hero">
      <div class="rh-kicker">跟着三买二卖 · 实算综合年化</div>
      <div class="rh-num">20<span>%</span></div>
      <div class="rh-rule"></div>
      <div class="rh-list">
        <div class="rh-item"><span class="rh-lbl">01-19 全退</span><span class="rh-val gold">20.13%</span><span class="rh-note">3万 → 40,929 元</span></div>
        <div class="rh-item"><span class="rh-lbl">分两批卖出</span><span class="rh-val gold">19.09%</span><span class="rh-note">3万 → 41,996 元</span></div>
        <div class="rh-item"><span class="rh-lbl">漏卖死拿 12-01</span><span class="rh-val cyan">6.74%</span><span class="rh-note">收益缩水超六成</span></div>
        <div class="rh-item"><span class="rh-lbl">高点最大回撤</span><span class="rh-val rose">-22.95%</span><span class="rh-note">5059 → 3898 点</span></div>
      </div>
    </div>

    <div class="hud-pin hp-cyan" style="left: 618px; top: 214px;"><strong>隐身双卖底座</strong> · 半年抽走 1.5 万亿</div>
    <div class="hud-pin hp-gold" style="left: 68px; top: 574px;">10–11月水下护盘 <strong>超 8,000 亿</strong></div>
    <div class="hud-pin hp-red" style="left: 882px; top: 816px;"><strong>11-27 巨阳 +4.17%</strong> · 午后半小时 300 亿 (3.6×)</div>

    <div class="lb-bot">
      <div class="subtitle">11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</div>
    </div>
  </body></html>`
}

function styleHHtml() {
  const bg = plateUrl('plate-H.png')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    ${SHARED_RESET}
    body { background: #11141B; color: #F8FAFC; }
    .scrim {
      position: absolute; inset: 0; pointer-events: none;
      background:
        linear-gradient(180deg, rgba(12,15,21,0.7) 0%, transparent 28%, transparent 82%, rgba(10,12,18,0.88) 100%);
    }
    .spec-head {
      position: absolute; left: 68px; top: 38px; width: 1020px; z-index: 15;
    }
    .sh-bar { display: flex; align-items: center; gap: 14px; }
    .sh-chip {
      background: #FF4D2E; color: #FFFFFF; font-size: 18px; font-weight: 900;
      padding: 5px 15px; border-radius: 4px; letter-spacing: 1px;
    }
    .sh-code {
      font-family: 'Ubuntu Sans Mono', Consolas, monospace; font-size: 17px; font-weight: 700;
      color: #CBD5E1; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16);
      padding: 5px 14px; border-radius: 4px;
    }
    .sh-title {
      margin-top: 12px; font-size: 46px; font-weight: 900; line-height: 1.12; white-space: nowrap; color: #F8FAFC;
    }
    .sh-title em { font-style: normal; color: #FF6B4A; }
    .sh-metrics {
      margin-top: 14px; display: inline-flex; align-items: center; gap: 22px;
      background: rgba(18,22,30,0.84); border: 1px solid rgba(203,213,225,0.22);
      border-radius: 8px; padding: 10px 22px;
    }
    .sm-item { display: flex; align-items: baseline; gap: 10px; }
    .sm-k { font-size: 17px; font-weight: 700; color: #94A3B8; }
    .sm-v { font-size: 25px; font-weight: 900; color: #FBBF24; }
    .sm-v.cyan { color: #22D3EE; }
    .sm-v.red { color: #FF6B4A; }
    .sm-div { width: 1px; height: 24px; background: rgba(255,255,255,0.16); }

    .split-flap {
      position: absolute; left: 148px; top: 612px; width: 326px; height: 152px; z-index: 16;
      transform: perspective(900px) rotateX(15deg) rotateY(9deg) rotateZ(8.8deg) skewX(-10deg);
      transform-origin: center center;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      pointer-events: none;
    }
    .sf-top {
      font-size: 18px; font-weight: 800; color: #FBBF24; letter-spacing: 2px;
      text-transform: uppercase; opacity: 0.92; margin-bottom: -2px;
    }
    .sf-num {
      font-size: 106px; font-weight: 900; line-height: 0.92; color: #F8FAFC;
      letter-spacing: -2px;
      text-shadow: 0 2px 0 rgba(0,0,0,0.9), 0 0 18px rgba(251,191,36,0.28);
    }
    .sf-num span { font-size: 56px; color: #FF6B4A; }
    .sf-seam {
      position: absolute; left: 8px; right: 8px; top: 53%; height: 3px;
      background: rgba(5,7,11,0.85); box-shadow: 0 1px 0 rgba(255,255,255,0.12);
    }

    .overlay-svg { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 14; pointer-events: none; }
    .hw-pin {
      position: absolute; z-index: 16; padding: 8px 15px; border-radius: 5px;
      font-weight: 800; white-space: nowrap;
      background: rgba(16,20,28,0.9); border: 1.5px solid rgba(203,213,225,0.32);
      color: #F1F5F9; font-size: 18px;
      box-shadow: 0 10px 26px rgba(0,0,0,0.55);
    }
    .hw-pin.orange { border-color: #FF4D2E; }
    .hw-pin.orange strong { color: #FF6B4A; }
    .hw-pin.cyan { border-color: #22D3EE; }
    .hw-pin.cyan strong { color: #22D3EE; }
    .hw-pin.amber { border-color: #F59E0B; }
    .hw-pin.amber strong { color: #FBBF24; }

    .subtitle {
      position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 25;
      background: rgba(15,18,25,0.94); border: 1.5px solid rgba(203,213,225,0.38);
      border-radius: 6px; padding: 13px 34px; font-size: 34px; font-weight: 900; color: #F8FAFC;
      white-space: nowrap; display: flex; align-items: center; gap: 16px;
      box-shadow: 0 12px 30px rgba(0,0,0,0.68);
    }
    .led-dot {
      width: 12px; height: 12px; border-radius: 50%; background: #FF4D2E;
      box-shadow: 0 0 12px #FF4D2E; flex-shrink: 0;
    }
    .subtitle .hot { color: #FF6B4A; }
    .subtitle .gold { color: #FBBF24; }
  </style></head><body>
    <img class="plate" src="${bg}" alt="H" />
    <div class="scrim"></div>

    <svg class="overlay-svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <line x1="1272" y1="142" x2="1386" y2="218" stroke="#FF6B4A" stroke-width="2.2" />
      <circle cx="1388" cy="220" r="5.5" fill="#FF4D2E" stroke="#FFFFFF" stroke-width="2" />
      <line x1="1615" y1="108" x2="1615" y2="176" stroke="#22D3EE" stroke-width="2" stroke-dasharray="4,3" />
      <circle cx="1615" cy="178" r="5" fill="#22D3EE" />
      <polyline points="1715,862 1762,730 1730,635" fill="none" stroke="#F59E0B" stroke-width="2.2" />
      <circle cx="1729" cy="633" r="5.5" fill="#FBBF24" stroke="#11141B" stroke-width="2" />
      <line x1="720" y1="862" x2="745" y2="782" stroke="#FF4D2E" stroke-width="2.2" />
      <circle cx="746" cy="780" r="5.5" fill="#FF4D2E" stroke="#FFFFFF" stroke-width="2" />
      <line x1="1146" y1="862" x2="1118" y2="808" stroke="#22D3EE" stroke-width="2.2" stroke-dasharray="4,3" />
      <circle cx="1117" cy="806" r="5.5" fill="#22D3EE" stroke="#11141B" stroke-width="2" />
    </svg>

    <div class="spec-head">
      <div class="sh-bar">
        <div class="sh-chip">方案 H</div>
        <div class="sh-code">3D 机械实体操盘台 // CSI 300 物理隐喻机台</div>
      </div>
      <div class="sh-title">11-27 巨阳冲顶 <em>+4.17%</em> · 三买二卖实算</div>
      <div class="sh-metrics">
        <div class="sm-item"><span class="sm-k">全退年化</span><span class="sm-v">20.13%</span></div>
        <div class="sm-div"></div>
        <div class="sm-item"><span class="sm-k">两卖年化</span><span class="sm-v">19.09%</span></div>
        <div class="sm-div"></div>
        <div class="sm-item"><span class="sm-k">死拿 12-01</span><span class="sm-v cyan">6.74%</span></div>
        <div class="sm-div"></div>
        <div class="sm-item"><span class="sm-k">最大回撤</span><span class="sm-v red">-22.95%</span></div>
      </div>
    </div>

    <div class="split-flap">
      <div class="sf-top">实算综合年化</div>
      <div class="sf-num">20<span>%</span></div>
      <div class="sf-seam"></div>
    </div>

    <div class="hw-pin orange" style="left: 980px; top: 96px;">
      <strong>11-27 巨阳 +4.17%</strong> · 午后 300 亿 (3.6×)
    </div>
    <div class="hw-pin cyan" style="left: 1478px; top: 56px;">
      H1 隐身抽空 <strong>-1.5 万亿</strong>
    </div>
    <div class="hw-pin amber" style="left: 1564px; top: 862px;">
      10–11月灌注 <strong>超 8,000 亿</strong>
    </div>
    <div class="hw-pin orange" style="left: 500px; top: 862px;">
      <strong>明牌三买红键</strong> · 3482 / 3312 / 3598
    </div>
    <div class="hw-pin cyan" style="left: 1020px; top: 862px;">
      <strong>隐身双卖暗开关</strong> · 4707 / 4979 零公告
    </div>

    <div class="subtitle">
      <span class="led-dot"></span>
      <span>11月27号放量巨阳暴涨 <span class="hot">4.17%</span>，跟着国家队三买二卖，年化高达 <span class="gold">20%</span>！</span>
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
  const specs = [
    ['style-E', styleEHtml()],
    ['style-F', styleFHtml()],
    ['style-G', styleGHtml()],
    ['style-H', styleHHtml()],
  ]
  for (const [slug, html] of specs) {
    await renderOne(slug, html)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
