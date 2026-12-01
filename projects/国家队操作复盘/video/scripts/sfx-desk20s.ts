import fs from 'node:fs/promises'
import path from 'node:path'

const RATE = 48_000
const OUT_DIR = path.resolve(import.meta.dirname, '../public/audio/sfx-desk')

const buf = (sec: number) => new Float32Array(Math.ceil(sec * RATE))

// Deterministic PRNG for repeatable foley textures
function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return (s / 0xffffffff) * 2 - 1
  }
}

function normalize(samples: Float32Array, peak = 0.72) {
  let m = 0
  for (let i = 0; i < samples.length; i++) m = Math.max(m, Math.abs(samples[i]))
  if (m > 0) {
    const g = peak / m
    for (let i = 0; i < samples.length; i++) samples[i] *= g
  }
  return samples
}

function declick(samples: Float32Array, fadeMs = 4) {
  const n = Math.min(Math.floor((fadeMs / 1000) * RATE), Math.floor(samples.length / 2))
  for (let i = 0; i < n; i++) {
    const k = i / n
    samples[i] *= k
    samples[samples.length - 1 - i] *= k
  }
  return samples
}

// Simple 1-pole resonant bandpass helper on sample stream
function bandpass(input: Float32Array, centerHz: number, q = 1.6) {
  const out = new Float32Array(input.length)
  const w0 = (2 * Math.PI * centerHz) / RATE
  const alpha = Math.sin(w0) / (2 * q)
  const b0 = alpha
  const b2 = -alpha
  const a0 = 1 + alpha
  const a1 = -2 * Math.cos(w0)
  const a2 = 1 - alpha
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i]
    const y0 = (b0 * x0 + b2 * x2 - a1 * y1 - a2 * y2) / a0
    out[i] = y0
    x2 = x1; x1 = x0; y2 = y1; y1 = y0
  }
  return out
}

function lowpass(input: Float32Array, cutoffHz: number) {
  const out = new Float32Array(input.length)
  const rc = 1 / (2 * Math.PI * cutoffHz)
  const dt = 1 / RATE
  const a = dt / (rc + dt)
  let prev = 0
  for (let i = 0; i < input.length; i++) {
    prev += a * (input[i] - prev)
    out[i] = prev
  }
  return out
}

// 1. Heavy archival sheet dropping onto walnut desk
function paperDrop() {
  const s = buf(0.24)
  const rng = makeRng(101)
  const noise = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) noise[i] = rng()
  const slap = bandpass(noise, 1850, 1.1)
  const air = bandpass(noise, 680, 0.9)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const woodFreq = 105 * Math.exp(-t * 14) + 52
    const wood = Math.sin(2 * Math.PI * woodFreq * t) * Math.exp(-t * 28) * 0.72
    const crisp = slap[i] * Math.exp(-t * 48) * 1.15
    const flap = air[i] * Math.exp(-t * 22) * 0.45
    s[i] = (wood + crisp + flap) * Math.min(1, t / 0.002)
  }
  return declick(normalize(s, 0.76), 2)
}

// 2. Card sliding crisply across wood desk
function paperSlide() {
  const s = buf(0.28)
  const rng = makeRng(202)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const mid = bandpass(raw, 2600, 1.4)
  const hi = bandpass(raw, 5200, 1.8)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const env = Math.sin(Math.PI * Math.min(1, t / 0.26)) ** 1.4 * Math.exp(-t * 3.5)
    s[i] = (mid[i] * 0.9 + hi[i] * 0.45) * env
  }
  return declick(normalize(s, 0.58), 4)
}

// 3. Fast desk sweep exit flick
function paperSweep() {
  const s = buf(0.24)
  const rng = makeRng(303)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const lo = bandpass(raw, 1100, 1.0)
  const hi = bandpass(raw, 3600, 1.2)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const p = t / 0.24
    const env = Math.sin(Math.PI * p) ** 1.1
    s[i] = (lo[i] * (1 - p) + hi[i] * p * 1.3) * env
  }
  return declick(normalize(s, 0.56), 3)
}

// 4. Masking tape quick rip & thumb press
function tapeStick() {
  const s = buf(0.18)
  const rng = makeRng(404)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const crinkle = bandpass(raw, 4400, 1.5)
  const press = bandpass(raw, 900, 1.1)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const ripEnv = t < 0.08 ? Math.sin((t / 0.08) * Math.PI) : 0
    const pressEnv = t >= 0.065 ? Math.exp(-(t - 0.065) * 34) : 0
    s[i] = crinkle[i] * ripEnv * 0.95 + press[i] * pressEnv * 0.65
  }
  return declick(normalize(s, 0.55), 2)
}

// 5. Brass pushpin click into wood
function pinClick() {
  const s = buf(0.11)
  const rng = makeRng(505)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const metal =
      (Math.sin(2 * Math.PI * 3350 * t) * 0.6 + Math.sin(2 * Math.PI * 5620 * t) * 0.35) *
      Math.exp(-t * 85)
    const knock = Math.sin(2 * Math.PI * 310 * t) * Math.exp(-t * 52) * 0.85
    const click = rng() * Math.exp(-t * 160) * 0.45
    s[i] = (metal + knock + click) * Math.min(1, t / 0.001)
  }
  return declick(normalize(s, 0.64), 1)
}

// 6. Mechanical stepped ticker feed (8 crisp clicks over 0.72s)
function tickerFeed() {
  const s = buf(0.82)
  const rng = makeRng(606)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const paper = bandpass(raw, 3100, 1.6)
  const clicks = 8
  const stepSec = 0.088
  for (let c = 0; c < clicks; c++) {
    const start = Math.floor((0.02 + c * stepSec) * RATE)
    for (let k = 0; k < Math.floor(0.055 * RATE) && start + k < s.length; k++) {
      const t = k / RATE
      const tick =
        (Math.sin(2 * Math.PI * 2450 * t) * 0.55 + Math.sin(2 * Math.PI * 4120 * t) * 0.35) *
        Math.exp(-t * 130)
      const ratchet = Math.sin(2 * Math.PI * 520 * t) * Math.exp(-t * 75) * 0.5
      const feed = paper[start + k] * Math.exp(-t * 55) * 0.38
      s[start + k] += (tick + ratchet + feed) * (0.85 + 0.15 * ((c % 2) === 0 ? 1 : 0.7))
    }
  }
  return declick(normalize(s, 0.62), 2)
}

// 7. Highlighter / marker sweeping across cotton paper
function markerStroke() {
  const s = buf(0.46)
  const rng = makeRng(707)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const feltA = bandpass(raw, 1950, 2.2)
  const feltB = bandpass(raw, 3450, 2.4)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const p = t / 0.46
    const env = Math.sin(Math.PI * p) ** 0.75 * (1 - 0.25 * p)
    const mod = 0.86 + 0.14 * Math.sin(2 * Math.PI * 24 * t)
    s[i] = (feltA[i] * (1.1 - 0.35 * p) + feltB[i] * (0.45 + 0.4 * p)) * env * mod
  }
  return declick(normalize(s, 0.54), 5)
}

// 8. Heavy rubber stamp slam onto desk
function stampSlam() {
  const s = buf(0.28)
  const rng = makeRng(808)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const squish = bandpass(raw, 1300, 1.3)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const fSub = 115 * Math.exp(-t * 16) + 46
    const sub = Math.sin(2 * Math.PI * fSub * t) * Math.exp(-t * 17) * 1.0
    const body = Math.sin(2 * Math.PI * 340 * t) * Math.exp(-t * 38) * 0.55
    const hit = squish[i] * Math.exp(-t * 58) * 0.85
    s[i] = (sub + body + hit) * Math.min(1, t / 0.0015)
  }
  return declick(normalize(s, 0.84), 2)
}

// 9. Cinematic soft whip-pan whoosh
function whooshPan() {
  const s = buf(0.36)
  const rng = makeRng(909)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const lowAir = bandpass(raw, 340, 1.1)
  const midAir = bandpass(raw, 860, 1.3)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const p = t / 0.36
    const env = Math.sin(Math.PI * p) ** 1.6
    s[i] = (lowAir[i] * 0.9 + midAir[i] * Math.sin(Math.PI * p) * 0.8) * env
  }
  return declick(normalize(s, 0.52), 5)
}

// 10. Low investigative documentary tension / title thump
function thumpLow() {
  const s = buf(0.46)
  const rng = makeRng(1010)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const rim = bandpass(raw, 920, 1.8)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const freq = 86 * Math.exp(-t * 10) + 42
    const sub = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 9.5) * 1.0
    const harm = Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 18) * 0.28
    const click = rim[i] * Math.exp(-t * 60) * 0.35
    s[i] = (sub + harm + click) * Math.min(1, t / 0.0025)
  }
  return declick(normalize(s, 0.82), 3)
}

// 11. 24s investigative rhythmic underscore bed (112 BPM muted plucked bass + soft brush + warm low pad)
function deskBed() {
  const dur = 24
  const s = buf(dur)
  const rng = makeRng(2024)
  const bpm = 112
  const beat = 60 / bpm
  const eighth = beat / 2

  // D minor investigative progression: Dm -> Bb -> Gm -> A -> Dm -> C -> Bb -> Dm
  const barRoots = [73.42, 58.27, 98.0, 55.0, 73.42, 65.41, 58.27, 73.42, 73.42, 58.27, 65.41, 73.42]
  const barChords: number[][] = [
    [146.83, 174.61, 220.0],
    [116.54, 174.61, 220.0],
    [146.83, 196.0, 233.08],
    [130.81, 164.81, 220.0],
    [146.83, 174.61, 220.0],
    [130.81, 196.0, 261.63],
    [116.54, 174.61, 233.08],
    [146.83, 220.0, 293.66],
    [146.83, 174.61, 220.0],
    [116.54, 174.61, 220.0],
    [130.81, 196.0, 261.63],
    [146.83, 220.0, 293.66],
  ]

  // Muted bass plucks & soft rim pulses on eighth grid
  const totalEighths = Math.floor(dur / eighth)
  for (let e = 0; e < totalEighths; e++) {
    const bar = Math.floor(e / 8)
    const step = e % 8
    const root = barRoots[bar % barRoots.length]
    const start = Math.floor(e * eighth * RATE)

    // Bass pluck on beats 0, 3, 4, 6 (syncopated documentary momentum)
    if (step === 0 || step === 3 || step === 4 || step === 6) {
      const freq = step === 4 ? root * 1.5 : step === 6 ? root * 2 : root
      const amp = step === 0 ? 0.44 : step === 4 ? 0.34 : 0.24
      const len = Math.floor(0.32 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        const env = Math.min(1, t / 0.006) * Math.exp(-t * 9.5)
        const v = (Math.sin(2 * Math.PI * freq * t) + 0.32 * Math.sin(2 * Math.PI * freq * 2 * t)) * env * amp
        s[start + k] += v
      }
    }

    // Subtle muted wood tick on off-beats (2, 6) and soft kick pulse on 0
    if (step === 0) {
      const len = Math.floor(0.14 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        const f = 92 * Math.exp(-t * 22) + 46
        s[start + k] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 26) * 0.26
      }
    } else if (step === 2 || step === 6) {
      const len = Math.floor(0.05 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        s[start + k] += (rng() * 0.18 + Math.sin(2 * Math.PI * 1150 * t) * 0.08) * Math.exp(-t * 85)
      }
    }
  }

  // Warm low felt-piano chords per bar
  const barSec = beat * 4
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const barIdx = Math.floor(t / barSec)
    const local = t - barIdx * barSec
    const chord = barChords[barIdx % barChords.length]
    const env = Math.min(1, local / 0.14) * Math.exp(-local * 0.65)
    let pad = 0
    for (const f of chord) {
      pad += Math.sin(2 * Math.PI * f * t) * 0.065
    }
    s[i] += pad * env
  }

  const warm = lowpass(s, 860)
  return declick(normalize(warm, 0.36), 40)
}

function toWav(samples: Float32Array) {
  const data = Buffer.alloc(samples.length * 2)
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    data.writeInt16LE(Math.round(clamped * 32767), i * 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(RATE, 24)
  header.writeUInt32LE(RATE * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const items: [string, Float32Array][] = [
    ['paper-drop.wav', paperDrop()],
    ['paper-slide.wav', paperSlide()],
    ['paper-sweep.wav', paperSweep()],
    ['tape-stick.wav', tapeStick()],
    ['pin-click.wav', pinClick()],
    ['ticker-feed.wav', tickerFeed()],
    ['marker-stroke.wav', markerStroke()],
    ['stamp-slam.wav', stampSlam()],
    ['whoosh-pan.wav', whooshPan()],
    ['thump-low.wav', thumpLow()],
    ['desk-bed.wav', deskBed()],
  ]
  for (const [name, wav] of items) {
    await fs.writeFile(path.join(OUT_DIR, name), toWav(wav))
  }
  console.log(`Generated ${items.length} desk foley + music assets in ${OUT_DIR}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
