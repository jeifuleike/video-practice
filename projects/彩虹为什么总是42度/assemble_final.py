"""
将已分别验收通过的 Act 1 (15.0s) + Act 2 (7.5s) + Act 3 (9.5s) 合并为 32.0s (960 帧 @ 30fps) 终版全片：
- 直接复用 sample-16s.html / act2-8s.html / act3-10s.html，自动消除内部接缝黑幕
- 合成唯一一条 32.0s (10 小节 @ 75 BPM) 全程不断拍立体声室内乐母带
- 两遍 ffmpeg loudnorm (I=-14, TP=-1.6) 封装并复测终版 MP4 响度
- 自动生成 9 帧全览接触表 + 2 处节间接缝连贯性拼图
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
DUR = 32.0  # 10 bars @ 75 BPM (3.2s/bar) = 960 frames @ 30fps
N = int(SR * DUR)
T = np.arange(N, dtype=np.float64) / SR

NOTE = {
    "C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00, "B2": 123.47,
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "E6": 1318.51,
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


def soft_piano(freq, dur=3.4, bright=0.36):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / 0.014)
    env = atk * (0.64 * np.exp(-t * 1.3) + 0.36 * np.exp(-t * 0.48))
    return (
        np.sin(2 * math.pi * freq * t)
        + 0.36 * bright * np.sin(4 * math.pi * freq * t) * np.exp(-t * 2.1)
        + 0.16 * bright * np.sin(6 * math.pi * freq * t) * np.exp(-t * 3.4)
        + 0.06 * bright * np.sin(8 * math.pi * freq * t) * np.exp(-t * 4.8)
    ) * env


def warm_cello_pad(freqs, dur=3.7, swell=0.7):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = (np.minimum(1.0, t / swell) ** 1.5) * (np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.95)) ** 1.4)
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.5 * t)
    out = np.zeros(n, dtype=np.float64)
    for f in freqs:
        for dt in (-0.0018, 0.0018):
            ph = 2 * math.pi * np.cumsum(f * (1.0 + dt) * vib) / SR
            out += 0.65 * np.sin(ph) + 0.24 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph)
    return (out / max(1, len(freqs) * 2)) * env


def water_droplet_sfx(base_f=680.0):
    dur = 0.24
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    ph = 2 * math.pi * np.cumsum(base_f * np.exp(t * 6.5)) / SR
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 24.0)
    return np.sin(ph) * env


def glass_chime(freq, dur=2.8):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 1.8)
    return (0.75 * np.sin(2 * math.pi * freq * t) + 0.22 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 3.8)) * env


def synth_full_audio(wav_path: Path):
    bl = np.zeros(N, dtype=np.float64)
    br = np.zeros(N, dtype=np.float64)

    # 10 小节无缝温暖室内乐进行（75 BPM, 每小节 3.2s = 32.0s）
    chords = [
        (0.0,  3.6, ["A2", "E3", "C4"],                  0.24),  # Bar 1: Act 1 单滴苏醒
        (3.2,  3.6, ["F2", "C3", "A3", "E4"],            0.27),  # Bar 2: 扫角 42.37°
        (6.4,  3.6, ["C2", "G2", "E3", "B3"],            0.32),  # Bar 3: 11 束光流蓄力
        (9.6,  3.7, ["F2", "C3", "A3", "E4", "G4"],      0.43),  # Bar 4: Act 1 虹彩绽放！
        (12.8, 3.6, ["D2", "A2", "F3", "C4", "E4"],      0.34),  # Bar 5: 衔接 Act 2 拉远
        (16.0, 3.6, ["E2", "B2", "G3", "D4"],            0.31),  # Bar 6: Act 2 雨后光瀑群
        (19.2, 3.6, ["F2", "C3", "A3", "E4", "G4"],      0.35),  # Bar 7: 4 道光瀑交织
        (22.4, 3.6, ["G2", "D3", "B3", "E4", "A4"],      0.34),  # Bar 8: Act 3 融雾退场+破云光照下
        (25.6, 3.8, ["C2", "G2", "E3", "B3", "D4", "G4"], 0.46), # Bar 9: 42° 微光成虹终极高潮！
        (28.8, 3.2, ["C2", "G2", "E3", "B3", "G4"],      0.28),  # Bar 10: 湖面倒影余韵落幕
    ]
    for st, dur, notes, g in chords:
        add_stereo(bl, br, st, warm_cello_pad([NOTE[k] for k in notes], dur=dur), gain=g)

    arps = [
        # Act 1 (0–15.0s)
        (0.4, "E4", 0.22, -0.18), (1.2, "A4", 0.24, 0.12), (2.0, "B4", 0.24, -0.10), (2.8, "C5", 0.26, 0.16),
        (3.2, "F3", 0.24, -0.25), (3.6, "C4", 0.22, -0.12), (4.0, "A4", 0.26, 0.14), (4.8, "E5", 0.28, 0.22),
        (5.6, "D5", 0.26, 0.08),  (6.0, "C5", 0.28, -0.05),
        (6.4, "C3", 0.28, -0.25), (6.8, "G3", 0.24, -0.14), (7.2, "E4", 0.28, 0.06), (7.6, "G4", 0.28, 0.16),
        (8.0, "B4", 0.30, -0.10), (8.4, "C5", 0.32, 0.12),  (8.8, "E5", 0.34, 0.20), (9.2, "G5", 0.36, 0.26),
        (9.6, "F2", 0.36, -0.15), (9.6, "C4", 0.32, -0.10), (9.6, "A4", 0.34, 0.12), (9.6, "E5", 0.38, 0.22),
        (10.4, "G5", 0.32, 0.25), (11.2, "A5", 0.34, 0.18), (12.0, "E5", 0.30, -0.08),
        # 衔接 & Act 2 (15.0–22.5s)
        (12.8, "D3", 0.26, -0.20), (13.6, "A4", 0.26, 0.10), (14.4, "F4", 0.24, -0.08), (15.2, "E4", 0.26, 0.14),
        (16.0, "E3", 0.26, -0.22), (16.8, "B4", 0.28, 0.16), (17.6, "D5", 0.28, -0.12), (18.4, "G5", 0.30, 0.22),
        (19.2, "F3", 0.28, -0.20), (20.0, "C5", 0.30, 0.10), (20.8, "E5", 0.30, -0.10), (21.6, "A5", 0.30, 0.20),
        # Act 3 (22.5–32.0s)
        (22.4, "G3", 0.28, -0.22), (23.2, "D4", 0.26, -0.10), (24.0, "B4", 0.30, 0.12), (24.8, "E5", 0.32, 0.20),
        (25.6, "C2", 0.38, -0.18), (25.6, "G3", 0.32, -0.12), (25.6, "E4", 0.34, 0.08), (25.6, "C5", 0.38, 0.18), (25.6, "G5", 0.38, 0.26),
        (26.6, "E5", 0.32, -0.08), (27.4, "D5", 0.30, 0.12),  (28.2, "C5", 0.28, -0.06),
        (28.8, "C3", 0.26, -0.16), (28.8, "G4", 0.24, 0.08),  (29.6, "B4", 0.22, 0.16), (30.4, "E5", 0.18, 0.20),
    ]
    for st, nk, g, pan in arps:
        bright = 0.44 if (9.5 <= st <= 12.6 or 25.5 <= st <= 28.6) else 0.33
        add_stereo(bl, br, st, soft_piano(NOTE[nk], dur=3.4, bright=bright), gain=g, pan=pan)

    # 精准卡点光学拟声
    add_stereo(bl, br, 0.65, water_droplet_sfx(680.0), gain=0.22, pan=0.26)
    add_stereo(bl, br, 5.95, glass_chime(NOTE["E6"], dur=2.2), gain=0.14, pan=0.22)
    for idx, nk in enumerate(["C5", "E5", "G5", "C6"]):
        add_stereo(bl, br, 9.58 + idx * 0.045, glass_chime(NOTE[nk], dur=2.6), gain=0.12, pan=-0.25 + idx * 0.18)
    # Act 2 三颗新水滴依次绽放光瀑泛音 (15.0 + 2.1 / 2.7 / 3.3)
    for st, nk, pan in [(17.1, "E5", -0.28), (17.7, "G5", -0.42), (18.3, "C6", 0.38)]:
        add_stereo(bl, br, st, glass_chime(NOTE[nk], dur=2.4), gain=0.11, pan=pan)
    # Act 3 阳光照入雨雾、42° 微光星尘成虹扫弦 (22.5 + 3.2 = 25.7s)
    for idx, nk in enumerate(["C5", "D5", "E5", "G5", "A5", "B5", "C6", "E6"]):
        add_stereo(bl, br, 25.65 + idx * 0.065, glass_chime(NOTE[nk], dur=3.2), gain=0.10, pan=-0.48 + idx * 0.15)

    # 立体声音乐厅混响
    wl, wr = np.zeros_like(bl), np.zeros_like(br)
    for dl, dr, g in zip([1425, 1780, 1972, 3420, 5230], [1502, 1867, 2068, 3633, 5610], [0.42, 0.36, 0.30, 0.22, 0.15]):
        wl[dl:] += bl[:-dl] * g
        wr[dr:] += br[:-dr] * g
    bl = bl * 0.59 + wl * 0.41
    br = br * 0.59 + wr * 0.41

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
    wav_raw = OUT / "final-32s-raw.wav"
    vid_silent = OUT / "final-32s-silent.mp4"
    final = OUT / "为什么彩虹总是42度-终版.mp4"
    sheet = OUT / "final-32s-contact-sheet.png"
    seams = OUT / "final-32s-seams.png"

    synth_full_audio(wav_raw)
    print("Audio master synthesized:", wav_raw)

    # 分别渲染三节无声视频，再用 0.80s 柔和光学溶切 (xfade) 无缝衔接，彻底消除硬拼感！
    # 总时长 = 15.4 + 8.0 + 10.2 - 0.8 - 0.8 = 32.0s (与 32.0s 单轨母带严丝合缝)
    s1_mp4 = OUT / "_seg_s01.mp4"
    s2_mp4 = OUT / "_seg_s02.mp4"
    s3_mp4 = OUT / "_seg_s03.mp4"

    node_code = f"""
const {{ spawn }} = require('node:child_process');
const path = require('node:path');
const {{ chromium }} = require('./projects/canton-tower/node_modules/playwright-core');

function openEncoder(outPath) {{
  return spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', '30', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    outPath
  ], {{ stdio: ['pipe', 'ignore', 'pipe'] }});
}}

async function renderSeg(page, htmlFile, outPath, totalOutFrames, evalFn) {{
  await page.goto('file:///' + path.resolve('projects/彩虹为什么总是42度/' + htmlFile).replace(/\\\\/g, '/'), {{ waitUntil: 'networkidle' }});
  const ff = openEncoder(outPath);
  for (let f = 0; f < totalOutFrames; f++) {{
    await page.evaluate(evalFn, f);
    const buf = await page.screenshot({{ type: 'jpeg', quality: 96 }});
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f + 1) % 150 === 0 || f === totalOutFrames - 1) console.log(htmlFile, f + 1, '/', totalOutFrames);
  }}
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code !== 0) process.exit(code);
}}

(async () => {{
  const b = await chromium.launch({{ executablePath: 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe' }});
  const p = await b.newPage({{ viewport: {{ width: 1920, height: 1080 }}, deviceScaleFactor: 1 }});

  // S01 / S02 若已有缓存直接复用（秒级仅重渲 S03！）
  const fs = require('node:fs');
  if (!fs.existsSync({json.dumps(str(s1_mp4))})) {{
    await renderSeg(p, 'sample-16s.html', {json.dumps(str(s1_mp4))}, 462, (fr) => {{
      window.renderFrame(Math.min(fr, 450), 480, 30);
      document.getElementById('curtain').style.opacity = fr < 14 ? (1 - fr / 14).toFixed(3) : '0';
      if (fr >= 420) {{
        const k = Math.max(0, 1 - (fr - 420) / 30);
        document.getElementById('metrics').style.opacity = k.toFixed(3);
      }}
    }});
  }} else {{ console.log('Reuse cached S01'); }}

  if (!fs.existsSync({json.dumps(str(s2_mp4))})) {{
    await renderSeg(p, 'act2-8s.html', {json.dumps(str(s2_mp4))}, 240, (fr) => {{
      window.renderFrame(fr, 240, 30);
      document.getElementById('curtain').style.opacity = '0';
    }});
  }} else {{ console.log('Reuse cached S02'); }}

  // 每次仅重渲最新改动的 S03 (9.75s = 293 frames，配合 0.35s 同位微溶使总时长精准 32.0s 且零重影！)
  await renderSeg(p, 'act3-10s.html', {json.dumps(str(s3_mp4))}, 293, (fr) => {{
    const mapped = (fr / 292) * 299;
    window.renderFrame(mapped, 300, 30);
  }});

  await b.close();
}})();
"""
    subprocess.run(["node", "-e", node_code], check=True)

    # 一二幕 0.80s 柔和溶切 (offset 14.60)；二三幕 0.35s 同位微溶 (offset 22.25) -> 总长 32.0s
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner",
            "-i", str(s1_mp4), "-i", str(s2_mp4), "-i", str(s3_mp4),
            "-filter_complex",
            "[0:v][1:v]xfade=transition=fade:duration=0.80:offset=14.60[v01];"
            "[v01][2:v]xfade=transition=fade:duration=0.35:offset=22.25,format=yuv420p[vout]",
            "-map", "[vout]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "16",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-movflags", "+faststart", str(vid_silent),
        ],
        capture_output=True, text=True, check=True,
    )

    # 两遍 loudnorm 封装终版 MP4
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

    # 复测终版 MP4 响度 (-vn)
    p3 = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(final), "-vn", "-af", "loudnorm=I=-14:TP=-1.6:LRA=9:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    fst = json.loads(re.search(r"\{[\s\S]*\}", p3.stderr).group(0))
    print(f"FINAL_LOUDNESS: I={fst['input_i']} LUFS, TP={fst['input_tp']} dBTP, LRA={fst['input_lra']} LU")

    # 1) 9 帧全片节奏接触表
    times = [1.8, 4.6, 7.8, 12.2, 16.4, 20.5, 24.0, 27.6, 30.2]
    imgs = []
    for i, ts in enumerate(times):
        img = OUT / f"_fin_{i}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-ss", str(ts), "-i", str(final), "-frames:v", "1", "-update", "1", "-vf", "scale=640:360", str(img)],
            capture_output=True, check=True,
        )
        imgs.append(img)
    cmd = ["ffmpeg", "-y", "-hide_banner"]
    for img in imgs:
        cmd += ["-i", str(img)]
    cmd += ["-filter_complex", "xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3", str(sheet)]
    subprocess.run(cmd, capture_output=True, check=True)
    for img in imgs:
        img.unlink()

    # 2) 2 处节间接缝拼图（S01末|S02首 和 S02末|S03首）
    seam_ts = [14.95, 15.05, 22.35, 22.65]
    simgs = []
    for i, ts in enumerate(seam_ts):
        img = OUT / f"_seam_{i}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-ss", str(ts), "-i", str(final), "-frames:v", "1", "-update", "1", "-vf", "scale=960:540", str(img)],
            capture_output=True, check=True,
        )
        simgs.append(img)
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-i", str(simgs[0]), "-i", str(simgs[1]), "-i", str(simgs[2]), "-i", str(simgs[3]),
         "-filter_complex", "xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0", str(seams)],
        capture_output=True, check=True,
    )
    for img in simgs:
        img.unlink()

    print("FINAL_SIZE_MB:", round(final.stat().st_size / 1048576, 2))
    print("FINAL_MP4:", final)


if __name__ == "__main__":
    main()
