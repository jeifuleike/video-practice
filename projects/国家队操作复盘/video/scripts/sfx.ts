import fs from 'node:fs/promises'
import path from 'node:path'

const RATE = 48_000
const OUT_DIR = path.resolve(import.meta.dirname, '../public/audio/sfx')

const buffer = (seconds: number) => new Float32Array(Math.ceil(seconds * RATE))

const normalize = (samples: Float32Array, peak = 0.65) => {
  let max = 0
  for (const s of samples) max = Math.max(max, Math.abs(s))
  if (max > 0) for (let i = 0; i < samples.length; i++) samples[i] *= peak / max
  return samples
}

const declick = (samples: Float32Array, fadeMs = 3) => {
  const n = Math.floor((fadeMs / 1000) * RATE)
  for (let i = 0; i < n && i < samples.length; i++) {
    samples[i] *= i / n
    samples[samples.length - 1 - i] *= i / n
  }
  return samples
}

// Single restrained editorial pen/stamp tap for date anchor landing on the axis
function stampTick() {
  const s = buffer(0.085)
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const body = Math.sin(2 * Math.PI * 320 * t) * Math.exp(-t * 42)
    const transient = Math.sin(2 * Math.PI * 1450 * t) * Math.exp(-t * 110) * 0.45
    s[i] = (body + transient) * Math.min(1, t / 0.002)
  }
  return declick(normalize(s, 0.48), 1)
}

// Low-density documentary ambient pad (warm root + fifth drone, slow breath, stays clear of 1-3 kHz vocal band)
function calmBed() {
  const loop = 16
  const s = buffer(loop)
  const chords = [
    [130.81, 196.0, 261.63, 329.63],
    [110.0, 164.81, 220.0, 261.63],
    [87.31, 130.81, 174.61, 220.0],
    [98.0, 146.83, 196.0, 246.94],
  ]
  const hold = loop / chords.length
  const attack = 1.4
  const release = 2.2
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    let v = 0
    chords.forEach((notes, k) => {
      const local = (t - k * hold + loop) % loop
      if (local > hold + release) return
      const env = Math.min(1, local / attack) * (local > hold ? 1 - (local - hold) / release : 1)
      v += env * notes.reduce((sum, f) => sum + Math.sin(2 * Math.PI * f * local) + 0.25 * Math.sin(2 * Math.PI * f * 1.002 * local), 0)
    })
    s[i] = v
  }
  return normalize(s, 0.28)
}

function toWav(samples: Float32Array) {
  const data = Buffer.alloc(samples.length * 2)
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2))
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
  await fs.writeFile(path.join(OUT_DIR, 'stamp.wav'), toWav(stampTick()))
  await fs.writeFile(path.join(OUT_DIR, 'calm-bed.wav'), toWav(calmBed()))
  console.log('wrote stamp.wav and calm-bed.wav')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
