"""
独立渲染 Act 3（10.0s, 300 帧 @ 30fps）雨后黄昏双彩虹动态小片 + 75 BPM 终章室内乐 + 两遍 -14 LUFS 封装 + 4 帧接触表验收。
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
DUR = 10.0
N = int(SR * DUR)
T = np.arange(N, dtype=np.float64) / SR

NOTE = {
    "C2": 65.41, "F2": 87.31, "G2": 98.00, "A2": 110.00, "B2": 123.47,
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50, "E6": 1318.51,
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


def soft_piano(freq, dur=3.8, bright=0.38):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / 0.015)
    env = atk * (0.62 * np.exp(-t * 1.2) + 0.38 * np.exp(-t * 0.45))
    return (
        np.sin(2 * math.pi * freq * t)
        + 0.36 * bright * np.sin(4 * math.pi * freq * t) * np.exp(-t * 2.1)
        + 0.16 * bright * np.sin(6 * math.pi * freq * t) * np.exp(-t * 3.4)
    ) * env


def warm_cello_pad(freqs, dur=4.0, swell=0.8):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = (np.minimum(1.0, t / swell) ** 1.5) * (np.minimum(1.0, np.maximum(0.0, (dur - t) / 1.1)) ** 1.4)
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.4 * t)
    out = np.zeros(n, dtype=np.float64)
    for f in freqs:
        for dt in (-0.0018, 0.0018):
            ph = 2 * math.pi * np.cumsum(f * (1.0 + dt) * vib) / SR
            out += 0.65 * np.sin(ph) + 0.24 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph)
    return (out / max(1, len(freqs) * 2)) * env


def glass_chime(freq, dur=3.2):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 1.7)
    return (0.75 * np.sin(2 * math.pi * freq * t) + 0.22 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 3.8)) * env


def synth_audio(wav_path: Path):
    bl = np.zeros(N, dtype=np.float64)
    br = np.zeros(N, dtype=np.float64)
    # 终章饱满温暖和声：Cmaj9 -> Fmaj9 -> Am9 -> Cmaj9 落幕
    for st, dur, notes, g in [
        (0.0, 3.8, ["C2", "G2", "E3", "B3", "D4"],      0.42),
        (3.2, 3.8, ["F2", "C3", "A3", "E4", "G4"],      0.44),
        (6.4, 3.6, ["C2", "G2", "E3", "B3", "G4"],      0.30),
    ]:
        add_stereo(bl, br, st, warm_cello_pad([NOTE[k] for k in notes], dur=dur), gain=g)

    for st, nk, g, pan in [
        (0.2, "C2", 0.34, -0.18), (0.2, "G3", 0.30, -0.10), (0.2, "E4", 0.32, 0.08), (0.2, "B4", 0.34, 0.18),
        (1.0, "C5", 0.32, 0.22),  (1.8, "E5", 0.34, -0.08), (2.6, "G5", 0.32, 0.16),
        (3.2, "F2", 0.36, -0.16), (3.2, "C4", 0.30, -0.08), (3.2, "A4", 0.34, 0.12), (3.2, "E5", 0.36, 0.22),
        (4.2, "G5", 0.32, 0.20),  (5.0, "A5", 0.32, 0.12),  (5.8, "G5", 0.28, -0.06),
        (6.4, "C3", 0.28, -0.16), (6.4, "G4", 0.26, 0.06),  (7.2, "B4", 0.24, 0.14), (8.0, "E5", 0.20, 0.20),
    ]:
        add_stereo(bl, br, st, soft_piano(NOTE[nk], dur=3.6), gain=g, pan=pan)

    # 1.2s 主虹苏醒柔和风铃泛音扫弦
    for idx, nk in enumerate(["C5", "E5", "G5", "B5", "C6", "E6"]):
        add_stereo(bl, br, 1.15 + idx * 0.085, glass_chime(NOTE[nk], dur=3.2), gain=0.095, pan=-0.45 + idx * 0.18)

    wl, wr = np.zeros_like(bl), np.zeros_like(br)
    for dl, dr, g in zip([1425, 1780, 1972, 3420, 5230], [1502, 1867, 2068, 3633, 5610], [0.42, 0.36, 0.30, 0.22, 0.15]):
        wl[dl:] += bl[:-dl] * g
        wr[dr:] += br[:-dr] * g
    bl = bl * 0.58 + wl * 0.42
    br = br * 0.58 + wr * 0.42

    env = np.minimum(1.0, T / 0.45) * (np.minimum(1.0, np.maximum(0.0, (DUR - T) / 1.35)) ** 1.35)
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
    wav_raw = OUT / "act3-10s-raw.wav"
    vid_silent = OUT / "act3-10s-silent.mp4"
    final = OUT / "Act3-雨后黄昏双彩虹-10s.mp4"
    sheet = OUT / "act3-10s-contact-sheet.png"

    synth_audio(wav_raw)
    print("Audio synthesized:", wav_raw)

    node_code = f"""
const {{ spawn }} = require('node:child_process');
const path = require('node:path');
const {{ chromium }} = require('./projects/canton-tower/node_modules/playwright-core');
(async () => {{
  const b = await chromium.launch({{ executablePath: 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe' }});
  const p = await b.newPage({{ viewport: {{ width: 1920, height: 1080 }}, deviceScaleFactor: 1 }});
  await p.goto('file:///' + path.resolve('projects/彩虹为什么总是42度/act3-10s.html').replace(/\\\\/g, '/'), {{ waitUntil: 'networkidle' }});
  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', '30', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', {json.dumps(str(vid_silent))}
  ], {{ stdio: ['pipe', 'ignore', 'pipe'] }});
  for (let f = 0; f < 300; f++) {{
    await p.evaluate((fr) => window.renderFrame(fr, 300, 30), f);
    const buf = await p.screenshot({{ type: 'jpeg', quality: 96 }});
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f + 1) % 100 === 0) console.log('Act3 frames:', f + 1, '/ 300');
  }}
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await b.close();
  process.exit(code);
}})();
"""
    subprocess.run(["node", "-e", node_code], check=True)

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
    print(f"ACT3_LOUDNESS: I={fst['input_i']} LUFS, TP={fst['input_tp']} dBTP, LRA={fst['input_lra']} LU")

    imgs = []
    for i, ts in enumerate([0.8, 3.6, 5.8, 8.2]):
        img = OUT / f"_a3_{i}.png"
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
    print("ACT3_SIZE_MB:", round(final.stat().st_size / 1048576, 2))
    print("ACT3_SHEET:", sheet)


if __name__ == "__main__":
    main()
