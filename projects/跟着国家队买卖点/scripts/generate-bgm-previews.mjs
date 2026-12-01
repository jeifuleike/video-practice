import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const RATE = 48_000
const FFMPEG = 'D:\\Program Files\\剪映\\10.4.0.13957\\ffmpeg.exe'
const OUT_DIR = path.resolve(import.meta.dirname, '../out/auditions')

function makeRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return (s / 0xffffffff) * 2 - 1
  }
}

function makeStereo(seconds) {
  const n = Math.ceil(seconds * RATE)
  return { L: new Float32Array(n), R: new Float32Array(n), length: n }
}

function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12)
}

function addStereo(buf, start, monoOrPair, gainL, gainR = gainL) {
  if (Array.isArray(monoOrPair)) {
    const [aL, aR] = monoOrPair
    for (let i = 0; i < aL.length && start + i < buf.length; i++) {
      if (start + i >= 0) {
        buf.L[start + i] += aL[i] * gainL
        buf.R[start + i] += aR[i] * gainR
      }
    }
  } else {
    for (let i = 0; i < monoOrPair.length && start + i < buf.length; i++) {
      if (start + i >= 0) {
        buf.L[start + i] += monoOrPair[i] * gainL
        buf.R[start + i] += monoOrPair[i] * gainR
      }
    }
  }
}

function panGains(pan, gain = 1) {
  // pan in [-1, 1]
  const angle = ((pan + 1) * Math.PI) / 4
  return [Math.cos(angle) * gain, Math.sin(angle) * gain]
}

function biquadFilter(input, type, freqHz, q = 0.707) {
  const out = new Float32Array(input.length)
  const w0 = (2 * Math.PI * Math.min(freqHz, RATE * 0.45)) / RATE
  const cosw = Math.cos(w0)
  const sinw = Math.sin(w0)
  const alpha = sinw / (2 * q)
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0
  if (type === 'lowpass') {
    b0 = (1 - cosw) / 2
    b1 = 1 - cosw
    b2 = (1 - cosw) / 2
    a0 = 1 + alpha
    a1 = -2 * cosw
    a2 = 1 - alpha
  } else if (type === 'highpass') {
    b0 = (1 + cosw) / 2
    b1 = -(1 + cosw)
    b2 = (1 + cosw) / 2
    a0 = 1 + alpha
    a1 = -2 * cosw
    a2 = 1 - alpha
  } else if (type === 'bandpass') {
    b0 = alpha
    b1 = 0
    b2 = -alpha
    a0 = 1 + alpha
    a1 = -2 * cosw
    a2 = 1 - alpha
  }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i]
    const y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
    out[i] = y0
    x2 = x1; x1 = x0; y2 = y1; y1 = y0
  }
  return out
}

// Apply time-varying low-pass muffle on a stereo region (t0..t1)
function applyMuffleWindow(stereo, t0, t1, cutoffHz = 420, dipGain = 0.62) {
  const i0 = Math.max(0, Math.floor(t0 * RATE))
  const i1 = Math.min(stereo.length, Math.floor(t1 * RATE))
  const fade = Math.floor(0.05 * RATE)
  for (const ch of [stereo.L, stereo.R]) {
    const rc = 1 / (2 * Math.PI * cutoffHz)
    const dt = 1 / RATE
    const a = dt / (rc + dt)
    let lp = ch[Math.max(0, i0 - 1)] || 0
    for (let i = i0; i < i1; i++) {
      lp += a * (ch[i] - lp)
      let mix = 1
      if (i - i0 < fade) mix = (i - i0) / fade
      else if (i1 - i < fade) mix = (i1 - i) / fade
      ch[i] = ch[i] * (1 - mix) + lp * dipGain * mix
    }
  }
}

// Simple lush stereo delay + short ambience tail
function addStereoAmbience(stereo, delaySec, feedback = 0.28, wet = 0.22) {
  const dL = Math.floor(delaySec * RATE)
  const dR = Math.floor(delaySec * 1.33 * RATE)
  const tapL = new Float32Array(stereo.length)
  const tapR = new Float32Array(stereo.length)
  for (let i = 0; i < stereo.length; i++) {
    const fbL = i >= dL ? tapR[i - dL] * feedback : 0
    const fbR = i >= dR ? tapL[i - dR] * feedback : 0
    tapL[i] = stereo.L[i] + fbL
    tapR[i] = stereo.R[i] + fbR
  }
  const wL = biquadFilter(tapL, 'lowpass', 3200, 0.7)
  const wR = biquadFilter(tapR, 'lowpass', 3200, 0.7)
  for (let i = 0; i < stereo.length; i++) {
    stereo.L[i] += wL[i] * wet
    stereo.R[i] += wR[i] * wet
  }
}

// Band-limited rich saw wave
function warmSaw(phase, harmonics = 7) {
  let v = 0
  for (let h = 1; h <= harmonics; h++) {
    v += Math.sin(phase * h) / h
  }
  return v * 0.62
}

// Drum & SFX synthesizers
function makeKick(punchHz = 155, endHz = 44, dur = 0.26) {
  const s = new Float32Array(Math.floor(dur * RATE))
  let ph = 0
  for (let i = 0; i < s.length; i++) {
    const t = i / RATE
    const f = endHz + (punchHz - endHz) * Math.exp(-t * 36)
    ph += (2 * Math.PI * f) / RATE
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 11.5)
    const click = Math.sin(2 * Math.PI * 1900 * t) * Math.exp(-t * 140) * 0.22
    s[i] = (Math.sin(ph) * 0.92 + Math.tanh(Math.sin(ph) * 1.7) * 0.28 + click) * env
  }
  return s
}

function makeSnare(rng, dur = 0.22, bright = 1.0) {
  const raw = new Float32Array(Math.floor(dur * RATE))
  for (let i = 0; i < raw.length; i++) raw[i] = rng()
  const snap = biquadFilter(raw, 'bandpass', 2400 * bright, 0.85)
  const air = biquadFilter(raw, 'highpass', 4800, 0.7)
  const out = new Float32Array(raw.length)
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE
    const body = Math.sin(2 * Math.PI * (188 * Math.exp(-t * 18) + 120) * t) * Math.exp(-t * 24) * 0.45
    const nEnv = Math.min(1, t / 0.0015) * Math.exp(-t * 19)
    out[i] = body + (snap[i] * 0.72 + air[i] * 0.35) * nEnv
  }
  return out
}

function makeClapSnap(rng, dur = 0.16) {
  const raw = new Float32Array(Math.floor(dur * RATE))
  for (let i = 0; i < raw.length; i++) raw[i] = rng()
  const bp = biquadFilter(raw, 'bandpass', 1950, 1.2)
  const out = new Float32Array(raw.length)
  const taps = [0, 0.009, 0.018, 0.026]
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE
    let e = 0
    for (const dt of taps) {
      if (t >= dt) e += Math.exp(-(t - dt) * 65) * 0.5
    }
    e += Math.exp(-t * 22) * 0.45
    const snapTone = Math.sin(2 * Math.PI * 2650 * t) * Math.exp(-t * 75) * 0.24
    out[i] = bp[i] * e + snapTone
  }
  return out
}

function makeHat(rng, dur = 0.065, open = false) {
  const len = Math.floor((open ? 0.22 : dur) * RATE)
  const raw = new Float32Array(len)
  for (let i = 0; i < len; i++) raw[i] = rng()
  const hp = biquadFilter(raw, 'highpass', 7200, 0.75)
  const decay = open ? 15 : 62
  for (let i = 0; i < len; i++) {
    const t = i / RATE
    hp[i] *= Math.min(1, t / 0.001) * Math.exp(-t * decay)
  }
  return hp
}

function makeRimTick(rng, freq = 1480) {
  const len = Math.floor(0.055 * RATE)
  const out = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    const t = i / RATE
    out[i] = (Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(2 * Math.PI * freq * 1.48 * t) * 0.25 + rng() * 0.22) * Math.exp(-t * 95)
  }
  return out
}

function makeRiser(rng, dur = 1.0, startHz = 280, endHz = 4200) {
  const len = Math.floor(dur * RATE)
  const raw = new Float32Array(len)
  for (let i = 0; i < len; i++) raw[i] = rng()
  const out = new Float32Array(len)
  let ph = 0
  let lp = 0
  for (let i = 0; i < len; i++) {
    const u = i / len
    const sweepHz = startHz * Math.pow(endHz / startHz, u * u)
    const rc = 1 / (2 * Math.PI * sweepHz)
    const a = (1 / RATE) / (rc + 1 / RATE)
    lp += a * (raw[i] - lp)
    ph += (2 * Math.PI * (140 + 480 * u * u)) / RATE
    const env = Math.pow(u, 1.8) * (u > 0.96 ? (1 - u) / 0.04 : 1)
    out[i] = ((raw[i] - lp) * 0.65 + Math.sin(ph) * 0.35) * env
  }
  return out
}

function makeBassHit(rootHz = 55, dur = 0.72) {
  const len = Math.floor(dur * RATE)
  const out = new Float32Array(len)
  let ph = 0
  for (let i = 0; i < len; i++) {
    const t = i / RATE
    const f = rootHz + rootHz * 2.2 * Math.exp(-t * 24)
    ph += (2 * Math.PI * f) / RATE
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 4.2)
    out[i] = Math.tanh((Math.sin(ph) * 1.15 + Math.sin(ph * 2) * 0.35) * 1.3) * env
  }
  return out
}

function makeStamp(rng, rootHz = 73.42) {
  const len = Math.floor(0.45 * RATE)
  const noise = new Float32Array(len)
  for (let i = 0; i < len; i++) noise[i] = rng()
  const crack = biquadFilter(noise, 'bandpass', 1350, 0.9)
  const out = new Float32Array(len)
  let ph = 0
  for (let i = 0; i < len; i++) {
    const t = i / RATE
    const f = rootHz + 150 * Math.exp(-t * 32)
    ph += (2 * Math.PI * f) / RATE
    const body = Math.tanh(Math.sin(ph) * 1.8) * Math.exp(-t * 9.5) * 0.88
    const hit = crack[i] * Math.exp(-t * 42) * 0.95
    out[i] = (body + hit) * Math.min(1, t / 0.0015)
  }
  return out
}

function makeChime(freqHz = 880, dur = 0.65) {
  const len = Math.floor(dur * RATE)
  const out = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    const t = i / RATE
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 6.5)
    out[i] = (
      Math.sin(2 * Math.PI * freqHz * t) * 0.55 +
      Math.sin(2 * Math.PI * freqHz * 2 * t) * 0.25 +
      Math.sin(2 * Math.PI * freqHz * 3 * t) * 0.12
    ) * env
  }
  return out
}

// Direction 1: 124 BPM Electro-Finance Cyber Pulse (A Minor)
function renderDirection1() {
  const bpm = 124
  const beat = 60 / bpm
  const barSec = beat * 4
  const dur = barSec * 8
  const st = makeStereo(dur)
  const rng = makeRng(1001)

  // Am -> F -> C -> G (repeated for 8 bars)
  const bassRoots = [45, 41, 48, 43, 45, 41, 48, 43]
  const chords = [
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [60, 64, 67, 71],
    [55, 59, 62, 67],
  ]
  const arpNotes = [
    [69, 72, 76, 79, 76, 72, 81, 76],
    [65, 69, 72, 76, 72, 69, 77, 72],
    [72, 76, 79, 83, 79, 76, 84, 79],
    [67, 71, 74, 79, 74, 71, 81, 74],
  ]

  const kick = makeKick(160, 46, 0.24)
  const snare = makeSnare(rng, 0.2, 1.15)
  const hatC = makeHat(rng, 0.055, false)
  const hatO = makeHat(rng, 0.18, true)

  // Pads + Bass + Arp
  const padBuf = makeStereo(dur)
  for (let bar = 0; bar < 8; bar++) {
    const chord = chords[bar % 4]
    const start = Math.floor(bar * barSec * RATE)
    const len = Math.floor(barSec * RATE)
    const boost = bar >= 4 ? 1.25 : 0.92
    for (let k = 0; k < len && start + k < dur * RATE; k++) {
      const t = (start + k) / RATE
      const local = k / RATE
      // Sidechain duck on every quarter beat
      const beatPhase = (local % beat) / beat
      const sc = 0.25 + 0.75 * Math.min(1, beatPhase / 0.28)
      const env = Math.min(1, local / 0.08) * Math.min(1, (barSec - local) / 0.06)
      let vL = 0, vR = 0
      for (let c = 0; c < chord.length; c++) {
        const hz = midiToHz(chord[c])
        vL += warmSaw(2 * Math.PI * hz * 0.997 * t, 4) * 0.045
        vR += warmSaw(2 * Math.PI * hz * 1.003 * t, 4) * 0.045
      }
      padBuf.L[start + k] += vL * env * sc * boost
      padBuf.R[start + k] += vR * env * sc * boost
    }
  }
  padBuf.L = biquadFilter(padBuf.L, 'lowpass', 1800, 0.8)
  padBuf.R = biquadFilter(padBuf.R, 'lowpass', 1800, 0.8)
  addStereo(st, 0, [padBuf.L, padBuf.R], 0.85, 0.85)

  // 16th grid: Bass, Arp, Drums (with bar 3.5..4 drop)
  const stepSec = beat / 4
  const totalSteps = 8 * 16
  const arpBuf = makeStereo(dur)

  for (let s = 0; s < totalSteps; s++) {
    const bar = Math.floor(s / 16)
    const step = s % 16
    const start = Math.floor(s * stepSec * RATE)
    const inTension = bar === 3 && step >= 8
    const postDrop = bar >= 4

    // Driving 8th bass
    if (step % 2 === 0 && !inTension) {
      const root = bassRoots[bar] + (step === 6 || step === 14 ? 12 : 0)
      const hz = midiToHz(root)
      const nLen = Math.floor(stepSec * 1.85 * RATE)
      const bass = new Float32Array(nLen)
      let ph = 0
      for (let k = 0; k < nLen; k++) {
        const t = k / RATE
        ph += (2 * Math.PI * hz) / RATE
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 9.5)
        bass[k] = (Math.sin(ph) * 0.7 + warmSaw(ph, 5) * 0.5) * env
      }
      const filt = biquadFilter(bass, 'lowpass', postDrop ? 920 : 620, 1.2)
      const g = step % 4 === 0 ? 0.34 : 0.44
      addStereo(st, start, filt, g, g)
    }

    // Shimmering financial ticker arp
    if (!inTension && (step % 2 === 0 || postDrop)) {
      const pattern = arpNotes[bar % 4]
      const note = pattern[(Math.floor(step / 2) + (step % 2)) % pattern.length] + (postDrop && step % 4 === 0 ? 12 : 0)
      const hz = midiToHz(note)
      const nLen = Math.floor(0.14 * RATE)
      const pluck = new Float32Array(nLen)
      for (let k = 0; k < nLen; k++) {
        const t = k / RATE
        const env = Math.min(1, t / 0.003) * Math.exp(-t * 20)
        pluck[k] = (Math.sin(2 * Math.PI * hz * t) * 0.72 + Math.sin(2 * Math.PI * hz * 2 * t) * 0.22) * env
      }
      const pan = ((step % 4) - 1.5) * 0.42
      const [gL, gR] = panGains(pan, postDrop ? 0.24 : 0.16)
      addStereo(arpBuf, start, pluck, gL, gR)
    }

    // Drums
    if (!inTension) {
      if (step % 4 === 0) addStereo(st, start, kick, postDrop ? 0.62 : 0.54)
      if (step === 4 || step === 12) addStereo(st, start, snare, postDrop ? 0.42 : 0.34)
      if (step % 2 === 1) {
        const [hL, hR] = panGains(0.28, postDrop ? 0.22 : 0.15)
        addStereo(st, start, step === 14 ? hatO : hatC, hL, hR)
      } else if (postDrop) {
        const [hL, hR] = panGains(-0.22, 0.1)
        addStereo(st, start, hatC, hL, hR)
      }
    } else if (step % 2 === 0) {
      // Tension ticker pulse before drop
      const tick = makeRimTick(rng, 1650 + (step - 8) * 140)
      addStereo(st, start, tick, 0.26, 0.26)
    }
  }

  addStereoAmbience(arpBuf, stepSec * 3, 0.34, 0.32)
  addStereo(st, 0, [arpBuf.L, arpBuf.R], 0.9, 0.9)

  // Pre-payoff muffle + riser into Bar 5 drop (barSec * 4)
  const dropTime = barSec * 4
  applyMuffleWindow(st, dropTime - beat * 2, dropTime, 440, 0.55)
  const riser = makeRiser(rng, beat * 2, 260, 5200)
  addStereo(st, Math.floor((dropTime - beat * 2) * RATE), riser, 0.36, 0.36)

  // Payoff beat-locked Bass-Hit + Chime right on Bar 5 Beat 1
  addStereo(st, Math.floor(dropTime * RATE), makeBassHit(midiToHz(33), 0.78), 0.65, 0.65)
  const chime = makeChime(midiToHz(81), 0.75)
  addStereo(st, Math.floor(dropTime * RATE), chime, 0.24, 0.32)

  return finishStereo(st, 0.03, 0.45)
}

// Direction 2: 118 BPM Dark Investigative Suspense Strings & Heavy Beat (D Minor)
function renderDirection2() {
  const bpm = 118
  const beat = 60 / bpm
  const barSec = beat * 4
  const dur = barSec * 8
  const st = makeStereo(dur)
  const rng = makeRng(2002)

  // Dm -> Bb -> Gm -> A -> Dm -> Bb -> C -> Dm
  const roots = [38, 34, 43, 45, 38, 34, 36, 38]
  const chords = [
    [50, 57, 62, 65],
    [46, 53, 58, 62],
    [55, 58, 62, 67],
    [57, 61, 64, 69],
    [50, 57, 62, 65],
    [46, 53, 58, 62],
    [48, 55, 60, 64],
    [50, 57, 62, 69],
  ]

  const kick = makeKick(125, 40, 0.32)
  const snare = makeSnare(rng, 0.24, 0.78)
  const rim = makeRimTick(rng, 1180)

  // Dark cello/string ensemble drone
  const strBuf = makeStereo(dur)
  for (let bar = 0; bar < 8; bar++) {
    const chord = chords[bar]
    const start = Math.floor(bar * barSec * RATE)
    const len = Math.floor(barSec * RATE)
    const intensity = bar >= 4 ? 1.35 : 0.9
    for (let k = 0; k < len && start + k < dur * RATE; k++) {
      const t = (start + k) / RATE
      const local = k / RATE
      const vib = 1 + 0.0028 * Math.sin(2 * Math.PI * 5.2 * t)
      const env = Math.min(1, local / 0.18) * Math.min(1, (barSec - local) / 0.1)
      let vL = 0, vR = 0
      for (let i = 0; i < chord.length; i++) {
        const hz = midiToHz(chord[i]) * vib
        const w = i === 0 ? 0.095 : 0.048
        vL += warmSaw(2 * Math.PI * hz * 0.9985 * t, 6) * w
        vR += warmSaw(2 * Math.PI * hz * 1.0015 * t, 6) * w
      }
      strBuf.L[start + k] += vL * env * intensity
      strBuf.R[start + k] += vR * env * intensity
    }
  }
  strBuf.L = biquadFilter(strBuf.L, 'lowpass', 1450, 0.75)
  strBuf.R = biquadFilter(strBuf.R, 'lowpass', 1450, 0.75)
  addStereoAmbience(strBuf, beat * 0.75, 0.35, 0.28)
  addStereo(st, 0, [strBuf.L, strBuf.R], 0.92, 0.92)

  // Spiccato ostinato + Felt piano + Cinematic percussion
  const eighth = beat / 2
  const totalEighths = 8 * 8
  const motifBuf = makeStereo(dur)
  const spiccatoPattern = [0, 7, 12, 7, 10, 7, 12, 7]

  for (let e = 0; e < totalEighths; e++) {
    const bar = Math.floor(e / 8)
    const step = e % 8
    const start = Math.floor(e * eighth * RATE)
    const inTension = bar === 3 && step >= 4
    const postDrop = bar >= 4
    const root = roots[bar]

    // Spiccato plucked cello/viola ostinato
    if (!inTension) {
      const midi = root + 12 + spiccatoPattern[step]
      const hz = midiToHz(midi)
      const nLen = Math.floor(0.22 * RATE)
      const pluck = new Float32Array(nLen)
      for (let k = 0; k < nLen; k++) {
        const t = k / RATE
        const env = Math.min(1, t / 0.005) * Math.exp(-t * 14)
        pluck[k] = (warmSaw(2 * Math.PI * hz * t, 6) * 0.7 + Math.sin(2 * Math.PI * hz * t) * 0.4) * env
      }
      const filt = biquadFilter(pluck, 'lowpass', postDrop ? 2100 : 1250, 1.1)
      const [gL, gR] = panGains(step % 2 === 0 ? -0.26 : 0.26, postDrop ? 0.28 : 0.2)
      addStereo(motifBuf, start, filt, gL, gR)
    }

    // Haunting felt piano strikes on bar beats 0 and 3
    if (!inTension && (step === 0 || step === 3 || (postDrop && step === 6))) {
      const pMidi = chords[bar][step === 0 ? 3 : step === 3 ? 2 : 1] + 12
      const hz = midiToHz(pMidi)
      const nLen = Math.floor(0.95 * RATE)
      const piano = new Float32Array(nLen)
      for (let k = 0; k < nLen; k++) {
        const t = k / RATE
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 3.4)
        piano[k] = (Math.sin(2 * Math.PI * hz * t) * 0.72 + Math.sin(2 * Math.PI * hz * 2 * t) * 0.16) * env
      }
      const [gL, gR] = panGains(step === 3 ? 0.35 : -0.25, 0.19)
      addStereo(motifBuf, start, piano, gL, gR)
    }

    // Heartbeat / thriller percussion
    if (!inTension) {
      if (step === 0 || step === 3 || (postDrop && step === 4)) {
        addStereo(st, start, kick, step === 0 ? 0.64 : 0.45)
      }
      if (step === 2 || step === 6) {
        const [rL, rR] = panGains(step === 2 ? -0.3 : 0.3, postDrop ? 0.24 : 0.18)
        addStereo(st, start, rim, rL, rR)
      }
      if (postDrop && (step === 4 || step === 7)) {
        addStereo(st, start, snare, step === 4 ? 0.38 : 0.24)
      }
    }
  }

  addStereoAmbience(motifBuf, beat * 0.5, 0.38, 0.35)
  addStereo(st, 0, [motifBuf.L, motifBuf.R], 0.95, 0.95)

  // Pre-payoff dark muffle vacuum + riser swell into Bar 5 drop
  const dropTime = barSec * 4
  applyMuffleWindow(st, dropTime - beat * 2, dropTime, 380, 0.48)
  const riser = makeRiser(rng, beat * 2, 180, 3200)
  addStereo(st, Math.floor((dropTime - beat * 2) * RATE), riser, 0.34, 0.34)

  // Heavy Stamp + Cinematic Sub Bass-Hit on Bar 5 Beat 1
  addStereo(st, Math.floor(dropTime * RATE), makeStamp(rng, midiToHz(38)), 0.72, 0.72)
  addStereo(st, Math.floor(dropTime * RATE), makeBassHit(midiToHz(26), 0.95), 0.56, 0.56)

  return finishStereo(st, 0.04, 0.5)
}

// Direction 3: 122 BPM Punchy Short-Video Groove (E Minor / G Major, vocal-friendly pocket)
function renderDirection3() {
  const bpm = 122
  const beat = 60 / bpm
  const barSec = beat * 4
  const dur = barSec * 8
  const st = makeStereo(dur)
  const rng = makeRng(3003)

  // Em -> C -> G -> D (bouncy modern explainer progression)
  const roots = [40, 36, 43, 38, 40, 36, 43, 38]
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

  const stepSec = beat / 4
  const totalSteps = 8 * 16
  const keysBuf = makeStereo(dur)

  for (let s = 0; s < totalSteps; s++) {
    const bar = Math.floor(s / 16)
    const step = s % 16
    const start = Math.floor(s * stepSec * RATE)
    const inTension = bar === 3 && step >= 8
    const postDrop = bar >= 4
    const root = roots[bar]

    if (!inTension) {
      // Syncopated snappy kick
      if (step === 0 || step === 6 || step === 10 || (postDrop && step === 14)) {
        addStereo(st, start, kick, step === 0 ? 0.66 : 0.52)
      }
      // Crisp snap/clap on 2 & 4
      if (step === 4 || step === 12) {
        addStereo(st, start, clap, postDrop ? 0.52 : 0.44)
      }
      // Shuffled ghost hats
      if (step % 2 === 0) {
        const [hL, hR] = panGains(-0.24, postDrop ? 0.19 : 0.13)
        addStereo(st, start, hatC, hL, hR)
      } else if (step === 7 || step === 15) {
        const [hL, hR] = panGains(0.32, 0.18)
        addStereo(st, start, step === 15 ? hatO : hatC, hL, hR)
      }
      // Playful woodblock accents
      if (step === 3 || step === 11) {
        const [wL, wR] = panGains(step === 3 ? 0.4 : -0.4, postDrop ? 0.2 : 0.14)
        addStereo(st, start, wood, wL, wR)
      }
      // Bouncy muted funk-tech bassline (low register, zero vocal clash)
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
        addStereo(st, start, filt, 0.5, 0.5)
      }
      // Minimal electric piano offbeat stabs (warm, carved gently so voice shines)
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
        const [kL, kR] = panGains(step === 2 ? -0.35 : 0.35, postDrop ? 0.36 : 0.28)
        addStereo(keysBuf, start, warm, kL, kR)
      }
    } else {
      // Snappy 16th-note percussion fill then 2-step silence pocket!
      if (step >= 8 && step <= 13) {
        const fillHit = makeRimTick(rng, 780 + (step - 8) * 160)
        const [fL, fR] = panGains((step - 10.5) * 0.22, 0.32)
        addStereo(st, start, fillHit, fL, fR)
      }
    }
  }

  addStereoAmbience(keysBuf, stepSec * 3, 0.26, 0.24)
  addStereo(st, 0, [keysBuf.L, keysBuf.R], 0.9, 0.9)

  // Rising whoosh into 1/8th breath pocket, then pop-drop on Bar 5 Beat 1
  const dropTime = barSec * 4
  const riser = makeRiser(rng, beat * 1.5, 420, 6200)
  addStereo(st, Math.floor((dropTime - beat * 1.75) * RATE), riser, 0.32, 0.32)
  addStereo(st, Math.floor(dropTime * RATE), makeBassHit(midiToHz(28), 0.62), 0.62, 0.62)
  addStereo(st, Math.floor(dropTime * RATE), makeChime(midiToHz(76), 0.48), 0.28, 0.24)

  return finishStereo(st, 0.02, 0.38)
}

function finishStereo(st, fadeInSec, fadeOutSec) {
  // Gentle saturation + normalize
  let peak = 0
  for (let i = 0; i < st.length; i++) {
    st.L[i] = Math.tanh(st.L[i] * 1.1)
    st.R[i] = Math.tanh(st.R[i] * 1.1)
    peak = Math.max(peak, Math.abs(st.L[i]), Math.abs(st.R[i]))
  }
  const g = peak > 0 ? 0.86 / peak : 1
  const fi = Math.floor(fadeInSec * RATE)
  const fo = Math.floor(fadeOutSec * RATE)
  for (let i = 0; i < st.length; i++) {
    let env = 1
    if (i < fi) env *= i / fi
    if (st.length - 1 - i < fo) env *= (st.length - 1 - i) / fo
    st.L[i] *= g * env
    st.R[i] *= g * env
  }
  return st
}

function stereoToWav(st) {
  const data = Buffer.alloc(st.length * 4)
  for (let i = 0; i < st.length; i++) {
    const l = Math.max(-1, Math.min(1, st.L[i]))
    const r = Math.max(-1, Math.min(1, st.R[i]))
    data.writeInt16LE(Math.round(l * 32767), i * 4)
    data.writeInt16LE(Math.round(r * 32767), i * 4 + 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(2, 22) // Stereo
  header.writeUInt32LE(RATE, 24)
  header.writeUInt32LE(RATE * 4, 28)
  header.writeUInt16LE(4, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

async function encodeLoudnormWav(rawWavPath, finalWavPath) {
  const { stderr } = await run(FFMPEG, [
    '-hide_banner',
    '-i', rawWavPath,
    '-af', 'loudnorm=I=-14:TP=-1:LRA=8:print_format=json',
    '-f', 'null',
    'NUL',
  ])
  const match = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/)
  let af = 'loudnorm=I=-14:TP=-1:LRA=8'
  if (match) {
    const m = JSON.parse(match[0])
    af = `loudnorm=I=-14:TP=-1:LRA=8:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
  }
  await run(FFMPEG, [
    '-y',
    '-hide_banner',
    '-i', rawWavPath,
    '-af', af,
    '-c:a', 'pcm_s16le',
    '-ar', '48000',
    finalWavPath,
  ])
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const tracks = [
    ['bgm-1-cyber-pulse', renderDirection1],
    ['bgm-2-dark-suspense', renderDirection2],
    ['bgm-3-punchy-beat', renderDirection3],
  ]
  for (const [slug, fn] of tracks) {
    const st = fn()
    const wavPath = path.join(OUT_DIR, `${slug}.tmp.wav`)
    const outPath = path.join(OUT_DIR, `${slug}.wav`)
    await fs.writeFile(wavPath, stereoToWav(st))
    await encodeLoudnormWav(wavPath, outPath)
    await fs.rm(wavPath, { force: true })
    const stat = await fs.stat(outPath)
    console.log(`${slug}.wav: ${stat.size} bytes, ${(st.length / RATE).toFixed(2)}s -> ${outPath}`)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
