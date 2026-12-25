"""
独立渲染 Act 2（8.0s, 240 帧 @ 30fps）微距光瀑动态小片 + 75 BPM 室内乐衔接配乐 + 两遍 -14 LUFS 封装 + 4 帧接触表验收。
"""
import json
import math
import re
import subprocess
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).parent
OUT = ROOT / "out"
OUT.mkdir(parents=True, exist_ok=True)

SR = 48000
DUR = 8.0
N = int(SR * DUR)
T = np.arange(N, dtype=np.float64) / SR

NOTE = {
    "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00, "B2": 123.47,
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00,
    "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00,
    "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.25, "G5": 783.99,
    "A5": 880.00, "C6": 1046.50, "E6": 1318.51,
}


def add_stereo(bl, br, start_s, sig, gain=1.0, pan=0.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    end = min(N, i0 + len(sig))
    seg = sig[: end - i0] * gain
    ang = (pan + 1.0) * 0.25 * math.pi
    bl[i0:end] += seg * math.cos(ang)
    br[i0:end] += seg * math.sin(ang)


def soft_piano(freq, dur=3.2, bright=0.36):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / 0.014)
    env = atk * (0.65 * np.exp(-t * 1.35) + 0.35 * np.exp(-t * 0.50))
    return (
        np.sin(2 * math.pi * freq * t)
        + 0.36 * bright * np.sin(4 * math.pi * freq * t) * np.exp(-t * 2.2)
        + 0.16 * bright * np.sin(6 * math.pi * freq * t) * np.exp(-t * 3.5)
    ) * env


def warm_cello_pad(freqs, dur=3.6, swell=0.65):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = (np.minimum(1.0, t / swell) ** 1.5) * (np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.9)) ** 1.4)
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.5 * t)
    out = np.zeros(n, dtype=np.float64)
    for f in freqs:
        for dt in (-0.0018, 0.0018):
            ph = 2 * math.pi * np.cumsum(f * (1.0 + dt) * vib) / SR
            out += 0.65 * np.sin(ph) + 0.24 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph)
    return (out / max(1, len(freqs) * 2)) * env


def glass_chime(freq, dur=2.5):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 1.9)
    return (0.75 * np.sin(2 * math.pi * freq * t) + 0.22 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 4.0)) * env


def synth_audio(wav_path: Path):
    bl = np.zeros(N, dtype=np.float64)
    br = np.zeros(N, dtype=np.float64)
    for st, dur, notes, g in [
        (0.0, 3.6, ["D2", "A2", "F3", "C4", "E4"], 0.30),
        (2.8, 3.6, ["E2", "B2", "G3", "D4"],       0.32),
        (5.2, 2.8, ["F2", "C3", "A3", "E4", "G4"], 0.38),
    ]:
        add_stereo(bl, br, st, warm_cello_pad([NOTE[k] for k in notes], dur=dur), gain=g)

    for st, nk, g, pan in [
        (0.2, "D3", 0.26, -0.20), (1.0, "A4", 0.26, 0.14), (1.8, "E5", 0.28, -0.10),
        (2.4, "C5", 0.26, 0.16),  (3.2, "E3", 0.28, -0.22), (3.8, "B4", 0.28, 0.12),
        (4.4, "G5", 0.30, 0.22),  (5.2, "F3", 0.30, -0.18), (5.6, "C5", 0.30, 0.08),
        (6.2, "E5", 0.30, 0.18),  (6.8, "A5", 0.26, 0.24),
    ]:
        add_stereo(bl, br, st, soft_piano(NOTE[nk], dur=3.0), gain=g, pan=pan)

    # 3 颗新水滴错峰绽放光瀑时的柔和星芒泛音
    for st, nk, pan in [(2.1, "E5", -0.28), (2.7, "G5", -0.42), (3.3, "C6", 0.38)]:
        add_stereo(bl, br, st, glass_chime(NOTE[nk], dur=2.4), gain=0.11, pan=pan)

    # 轻量立体声混响
    wl, wr = np.zeros_like(bl), np.zeros_like(br)
    for dl, dr, g in zip([1425, 1780, 1972, 3420], [1502, 1867, 2068, 3633], [0.40, 0.34, 0.28, 0.20]):
        wl[dl:] += bl[:-dl] * g
        wr[dr:] += br[:-dr] * g
    bl = bl * 0.62 + wl * 0.38
    br = br * 0.62 + wr * 0.38

    env = np.minimum(1.0, T / 0.35) * (np.minimum(1.0, np.maximum(0.0, (DUR - T) / 0.85)) ** 1.3)
    bl *= env
    br *= env
    peak = max(np.max(np.abs(bl)), np.max(np.abs(br)), 1e-6)
    sc = (10 ** (-3.0 / 20.0)) / peak
    pcm = np.clip(np.stack([bl * sc, br * sc], axis=1) * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def main():
    wav_raw = OUT / "act2-8s-raw.wav"
    vid_silent = OUT / "act2-8s-silent.mp4"
    final = OUT / "Act2-微距水滴光瀑-8s.mp4"
    sheet = OUT / "act2-8s-contact-sheet.png"

    synth_audio(wav_raw)
    print("Audio synthesized:", wav_raw)

    # Render 240 frames via Node + Playwright
    node_code = f"""
const {{ spawn }} = require('node:child_process');
const path = require('node:path');
const {{ chromium }} = require('./projects/canton-tower/node_modules/playwright-core');
(async () => {{
  const b = await chromium.launch({{ executablePath: 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe' }});
  const p = await b.newPage({{ viewport: {{ width: 1920, height: 1080 }}, deviceScaleFactor: 1 }});
  await p.goto('file:///' + path.resolve('projects/彩虹为什么总是42度/act2-8s.html').replace(/\\\\/g, '/'), {{ waitUntil: 'networkidle' }});
  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', '30', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', {json.dumps(str(vid_silent))}
  ], {{ stdio: ['pipe', 'ignore', 'pipe'] }});
  for (let f = 0; f < 240; f++) {{
    await p.evaluate((fr) => window.renderFrame(fr, 240, 30), f);
    const buf = await p.screenshot({{ type: 'jpeg', quality: 96 }});
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f + 1) % 80 === 0) console.log('Act2 frames:', f + 1, '/ 240');
  }}
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await b.close();
  process.exit(code);
}})();
"""
    subprocess.run(["node", "-e", node_code], check=True)

    # Two-pass loudnorm mux
    p1 = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(wav_raw), "-af", "loudnorm=I=-14:TP=-1.6:LRA=9:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    st = json.loads(re.search(r"\{[\s\S]*\}", p1.stderr).group(0))
    af = (
        f"loudnorm=I=-14:TP=-1.6:LRA=9:measured_I={st['input_i']}:measured_LRA={st['input_lra']}"
        f":measured_TP={st['input_tp']}:measured_thresh={st['input_thresh']}:offset={st['target_offset']}:linear=true"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-i", str(vid_silent), "-i", str(wav_raw),
         "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
         "-af", af, "-movflags", "+faststart", str(final)],
        capture_output=True, text=True, check=True,
    )
    p3 = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(final), "-vn", "-af", "loudnorm=I=-14:TP=-1.6:LRA=9:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    fst = json.loads(re.search(r"\{[\s\S]*\}", p3.stderr).group(0))
    print(f"ACT2_LOUDNESS: I={fst['input_i']} LUFS, TP={fst['input_tp']} dBTP, LRA={fst['input_lra']} LU")

    # 2x2 Contact Sheet
    imgs = []
    for i, ts in enumerate([0.8, 2.4, 4.2, 6.2]):
        img = OUT / f"_a2_{i}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-ss", str(ts), "-i", str(final), "-frames:v", "1", "-update", "1", "-vf", "scale=960:540", str(img)],
            capture_output=True, check=True,
        )
        imgs.append(img)
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-i", str(imgs[0]), "-i", str(imgs[1]), "-i", str(imgs[2]), "-i", str(imgs[3]),
         "-filter_complex", "xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0", str(sheet)],
        capture_output=True, check=True,
    )
    for img in imgs:
        img.unlink()
    print("ACT2_SIZE_MB:", round(final.stat().st_size / 1048576, 2))
    print("ACT2_SHEET:", sheet)


if __name__ == "__main__":
    main()
