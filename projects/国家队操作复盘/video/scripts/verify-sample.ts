import assert from 'node:assert/strict'
import { EVT_20231023, EVT_20240206, LAST_KNOWN_BAR, PRE_REVEAL_CSI300 } from '../src/data/sampleData'
import { cueTextFrame } from '../src/lib/captions'
import { FPS, timeSample } from '../src/lib/timeline'
import { sample45s } from '../src/script/sample45s'

assert.ok(PRE_REVEAL_CSI300.length >= 20, `expected >= 20 pre-reveal trading bars, got ${PRE_REVEAL_CSI300.length}`)
assert.ok(
  PRE_REVEAL_CSI300.every(b => b.date < '2024-02-06'),
  'SPOILER DETECTED: PRE_REVEAL_CSI300 contains data on or after 2024-02-06!',
)
assert.equal(LAST_KNOWN_BAR.date, '2024-02-05', `expected last known bar 2024-02-05, got ${LAST_KNOWN_BAR.date}`)
assert.ok(EVT_20231023.quote.includes('今日'), 'EVT_20231023 quote missing 今日')
assert.ok(EVT_20240206.quote.includes('近日'), 'EVT_20240206 quote missing 近日')

const timing = timeSample(sample45s)
const voicedCount = timing.scenes.flatMap(s => s.lines).filter(l => l.audio && l.speech?.words.length).length
const totalLines = timing.scenes.flatMap(s => s.lines).length
assert.equal(voicedCount, totalLines, `Only ${voicedCount}/${totalLines} lines have real voiced word timestamps. Run pnpm tts first.`)

const byId = new Map(timing.scenes.map(s => [s.scene.id, s]))
const s03 = byId.get('s03-evidence')!
const s04 = byId.get('s04-label')!
const s05 = byId.get('s05-compare')!

const cueRecentS03 = cueTextFrame(s03.lines[0], '近日', FPS)
const cueLabelS04 = cueTextFrame(s04.lines[0], '公告日', FPS)
const cueTodayS05 = cueTextFrame(s05.lines[0], '今日', FPS)
const cueRecentS05 = cueTextFrame(s05.lines[0], '近日', FPS)

assert.ok(cueRecentS03 > s03.lines[0].from, 's03 近日 cue should occur after line start')
assert.ok(cueLabelS04 > s04.lines[0].from, 's04 公告日 cue should occur after line start')
assert.ok(cueRecentS05 > cueTodayS05, 's05 近日 cue must follow 今日 cue')

const totalSec = timing.duration / FPS
assert.ok(totalSec >= 32 && totalSec <= 58, `Expected sample duration near 45s (32-58s), got ${totalSec.toFixed(2)}s`)

console.log(`VERIFY PASS: ${totalLines}/${totalLines} voiced lines, total ${totalSec.toFixed(2)}s (${timing.duration} frames @ ${FPS}fps)`)
console.log(`  PRE_REVEAL_CSI300: ${PRE_REVEAL_CSI300[0].date} -> ${LAST_KNOWN_BAR.date} (${LAST_KNOWN_BAR.close}) [zero post-02-05 spoiler]`)
console.log(`  s03 "近日" local frame: ${cueRecentS03} (global ${((s03.from + cueRecentS03) / FPS).toFixed(2)}s)`)
console.log(`  s04 "公告日" local frame: ${cueLabelS04} (global ${((s04.from + cueLabelS04) / FPS).toFixed(2)}s)`)
console.log(`  s05 "今日" -> "近日" local frames: ${cueTodayS05} -> ${cueRecentS05}`)
for (const s of timing.scenes) {
  console.log(`  ${s.scene.id} [${s.scene.act}]: ${(s.from / FPS).toFixed(2)}s - ${((s.from + s.duration) / FPS).toFixed(2)}s (${(s.duration / FPS).toFixed(2)}s)`)
}
