import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'
import { buildFullSchedule } from '../src/lib/fullTimeline'
import { webpackOverride } from '../webpack-override'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.resolve(ROOT, '../out/qa-full/v4-preview')

async function main() {
  await fs.mkdir(OUT, { recursive: true })
  const { cues } = buildFullSchedule()

  const localHeadless = [
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1255', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'chromium_headless_shell-1208', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  const browserExecutable =
    (await Promise.all(localHeadless.map(async f => ((await fs.access(f).then(() => true, () => false)) ? f : null)))).find(Boolean) ??
    undefined
  const shotBin = browserExecutable ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, 'src/index.ts'),
    publicDir: path.join(ROOT, 'public'),
    webpackOverride,
  })
  const browser = await openBrowser('chrome', browserExecutable ? { browserExecutable } : {})
  try {
    const comp = await selectComposition({ serveUrl, id: 'FullVideo', puppeteerInstance: browser })
    const targets: [string, string, number][] = [
      ['01_act2_buy', '第二幕 · 明牌买（手机内沪深300+持仓面积）', cues.fPeak153T + 16],
      ['02_act2_sell', '第二幕 · 隐身卖（高位背离+跌穿底仓线）', cues.fPierceBase + 16],
      ['03_act3_underwater', '第三幕 · 首年实时盈亏曲线（打满 vs 月定投5千）', cues.fTranches77 + 16],
      ['04_act3_fullcycle', '第三幕 · 3年实时曲线 + 漏卖死拿分叉', cues.fHold3Years + 14],
    ]
    const files: string[] = []
    for (const [slug, , frame] of targets) {
      const outPng = path.join(OUT, `${slug}.png`)
      await renderStill({ composition: comp, serveUrl, frame, output: outPng, puppeteerInstance: browser })
      console.log(`Rendered ${outPng}`)
      files.push(outPng)
    }

    const html = `<!doctype html><html><body style="margin:0;background:#0B0D11;padding:20px;font-family:'Noto Sans SC',sans-serif;color:#F8FAFC">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        ${targets
          .map(
            ([, title], i) =>
              `<div><div style="font-size:24px;font-weight:800;margin-bottom:8px;color:#F5C85B">${title}</div><img src="${pathToFileURL(files[i]).href}" style="width:100%;display:block;border:2px solid #2A303C"/></div>`,
          )
          .join('')}
      </div>
    </body></html>`
    const htmlPath = path.join(OUT, 'contact-sheet-v4.html')
    const sheetPng = path.join(OUT, 'contact-sheet-v4.png')
    await fs.writeFile(htmlPath, html, 'utf8')
    await run(shotBin, ['--headless', '--disable-gpu', '--hide-scrollbars', '--window-size=1920,1180', `--screenshot=${sheetPng}`, pathToFileURL(htmlPath).href])
    console.log(`Rendered contact sheet -> ${sheetPng}`)
  } finally {
    await browser.close({ silent: false })
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
