import fs from 'node:fs/promises'
import path from 'node:path'

const RATE = 48_000
const OUT_DIR = path.resolve(import.meta.dirname, '../public/audio/sfx-desk')
const buf = (sec: number) => new Float32Array(Math.ceil(sec * RATE))

function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return (s / 0xffffffff) * 2 - 1
  }
}

function normalize(samples: Float32Array, peak = 0.65) {
  let m = 0
  for (let i = 0; i < samples.length; i++) m = Math.max(m, Math.abs(samples[i]))
  if (m > 0) {
    const g = peak / m
    for (let i = 0; i < samples.length; i++) samples[i] *= g
  }
  return samples
}

function declick(samples: Float32Array, fadeMs = 6) {
  const n = Math.min(Math.floor((fadeMs / 1000) * RATE), Math.floor(samples.length / 2))
  for (let i = 0; i < n; i++) {
    const k = i / n
    samples[i] *= k
    samples[samples.length - 1 - i] *= k
  }
  return samples
}

function bandpass(input: Float32Array, centerHz: number, q = 1.4) {
  const out = new Float32Array(input.length)
  const w0 = (2 * Math.PI * centerHz) / RATE
  const alpha = Math.sin(w0) / (2 * q)
  const b0 = alpha, b2 = -alpha, a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha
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

// Heavy manila dossier folder opening on walnut wood
function folderFlip() {
  const s = buf(0.44)
  const rng = makeRng(4401)
  const raw = new Float32Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = rng()
  const card = bandpass(raw, 1450, 1.0)
  const air = bandpass(raw, 480, 0.9)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const sweepEnv = t < 0.28 ? Math.sin((t / 0.28) * Math.PI) ** 1.2 : 0
    const landT = Math.max(0, t - 0.22)
    const landEnv = t >= 0.22 ? Math.exp(-landT * 24) : 0
    const wood = t >= 0.22 ? Math.sin(2 * Math.PI * (88 * Math.exp(-landT * 12) + 48) * landT) * landEnv * 0.65 : 0
    s[i] = card[i] * sweepEnv * 0.95 + air[i] * sweepEnv * 0.55 + wood + card[i] * landEnv * 0.4
  }
  return declick(normalize(s, 0.72), 4)
}

// 90s documentary investigative underscore (112 BPM, evolving A/B harmonic arc)
function deskBedLong() {
  const dur = 90
  const s = buf(dur)
  const rng = makeRng(2026)
  const bpm = 112
  const beat = 60 / bpm
  const eighth = beat / 2

  // 16-bar evolving D-minor / F-major investigative cycle
  const barRoots = [
    73.42, 58.27, 98.0, 55.0,
    73.42, 65.41, 58.27, 73.42,
    87.31, 65.41, 73.42, 58.27,
    98.0, 73.42, 65.41, 55.0,
  ]
  const barChords: number[][] = [
    [146.83, 174.61, 220.0],
    [116.54, 174.61, 220.0],
    [146.83, 196.0, 233.08],
    [130.81, 164.81, 220.0],
    [146.83, 174.61, 220.0],
    [130.81, 196.0, 261.63],
    [116.54, 174.61, 233.08],
    [146.83, 220.0, 293.66],
    [174.61, 220.0, 261.63],
    [130.81, 196.0, 261.63],
    [146.83, 174.61, 220.0],
    [116.54, 146.83, 233.08],
    [146.83, 196.0, 233.08],
    [146.83, 174.61, 220.0],
    [130.81, 196.0, 261.63],
    [130.81, 164.81, 220.0],
  ]

  const totalEighths = Math.floor(dur / eighth)
  for (let e = 0; e < totalEighths; e++) {
    const bar = Math.floor(e / 8)
    const step = e % 8
    const sectionB = Math.floor(bar / 8) % 2 === 1
    const root = barRoots[bar % barRoots.length]
    const start = Math.floor(e * eighth * RATE)

    if (step === 0 || step === 3 || step === 4 || step === 6 || (sectionB && step === 7)) {
      const freq = step === 4 ? root * 1.5 : step === 6 ? root * 2 : step === 7 ? root * 1.5 : root
      const amp = step === 0 ? 0.44 : step === 4 ? 0.34 : 0.22
      const len = Math.floor(0.32 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        const env = Math.min(1, t / 0.006) * Math.exp(-t * 9.2)
        s[start + k] += (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2 * t)) * env * amp
      }
    }

    if (step === 0 || (sectionB && step === 4)) {
      const len = Math.floor(0.14 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        const f = 90 * Math.exp(-t * 22) + 45
        s[start + k] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 25) * (step === 0 ? 0.25 : 0.16)
      }
    } else if (step === 2 || step === 6) {
      const len = Math.floor(0.05 * RATE)
      for (let k = 0; k < len && start + k < s.length; k++) {
        const t = k / RATE
        s[start + k] += (rng() * 0.17 + Math.sin(2 * Math.PI * 1120 * t) * 0.07) * Math.exp(-t * 85)
      }
    }
  }

  const barSec = beat * 4
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const barIdx = Math.floor(t / barSec)
    const local = t - barIdx * barSec
    const chord = barChords[barIdx % barChords.length]
    const env = Math.min(1, local / 0.14) * Math.exp(-local * 0.6)
    let pad = 0
    for (const f of chord) pad += Math.sin(2 * Math.PI * f * t) * 0.06
    s[i] += pad * env
  }

  return declick(normalize(lowpass(s, 860), 0.36), 60)
}

function toWav(samples: Float32Array) {
  const data = Buffer.alloc(samples.length * 2)
  for (let i = 0; i < samples.length; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2)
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
  await fs.writeFile(path.join(OUT_DIR, 'folder-flip.wav'), toWav(folderFlip()))
  await fs.writeFile(path.join(OUT_DIR, 'desk-bed-long.wav'), toWav(deskBedLong()))
  console.log('Generated folder-flip.wav and desk-bed-long.wav')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
