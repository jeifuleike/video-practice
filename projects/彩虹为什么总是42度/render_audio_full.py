"""
为《为什么彩虹总是 42°》38.4 秒完整版（12 小节 @ 75 BPM）合成全程单轨不间断室内乐配乐 + 光学拟声：
- Bars 1–5 (0.0–16.0s): 微观水滴（Am -> Fmaj7 -> Cmaj7 -> Fmaj9 首次绽放 -> Dm9 柔和过渡）
- Bars 6–8 (16.0–25.6s): 镜头拉远成漫天雨幕 + 42° 锥面扫出（Em7 -> Fmaj7 -> G6 弦乐铺展蓄力）
- Bars 9–10 (25.6–32.0s): 天穹丝绒彩虹弧终极高潮（Cmaj9 -> Fmaj9 丰满大提琴 + 钢琴主和弦 + 竖琴虹彩扫弦）
- Bars 11–12 (32.0–38.4s): 星夜彩虹余韵（Am9 -> Cmaj9 极简钢琴高音余韵自然消散）
"""
import math
import wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 38.4
N = int(SR * DUR)
T = np.arange(N, dtype=np.float64) / SR

NOTE = {
    "C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00,
    "B2": 123.47, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00,
    "A3": 220.00, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23,
    "G4": 392.00, "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.25,
    "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50, "D6": 1174.66, "E6": 1318.51,
}


def add_stereo(buf_l, buf_r, start_s, sig, gain=1.0, pan=0.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    end = min(N, i0 + len(sig))
    seg = sig[: end - i0] * gain
    ang = (pan + 1.0) * 0.25 * math.pi
    buf_l[i0:end] += seg * math.cos(ang)
    buf_r[i0:end] += seg * math.sin(ang)


def soft_piano(freq, dur=3.2, bright=0.35):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / 0.014)
    env = atk * (0.65 * np.exp(-t * 1.35) + 0.35 * np.exp(-t * 0.50))
    sig = (
        1.00 * np.sin(2 * math.pi * freq * t)
        + (0.36 * bright) * np.sin(2 * math.pi * freq * 2.0 * t) * np.exp(-t * 2.2)
        + (0.16 * bright) * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 3.5)
        + (0.06 * bright) * np.sin(2 * math.pi * freq * 4.0 * t) * np.exp(-t * 5.0)
    )
    return sig * env


def warm_cello_pad(freqs, dur=3.6, swell=0.7):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / swell)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.95))
    env = (atk ** 1.5) * (rel ** 1.4)
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.5 * t)
    out = np.zeros(n, dtype=np.float64)
    for f in freqs:
        for detune in (-0.0018, 0.0018):
            f_inst = f * (1.0 + detune) * vib
            ph = 2 * math.pi * np.cumsum(f_inst) / SR
            out += 0.65 * np.sin(ph) + 0.24 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph)
    return (out / max(1, len(freqs) * 2)) * env


def water_droplet_sfx(base_f=680.0):
    dur = 0.24
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    f = base_f * np.exp(t * 6.5)
    ph = 2 * math.pi * np.cumsum(f) / SR
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 24.0)
    return np.sin(ph) * env


def glass_chime(freq, dur=2.6):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 1.9)
    return (
        0.75 * np.sin(2 * math.pi * freq * t)
        + 0.22 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 4.0)
    ) * env


def simple_schroeder_reverb(sig_l, sig_r, wet=0.38):
    delays_l = [int(SR * d) for d in (0.0297, 0.0371, 0.0411, 0.0437, 0.0713, 0.109)]
    delays_r = [int(SR * d) for d in (0.0313, 0.0389, 0.0431, 0.0461, 0.0757, 0.117)]
    decays = [0.42, 0.36, 0.32, 0.28, 0.22, 0.16]
    wl = np.zeros_like(sig_l)
    wr = np.zeros_like(sig_r)
    for dl, dr, g in zip(delays_l, delays_r, decays):
        wl[dl:] += sig_l[:-dl] * g
        wr[dr:] += sig_r[:-dr] * g
    c = int(SR * 0.053)
    wl[c:] += wr[:-c] * 0.28
    wr[c:] += wl[:-c] * 0.28
    return sig_l * (1 - wet) + wl * wet, sig_r * (1 - wet) + wr * wet


def main():
    out_l = np.zeros(N, dtype=np.float64)
    out_r = np.zeros(N, dtype=np.float64)

    # 12 小节温暖弦乐/大提琴和声进行（每小节 3.2s）
    chords = [
        (0.0,  3.6, ["A2", "E3", "C4"],                  0.24),  # Bar 1
        (3.2,  3.6, ["F2", "C3", "A3", "E4"],            0.27),  # Bar 2
        (6.4,  3.6, ["C2", "G2", "E3", "B3"],            0.32),  # Bar 3
        (9.6,  3.7, ["F2", "C3", "A3", "E4", "G4"],      0.43),  # Bar 4: Act 1 虹彩绽放
        (12.8, 3.6, ["D2", "A2", "F3", "C4", "E4"],      0.34),  # Bar 5: 余韵衔接拉远
        (16.0, 3.6, ["E2", "B2", "G3", "D4"],            0.29),  # Bar 6: 漫天悬浮雨幕
        (19.2, 3.6, ["F2", "C3", "A3", "E4"],            0.32),  # Bar 7: 雨幕星海铺展
        (22.4, 3.6, ["G2", "D3", "B3", "E4", "A4"],      0.38),  # Bar 8: 42° 锥面点亮蓄力
        (25.6, 3.8, ["C2", "G2", "E3", "B3", "D4", "G4"], 0.48), # Bar 9: 天穹彩虹终极高潮！
        (28.8, 3.8, ["F2", "C3", "A3", "E4", "G4", "C5"], 0.45), # Bar 10: 满天虹彩光弧展开
        (32.0, 3.6, ["A2", "E3", "B3", "C4", "G4"],      0.30),  # Bar 11: 静谧诗意升华
        (35.2, 3.2, ["C2", "G2", "E3", "B3"],            0.22),  # Bar 12: 尾声消散
    ]
    for st, dur, notes, g in chords:
        pad = warm_cello_pad([NOTE[k] for k in notes], dur=dur, swell=0.68)
        add_stereo(out_l, out_r, st, pad, gain=g, pan=0.0)

    # 钢琴分解琶音与主和弦
    arps = [
        # Bars 1–4 (Act 1)
        (0.4, "E4", 0.22, -0.18), (1.2, "A4", 0.24, 0.12), (2.0, "B4", 0.24, -0.10), (2.8, "C5", 0.26, 0.16),
        (3.2, "F3", 0.24, -0.25), (3.6, "C4", 0.22, -0.12), (4.0, "A4", 0.26, 0.14), (4.8, "E5", 0.28, 0.22),
        (5.6, "D5", 0.26, 0.08),  (6.0, "C5", 0.28, -0.05),
        (6.4, "C3", 0.28, -0.25), (6.8, "G3", 0.24, -0.14), (7.2, "E4", 0.28, 0.06), (7.6, "G4", 0.28, 0.16),
        (8.0, "B4", 0.30, -0.10), (8.4, "C5", 0.32, 0.12),  (8.8, "E5", 0.34, 0.20), (9.2, "G5", 0.36, 0.26),
        (9.6, "F2", 0.36, -0.15), (9.6, "C4", 0.32, -0.10), (9.6, "A4", 0.34, 0.12), (9.6, "E5", 0.38, 0.22),
        (10.4, "G5", 0.32, 0.25), (11.2, "A5", 0.34, 0.18), (12.0, "E5", 0.30, -0.08),
        # Bar 5 (12.8–16.0s): 柔缓下行过渡
        (12.8, "D3", 0.26, -0.20), (13.6, "A4", 0.26, 0.10), (14.4, "F4", 0.24, -0.08), (15.2, "E4", 0.24, 0.14),
        # Bars 6–7 (16.0–22.4s): 漫天悬浮雨幕，高音珠落玉盘
        (16.0, "E3", 0.25, -0.22), (16.8, "B4", 0.26, 0.18), (17.6, "D5", 0.26, -0.14), (18.4, "G5", 0.28, 0.24),
        (19.2, "F3", 0.27, -0.22), (20.0, "C5", 0.28, 0.12), (20.8, "E5", 0.29, -0.12), (21.6, "A5", 0.30, 0.22),
        # Bar 8 (22.4–25.6s): 42° 锥面扫出蓄力推高
        (22.4, "G3", 0.30, -0.24), (22.8, "D4", 0.26, -0.10), (23.2, "B4", 0.30, 0.08), (23.6, "D5", 0.32, 0.18),
        (24.0, "E5", 0.34, -0.08), (24.4, "G5", 0.36, 0.14),  (24.8, "A5", 0.38, 0.22), (25.2, "B5", 0.40, 0.28),
        # Bars 9–10 (25.6–32.0s): 天穹彩虹终极绽放！
        (25.6, "C2", 0.40, -0.18), (25.6, "G3", 0.34, -0.12), (25.6, "E4", 0.36, 0.08), (25.6, "C5", 0.40, 0.18), (25.6, "G5", 0.40, 0.26),
        (26.4, "E5", 0.34, -0.10), (27.2, "D5", 0.34, 0.12),  (28.0, "C5", 0.32, -0.06),
        (28.8, "F2", 0.38, -0.16), (28.8, "C4", 0.34, -0.08), (28.8, "A4", 0.36, 0.14), (28.8, "E5", 0.38, 0.24),
        (29.6, "G5", 0.34, 0.22),  (30.4, "A5", 0.36, 0.16),  (31.2, "G5", 0.32, -0.10),
        # Bars 11–12 (32.0–38.4s): 诗意余韵收尾
        (32.0, "A2", 0.28, -0.18), (32.0, "E4", 0.26, -0.06), (32.8, "B4", 0.26, 0.12), (33.6, "C5", 0.28, 0.18),
        (34.4, "E5", 0.26, 0.22),  (35.2, "C3", 0.24, -0.16), (35.2, "G4", 0.24, 0.08), (36.0, "B4", 0.22, 0.16),
        (36.8, "E5", 0.18, 0.20),
    ]
    for st, nk, g, pan in arps:
        bright = 0.45 if (9.5 <= st <= 12.6 or 25.5 <= st <= 31.8) else 0.32
        add_stereo(out_l, out_r, st, soft_piano(NOTE[nk], dur=3.4, bright=bright), gain=g, pan=pan)

    # 精准卡点光学与水滴拟声
    add_stereo(out_l, out_r, 0.65, water_droplet_sfx(680.0), gain=0.22, pan=0.26)
    add_stereo(out_l, out_r, 5.95, glass_chime(NOTE["E6"], dur=2.2), gain=0.14, pan=0.22)
    # 9.58s: Act 1 单滴虹彩绽放风铃
    for idx, nk in enumerate(["C5", "E5", "G5", "C6"]):
        add_stereo(out_l, out_r, 9.58 + idx * 0.045, glass_chime(NOTE[nk], dur=2.6), gain=0.12, pan=-0.25 + idx * 0.18)
    # 16.4s–18.2s: 漫天雨幕轻柔零星水滴微响
    for dt_s, bf, pn in [(16.4, 740.0, -0.35), (17.1, 860.0, 0.30), (17.9, 620.0, -0.12)]:
        add_stereo(out_l, out_r, dt_s, water_droplet_sfx(bf), gain=0.13, pan=pn)
    # 22.4s: 42° 锥面金线浮现轻泛音
    add_stereo(out_l, out_r, 22.4, glass_chime(NOTE["D6"], dur=2.4), gain=0.12, pan=0.0)
    # 25.55s: 天穹丝绒彩虹弧终极扫弦（7 音阶如虹彩从左向右划过！）
    for idx, nk in enumerate(["C5", "D5", "E5", "G5", "A5", "B5", "C6", "E6"]):
        add_stereo(out_l, out_r, 25.55 + idx * 0.055, glass_chime(NOTE[nk], dur=3.2), gain=0.11, pan=-0.55 + idx * 0.16)

    out_l, out_r = simple_schroeder_reverb(out_l, out_r, wet=0.40)
    fade_in = np.minimum(1.0, T / 0.45)
    fade_out = np.minimum(1.0, np.maximum(0.0, (DUR - T) / 1.4))
    env_master = fade_in * (fade_out ** 1.35)
    out_l *= env_master
    out_r *= env_master

    peak = max(np.max(np.abs(out_l)), np.max(np.abs(out_r)), 1e-6)
    scale = (10 ** (-3.0 / 20.0)) / peak
    out_l *= scale
    out_r *= scale

    pcm = np.stack([out_l, out_r], axis=1)
    pcm_i16 = np.clip(pcm * 32767.0, -32768, 32767).astype(np.int16)

    out_path = Path(__file__).parent / "out" / "full-38s-raw.wav"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_i16.tobytes())
    print(f"Wrote {out_path} ({DUR}s, {SR}Hz stereo)")


if __name__ == "__main__":
    main()
