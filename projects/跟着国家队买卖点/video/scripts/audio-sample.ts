import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { audioMix } from '../../tokens'
import { buildFullSchedule, type FullSfxCue } from '../src/lib/fullTimeline'
import { buildSampleSchedule, type SfxCue } from '../src/lib/sampleTimeline'
import { ffmpegBin } from './ffmpeg-bin'

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const IS_FULL = process.argv.includes('--full')
const OUT_WAV = path.join(ROOT, IS_FULL ? 'public/audio/full-mix.wav' : 'public/audio/sample-mix.wav')
const STEMS_DIR = path.join(ROOT, IS_FULL ? 'public/audio/stems-full' : 'public/audio/stems')
const RATE = 48000

type Stereo = { L: Float32Array; R: Float32Array }

function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return (s / 0xffffffff) * 2 - 1
  }
}

function makeStereo(seconds: number): Stereo {
  const n = Math.ceil(seconds * RATE)
  return { L: new Float32Array(n), R: new Float32Array(n) }
}

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function panGains(pan: number, gain = 1): [number, number] {
  const angle = ((pan + 1) * Math.PI) / 4
  return [Math.cos(angle) * gain, Math.sin(angle) * gain]
}

function addStereo(buf: Stereo, startSample: number, src: Float32Array | [Float32Array, Float32Array], gL: number, gR = gL) {
  const isPair = Array.isArray(src)
  const sL = isPair ? src[0] : src
  const sR = isPair ? src[1] : src
  const len = Math.min(sL.length, buf.L.length - startSample)
  for (let i = Math.max(0, -startSample); i < len; i++) {
    const idx = startSample + i
    buf.L[idx] += sL[i] * gL
    buf.R[idx] += sR[i] * gR
  }
}

function biquadFilter(input: Float32Array, type: 'lowpass' | 'highpass' | 'bandpass' | 'peaking', freqHz: number, q = 0.707, gainDb = 0) {
  const out = new Float32Array(input.length)
  const w0 = (2 * Math.PI * freqHz) / RATE
  const cos = Math.cos(w0)
  const sin = Math.sin(w0)
  const alpha = sin / (2 * q)
  const A = Math.pow(10, gainDb / 40)
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else if (type === 'highpass') {
    b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else if (type === 'bandpass') {
    b0 = alpha; b1 = 0; b2 = -alpha
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else if (type === 'peaking') {
    b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A
    a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i]
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    out[i] = y0
    x2 = x1; x1 = x0; y2 = y1; y1 = y0
  }
  return out
}

function applyMuffleWindow(stereo: Stereo, t0: number, t1: number, cutoffHz = audioMix.muffleLowpassHz, dipGain = Math.pow(10, audioMix.muffleGainDb / 20)) {
  const filtL = biquadFilter(stereo.L, 'lowpass', cutoffHz, 0.8)
  const filtR = biquadFilter(stereo.R, 'lowpass', cutoffHz, 0.8)
  const s0 = Math.floor(t0 * RATE)
  const s1 = Math.floor(t1 * RATE)
  const xfade = Math.floor(0.1 * RATE)
  for (let i = Math.max(0, s0 - xfade); i < Math.min(stereo.L.length, s1 + xfade); i++) {
    let m = 0
    if (i >= s0 && i <= s1) m = 1
    else if (i < s0) m = (i - (s0 - xfade)) / xfade
    else m = 1 - (i - s1) / xfade
    m = Math.max(0, Math.min(1, m))
    stereo.L[i] = stereo.L[i] * (1 - m) + filtL[i] * dipGain * m
    stereo.R[i] = stereo.R[i] * (1 - m) + filtR[i] * dipGain * m
  }
}

function addStereoAmbience(stereo: Stereo, delaySec: number, feedback = 0.26, wet = 0.24) {
  const dL = Math.floor(delaySec * RATE)
  const dR = Math.floor(delaySec * 1.18 * RATE)
  const outL = new Float32Array(stereo.L.length)
  const outR = new Float32Array(stereo.R.length)
  for (let i = 0; i < stereo.L.length; i++) {
    const tapL = i >= dL ? stereo.L[i - dL] + outR[i - dL] * feedback : 0
    const tapR = i >= dR ? stereo.R[i - dR] + outL[i - dR] * feedback : 0
    outL[i] = tapL
    outR[i] = tapR
  }
  const filtL = biquadFilter(outL, 'lowpass', 2400, 0.7)
  const filtR = biquadFilter(outR, 'lowpass', 2400, 0.7)
  for (let i = 0; i < stereo.L.length; i++) {
    stereo.L[i] += filtL[i] * wet
    stereo.R[i] += filtR[i] * wet
  }
}

// Drum & Em-key SFX generators (matching Direction 3 in scripts/generate-bgm-previews.mjs)
function makeKick(punchHz = 172, endHz = 48, dur = 0.21) {
  const n = Math.floor(dur * RATE)
  const b = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const freq = endHz + (punchHz - endHz) * Math.exp(-t * 36)
    ph += (2 * Math.PI * freq) / RATE
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 14)
    b[i] = Math.tanh((Math.sin(ph) + Math.exp(-t * 180) * 0.45) * 1.35) * env
  }
  return b
}

function makeClapSnap(rng: () => number, dur = 0.16) {
  const n = Math.floor(dur * RATE)
  const raw = new Float32Array(n)
  const bursts = [0, 0.011, 0.023]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    let env = 0
    for (const o of bursts) if (t >= o) env += Math.exp(-(t - o) * 90) * 0.45
    env += Math.exp(-t * 28) * 0.55
    raw[i] = rng() * env
  }
  return biquadFilter(raw, 'bandpass', 1650, 0.9)
}

function makeHat(rng: () => number, dur = 0.045, open = false) {
  const n = Math.floor(dur * RATE)
  const raw = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    raw[i] = rng() * Math.exp(-t * (open ? 18 : 65))
  }
  return biquadFilter(raw, 'highpass', 7200, 0.7)
}

function makeRimTick(rng: () => number, freq = 920) {
  const n = Math.floor(0.06 * RATE)
  const b = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    b[i] = (Math.sin(2 * Math.PI * freq * t) * 0.7 + rng() * 0.22) * Math.exp(-t * 95)
  }
  return b
}

function makeWhoosh(rng: () => number, dur = 0.34, startHz = 280, endHz = 2600) {
  const n = Math.floor(dur * RATE)
  const b = new Float32Array(n)
  let lp = 0
  for (let i = 0; i < n; i++) {
    const u = i / n
    const hz = startHz * Math.pow(endHz / startHz, u)
    const a = Math.min(0.9, (2 * Math.PI * hz) / RATE)
    lp += a * (rng() - lp)
    const env = Math.sin(Math.PI * u) * Math.pow(u, 0.35)
    b[i] = lp * env * 0.85
  }
  return biquadFilter(b, 'highpass', 160, 0.7)
}

function makeRiser(rng: () => number, dur = 1.4, startHz = 320, endHz = 3800) {
  const n = Math.floor(dur * RATE)
  const b = new Float32Array(n)
  let lp = 0
  let ph = 0
  for (let i = 0; i < n; i++) {
    const u = i / n
    const hz = startHz * Math.pow(endHz / startHz, u * u)
    const a = Math.min(0.85, (2 * Math.PI * hz) / RATE)
    lp += a * (rng() - lp)
    // Em fifth shimmer rising (E4 -> B4)
    const toneHz = midiToHz(64 + 7 * u)
    ph += (2 * Math.PI * toneHz) / RATE
    const env = Math.pow(u, 1.9) * (u > 0.96 ? (1 - u) / 0.04 : 1)
    b[i] = (lp * 0.65 + Math.sin(ph) * 0.22) * env
  }
  return b
}

function makeImpactHit(rng: () => number, rootHz = 82.41) {
  // E2 tuned crisp impact + woody transient
  const n = Math.floor(0.55 * RATE)
  const b = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const f = rootHz * (1 + 1.2 * Math.exp(-t * 28))
    ph += (2 * Math.PI * f) / RATE
    const body = Math.sin(ph) * Math.exp(-t * 6.5) + Math.sin(ph * 1.5) * 0.3 * Math.exp(-t * 14)
    const click = rng() * Math.exp(-t * 80) * 0.5
    b[i] = Math.tanh((body + click) * 1.35) * Math.min(1, t / 0.002)
  }
  return b
}

function makeBassHit(rootHz = 41.203, dur = 0.78) {
  // E1 sub-boom + E2 harmonic punch (in Em)
  const n = Math.floor(dur * RATE)
  const b = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const f = rootHz * (1 + 0.95 * Math.exp(-t * 20))
    ph += (2 * Math.PI * f) / RATE
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 4.2)
    b[i] = Math.tanh((Math.sin(ph) * 0.9 + Math.sin(ph * 2) * 0.48 + Math.sin(ph * 3) * 0.16) * 1.25) * env
  }
  return b
}

function makeTickPop(freqHz = 659.25) {
  // E5 crisp UI/chart pop
  const n = Math.floor(0.14 * RATE)
  const b = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const f = freqHz * (1 + 0.35 * Math.exp(-t * 45))
    ph += (2 * Math.PI * f) / RATE
    b[i] = (Math.sin(ph) * 0.78 + Math.sin(ph * 1.5) * 0.25) * Math.min(1, t / 0.002) * Math.exp(-t * 32)
  }
  return b
}

function makeSonarPulse(freqHz = 329.63) {
  // E4 soft stealth ping
  const n = Math.floor(0.45 * RATE)
  const b = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    b[i] = (Math.sin(2 * Math.PI * freqHz * t) * 0.75 + Math.sin(2 * Math.PI * freqHz * 1.5 * t) * 0.2) * Math.min(1, t / 0.006) * Math.exp(-t * 7.5)
  }
  return b
}

function makeDownSweep(rng: () => number, dur = 0.58) {
  // E4 -> E2 downward tension drop
  const n = Math.floor(dur * RATE)
  const b = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const u = i / n
    const f = 329.63 * Math.pow(0.25, u)
    ph += (2 * Math.PI * f) / RATE
    const env = Math.min(1, u / 0.06) * Math.pow(1 - u, 1.35)
    b[i] = (Math.sin(ph) * 0.72 + Math.sin(ph * 2) * 0.2 + rng() * 0.14) * env
  }
  return biquadFilter(b, 'lowpass', 950, 0.8)
}

function makeCashChime() {
  // Crisp Em triad shimmer (E5 -> B5 -> E6)
  const n = Math.floor(0.65 * RATE)
  const b = new Float32Array(n)
  const notes: [number, number][] = [
    [659.25, 0],
    [987.77, 0.055],
    [1318.51, 0.11],
  ]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    let s = 0
    for (const [hz, off] of notes) {
      if (t >= off) {
        const dt = t - off
        s += (Math.sin(2 * Math.PI * hz * dt) * 0.5 + Math.sin(2 * Math.PI * hz * 2 * dt) * 0.14) * Math.min(1, dt / 0.004) * Math.exp(-dt * 6.5)
      }
    }
    b[i] = s * 0.75
  }
  return b
}

function makeOutroSting() {
  // Warm Em9 resolving chord sustain
  const n = Math.floor(1.25 * RATE)
  const b = new Float32Array(n)
  const freqs = [164.81, 246.94, 329.63, 392.0, 493.88, 587.33]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const env = Math.min(1, t / 0.015) * Math.exp(-t * 2.5)
    let s = 0
    for (let k = 0; k < freqs.length; k++) {
      s += Math.sin(2 * Math.PI * freqs[k] * t) * (k === 0 ? 0.34 : 0.17)
    }
    b[i] = Math.tanh(s * 1.1) * env
  }
  return biquadFilter(b, 'lowpass', 2200, 0.7)
}

function renderBgmDirection3(durSec: number, muffleWindows: [number, number][]): Stereo {
  const bpm = audioMix.bpm
  const beat = 60 / bpm
  const stepSec = beat / 4
  const totalSteps = Math.ceil(durSec / stepSec)
  const st = makeStereo(durSec)
  const keysBuf = makeStereo(durSec)
  const rng = makeRng(3003)

  // Em -> C -> G -> D (locked Direction 3 harmonic progression)
  const roots = [40, 36, 43, 38]
  const epChords = [
    [52, 59, 62, 67],
    [48, 55, 59, 64],
    [55, 59, 62, 66],
    [50, 57, 61, 66],
  ]
  const kick = makeKick(172, 48, 0.21)
  const clap = makeClapSnap(rng, 0.16)
  const hatC = makeHat(rng, 0.045, false)
  const hatO = makeHat(rng, 0.16, true)
  const wood = makeRimTick(rng, 920)

  for (let s = 0; s < totalSteps; s++) {
    const tSec = s * stepSec
    if (tSec >= durSec - 0.1) break
    const bar = Math.floor(s / 16)
    const step = s % 16
    const start = Math.floor(tSec * RATE)
    const activeWin = muffleWindows.find(([w0, w1]) => tSec >= w0 && tSec < w1 - 0.02)
    const inTension = Boolean(activeWin)
    const postDrop = muffleWindows.some(([, w1]) => tSec >= w1 - 0.02 && tSec < w1 + 14)
    const root = roots[bar % 4]

    if (!inTension) {
      if (step === 0 || step === 6 || step === 10 || (postDrop && step === 14)) {
        addStereo(st, start, kick, step === 0 ? 0.66 : 0.5)
      }
      if (step === 4 || step === 12) {
        addStereo(st, start, clap, postDrop ? 0.52 : 0.42)
      }
      if (step % 2 === 0) {
        const [hL, hR] = panGains(-0.24, postDrop ? 0.19 : 0.13)
        addStereo(st, start, hatC, hL, hR)
      } else if (step === 7 || step === 15) {
        const [hL, hR] = panGains(0.32, 0.18)
        addStereo(st, start, step === 15 ? hatO : hatC, hL, hR)
      }
      if (step === 3 || step === 11) {
        const [wL, wR] = panGains(step === 3 ? 0.4 : -0.4, postDrop ? 0.2 : 0.14)
        addStereo(st, start, wood, wL, wR)
      }
      if (step === 0 || step === 3 || step === 6 || step === 10 || step === 14) {
        const oct = step === 6 || step === 14 ? 12 : 0
        const hz = midiToHz(root + oct)
        const nLen = Math.floor(stepSec * (step === 0 ? 2.4 : 1.7) * RATE)
        const bass = new Float32Array(nLen)
        let ph = 0
        for (let k = 0; k < nLen; k++) {
          const t = k / RATE
          ph += (2 * Math.PI * hz) / RATE
          const env = Math.min(1, t / 0.004) * Math.exp(-t * 11)
          bass[k] = (Math.sin(ph) * 0.85 + Math.sin(ph * 2) * 0.38 + Math.sin(ph * 3) * 0.12) * env
        }
        const filt = biquadFilter(bass, 'lowpass', 580, 1.0)
        addStereo(st, start, filt, 0.48, 0.48)
      }
      if (step === 2 || step === 10 || (postDrop && step === 6)) {
        const chord = epChords[bar % 4]
        const nLen = Math.floor(0.28 * RATE)
        const stab = new Float32Array(nLen)
        for (let k = 0; k < nLen; k++) {
          const t = k / RATE
          const env = Math.min(1, t / 0.005) * Math.exp(-t * 10.5)
          let sum = 0
          for (const m of chord) {
            const hz = midiToHz(m)
            sum += Math.sin(2 * Math.PI * hz * t) * 0.24 + Math.sin(2 * Math.PI * hz * 2 * t) * 0.05
          }
          stab[k] = sum * env
        }
        const warm = biquadFilter(stab, 'lowpass', 1250, 0.7)
        const [kL, kR] = panGains(step === 2 ? -0.35 : 0.35, postDrop ? 0.34 : 0.26)
        addStereo(keysBuf, start, warm, kL, kR)
      }
    } else if (activeWin && tSec < activeWin[1] - 0.35 && step % 2 === 0) {
      // Subtle muted tension pulse before the 20% drop
      const fillHit = makeRimTick(rng, 720 + step * 35)
      const [fL, fR] = panGains((step - 8) * 0.08, 0.18)
      addStereo(st, start, fillHit, fL, fR)
    }
  }

  addStereoAmbience(keysBuf, stepSec * 3, 0.26, 0.24)
  addStereo(st, 0, [keysBuf.L, keysBuf.R], 0.88, 0.88)

  // Gentle 1-3 kHz vocal pocket carve (-3 dB at 2 kHz)
  st.L = biquadFilter(st.L, 'peaking', 2000, 0.9, -3.0)
  st.R = biquadFilter(st.R, 'peaking', 2000, 0.9, -3.0)

  // Tension muffle windows before key payoffs
  for (const [w0, w1] of muffleWindows) {
    applyMuffleWindow(st, w0, w1, audioMix.muffleLowpassHz, Math.pow(10, audioMix.muffleGainDb / 20))
  }

  // Clean fade-in / fade-out
  const fadeIn = Math.floor(0.06 * RATE)
  const fadeOut = Math.floor(0.65 * RATE)
  for (let i = 0; i < fadeIn; i++) {
    const g = i / fadeIn
    st.L[i] *= g; st.R[i] *= g
  }
  for (let i = 0; i < fadeOut; i++) {
    const idx = st.L.length - 1 - i
    if (idx < 0) break
    const g = i / fadeOut
    st.L[idx] *= g; st.R[idx] *= g
  }
  return st
}

function renderSfxTrack(durSec: number, cues: (SfxCue | FullSfxCue)[]): Stereo {
  const st = makeStereo(durSec)
  const rng = makeRng(9099)
  for (const cue of cues) {
    const start = Math.floor(cue.timeSec * RATE)
    if (cue.kind === 'whoosh') addStereo(st, start, makeWhoosh(rng, 0.34, 240, 2600), cue.gain)
    else if (cue.kind === 'wipe-whoosh') addStereo(st, start, makeWhoosh(rng, 0.28, 360, 3200), cue.gain)
    else if (cue.kind === 'impact-hit') addStereo(st, start, makeImpactHit(rng, 82.41), cue.gain)
    else if (cue.kind === 'sonar-pulse') addStereo(st, start, makeSonarPulse(329.63), cue.gain)
    else if (cue.kind === 'tick-pop') {
      const freq =
        cue.id.includes('push1') || cue.id.includes('pyr1') || cue.id.includes('6759')
          ? 659.25
          : cue.id.includes('push2') || cue.id.includes('pyr2') || cue.id.includes('3x') || cue.id.includes('3times')
            ? 783.99
            : 987.77
      addStereo(st, start, makeTickPop(freq), cue.gain)
    } else if (cue.kind === 'riser-short') addStereo(st, start, makeRiser(rng, 1.4, 300, 3600), cue.gain)
    else if (cue.kind === 'bass-hit') addStereo(st, start, makeBassHit(41.203, 0.8), cue.gain)
    else if (cue.kind === 'down-sweep') addStereo(st, start, makeDownSweep(rng, 0.58), cue.gain)
    else if (cue.kind === 'cash-chime') addStereo(st, start, makeCashChime(), cue.gain)
    else if (cue.kind === 'outro-sting') addStereo(st, start, makeOutroSting(), cue.gain)
  }
  return st
}

async function decodeMp3Mono(absPath: string, clipSec: number): Promise<Float32Array> {
  const ff = ffmpegBin()
  const { stdout } = await run(
    ff,
    ['-v', 'error', '-i', absPath, '-t', clipSec.toFixed(4), '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', '-f', 'wav', 'pipe:1'],
    { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 },
  )
  const buf = stdout as unknown as Buffer
  let off = 12
  while (off + 8 <= buf.length && buf.toString('ascii', off, off + 4) !== 'data') {
    off += 8 + buf.readUInt32LE(off + 4)
  }
  const dataStart = off + 8
  const samples = Math.floor((buf.length - dataStart) / 2)
  const copy = new Float32Array(samples)
  for (let i = 0; i < samples; i++) copy[i] = buf.readInt16LE(dataStart + i * 2) / 32768
  const fade = Math.min(copy.length, Math.floor(0.025 * RATE))
  for (let i = 0; i < fade; i++) {
    copy[copy.length - 1 - i] *= i / fade
  }
  return copy
}

function stereoToWavBuffer(st: Stereo): Buffer {
  const frames = st.L.length
  const dataBytes = frames * 4
  const buf = Buffer.alloc(44 + dataBytes)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + dataBytes, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(2, 22)
  buf.writeUInt32LE(RATE, 24)
  buf.writeUInt32LE(RATE * 4, 28)
  buf.writeUInt16LE(4, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(dataBytes, 40)
  let off = 44
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, st.L[i]))
    const r = Math.max(-1, Math.min(1, st.R[i]))
    buf.writeInt16LE(Math.round(l * 32767), off)
    buf.writeInt16LE(Math.round(r * 32767), off + 2)
    off += 4
  }
  return buf
}

function measureRmsDb(st: Stereo): number {
  let sum = 0
  let count = 0
  for (let i = 0; i < st.L.length; i++) {
    const v = 0.5 * (st.L[i] * st.L[i] + st.R[i] * st.R[i])
    if (v > 1e-7) {
      sum += v
      count++
    }
  }
  return count ? 10 * Math.log10(sum / count) : -90
}

function scaleStereo(st: Stereo, gain: number) {
  for (let i = 0; i < st.L.length; i++) {
    st.L[i] *= gain
    st.R[i] *= gain
  }
}

function duckMusicByVoice(bgm: Stereo, vo: Stereo) {
  // True smooth sidechain ducker: -6 dB under active speech, attack 0.08s, release 0.6s
  const duckLin = Math.pow(10, -audioMix.duckDb / 20)
  const attackCoeff = Math.exp(-1 / (audioMix.duckAttackSec * RATE))
  const releaseCoeff = Math.exp(-1 / (audioMix.duckReleaseSec * RATE))
  const win = Math.floor(0.02 * RATE)
  let env = 0
  let gain = 1
  for (let i = 0; i < bgm.L.length; i++) {
    const amp = Math.abs(vo.L[i])
    env = env * (1 - 1 / win) + amp * (1 / win)
    const target = env > 0.012 ? duckLin : 1.0
    const coeff = target < gain ? attackCoeff : releaseCoeff
    gain = coeff * gain + (1 - coeff) * target
    bgm.L[i] *= gain
    bgm.R[i] *= gain
  }
}

async function loudnormWav(inWav: string, outWav: string, targetI: number, targetTp = -1.2) {
  const ff = ffmpegBin()
  const { stderr } = await run(ff, [
    '-hide_banner',
    '-i',
    inWav,
    '-af',
    `loudnorm=I=${targetI}:TP=${targetTp}:LRA=9:print_format=json`,
    '-f',
    'null',
    process.platform === 'win32' ? 'NUL' : '/dev/null',
  ])
  const m = JSON.parse(stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)![0]) as Record<string, string>
  const af = `loudnorm=I=${targetI}:TP=${targetTp}:LRA=9:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
  await run(ff, ['-y', '-hide_banner', '-i', inWav, '-af', af, '-c:a', 'pcm_s16le', '-ar', String(RATE), '-ac', '2', outWav])
  return m
}

async function main() {
  const schedule = IS_FULL ? buildFullSchedule() : buildSampleSchedule()
  const muffleWindows: [number, number][] =
    'muffleWindows' in schedule ? schedule.muffleWindows : [[schedule.muffleStartSec, schedule.muffleEndSec]]
  await fs.mkdir(STEMS_DIR, { recursive: true })

  // 1. Assemble trimmed VO track
  const vo = makeStereo(schedule.durationSec)
  for (const line of schedule.lines) {
    const clip = await decodeMp3Mono(path.join(ROOT, 'public', line.file), line.clipDurSec)
    addStereo(vo, Math.floor(line.startSec * RATE), clip, 1.0)
  }
  const voRms = measureRmsDb(vo)
  scaleStereo(vo, Math.pow(10, (audioMix.voLufs - voRms) / 20))

  // 2. Synthesize continuous 112 BPM Em BGM & normalize to music target (-19 LUFS) before ducking
  const bgm = renderBgmDirection3(schedule.durationSec, muffleWindows)
  const bgmRms = measureRmsDb(bgm)
  scaleStereo(bgm, Math.pow(10, (audioMix.musicLufs - bgmRms) / 20))

  // 3. Apply -6 dB sidechain ducking under VO
  duckMusicByVoice(bgm, vo)

  // 4. Synthesize word-synced Em SFX track
  const sfx = renderSfxTrack(schedule.durationSec, schedule.sfx)
  scaleStereo(sfx, 0.72)

  // 5. Save stems + raw master mix, then 2-pass loudnorm to -14 LUFS / <= -1.2 dBTP
  await fs.writeFile(path.join(STEMS_DIR, 'vo.wav'), stereoToWavBuffer(vo))
  await fs.writeFile(path.join(STEMS_DIR, 'bgm-ducked.wav'), stereoToWavBuffer(bgm))
  await fs.writeFile(path.join(STEMS_DIR, 'sfx.wav'), stereoToWavBuffer(sfx))

  const mix = makeStereo(schedule.durationSec)
  for (let i = 0; i < mix.L.length; i++) {
    mix.L[i] = Math.tanh((vo.L[i] + bgm.L[i] + sfx.L[i]) * 0.92)
    mix.R[i] = Math.tanh((vo.R[i] + bgm.R[i] + sfx.R[i]) * 0.92)
  }
  const rawMix = path.join(STEMS_DIR, IS_FULL ? 'full-mix-raw.wav' : 'sample-mix-raw.wav')
  await fs.writeFile(rawMix, stereoToWavBuffer(mix))
  const stats = await loudnormWav(rawMix, OUT_WAV, audioMix.targetLufs, -1.2)

  console.log(`${IS_FULL ? 'Full' : 'Sample'} audio master -> ${OUT_WAV}`)
  console.log(`Duration: ${schedule.durationSec.toFixed(2)}s (${schedule.durationFrames} frames) | S02 wipe: ${schedule.s02StartSec.toFixed(2)}s (f${schedule.s02StartFrame}) | S03 wipe: ${schedule.s03StartSec.toFixed(2)}s (f${schedule.s03StartFrame})`)
  console.log(`Pre-norm master: I=${stats.input_i} LUFS, TP=${stats.input_tp} dBTP | Target: ${audioMix.targetLufs} LUFS`)
  console.log('SFX cues:', schedule.sfx.map(s => `${s.id}@${s.timeSec.toFixed(2)}s(f${s.frame})`).join(', '))
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
