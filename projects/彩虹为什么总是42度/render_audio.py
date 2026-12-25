"""
为《为什么彩虹总是 42°》16 秒唯美样片合成 75 BPM 室内乐风格立体声配乐 + 光学拟声：
- 温暖大提琴长音垫底（Am9 -> Fmaj7 -> Cmaj9 -> G6 -> Am9）
- 空灵柔音钢琴分解琶音与高潮主和弦（9.60s Bar 4 重拍绽放）
- 精准卡点拟声：0.65s 水滴入镜微响、5.95s 42.37° 玻璃泛音 chime、9.60s 虹彩绽放风铃扫弦
输出 48kHz 立体声 WAV（后续由 ffmpeg 两遍 loudnorm 校准至 -14 LUFS / <= -1.0 dBTP）。
"""
import math
import wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 16.0
N = int(SR * DUR)
T = np.arange(N, dtype=np.float64) / SR

# 音高频率表 (Hz)
NOTE = {
    "A1": 55.00, "C2": 65.41, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00,
    "B2": 123.47, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00,
    "A3": 220.00, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23,
    "G4": 392.00, "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.25,
    "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50, "E6": 1318.51,
}


def add_stereo(buf_l, buf_r, start_s, sig, gain=1.0, pan=0.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    end = min(N, i0 + len(sig))
    seg = sig[: end - i0] * gain
    # 恒功率声像
    ang = (pan + 1.0) * 0.25 * math.pi
    buf_l[i0:end] += seg * math.cos(ang)
    buf_r[i0:end] += seg * math.sin(ang)


def soft_piano(freq, dur=2.8, bright=0.35):
    """柔音立式钢琴音色（基频 + 温柔 2/3/4 次泛音 + 自然木质衰减）"""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / 0.014)
    env = atk * (0.65 * np.exp(-t * 1.45) + 0.35 * np.exp(-t * 0.55))
    sig = (
        1.00 * np.sin(2 * math.pi * freq * t)
        + (0.36 * bright) * np.sin(2 * math.pi * freq * 2.0 * t) * np.exp(-t * 2.2)
        + (0.16 * bright) * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 3.5)
        + (0.06 * bright) * np.sin(2 * math.pi * freq * 4.0 * t) * np.exp(-t * 5.0)
    )
    return sig * env


def warm_cello_pad(freqs, dur=3.4, swell=0.6):
    """温暖弦乐/大提琴慢起音铺底（轻双音微失谐营造室内乐丝绒感）"""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    atk = np.minimum(1.0, t / swell)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.85))
    env = (atk ** 1.5) * (rel ** 1.4)
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.6 * t)
    out = np.zeros(n, dtype=np.float64)
    for f in freqs:
        for detune in (-0.0018, 0.0018):
            f_inst = f * (1.0 + detune) * vib
            ph = 2 * math.pi * np.cumsum(f_inst) / SR
            out += (
                0.65 * np.sin(ph)
                + 0.24 * np.sin(2 * ph)
                + 0.09 * np.sin(3 * ph)
            )
    return (out / max(1, len(freqs) * 2)) * env


def water_droplet_sfx():
    """晶莹水滴声（快速上滑频率正弦气泡音）"""
    dur = 0.24
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    f = 680.0 * np.exp(t * 6.5)
    ph = 2 * math.pi * np.cumsum(f) / SR
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 24.0)
    return np.sin(ph) * env


def glass_chime(freq, dur=2.2):
    """清澈光学玻璃泛音"""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 2.1)
    return (
        0.75 * np.sin(2 * math.pi * freq * t)
        + 0.22 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 4.2)
    ) * env


def simple_schroeder_reverb(sig_l, sig_r, wet=0.34):
    """轻量立体声音乐厅混响（无外部依赖，柔化干声）"""
    delays_l = [int(SR * d) for d in (0.0297, 0.0371, 0.0411, 0.0437, 0.0713, 0.109)]
    delays_r = [int(SR * d) for d in (0.0313, 0.0389, 0.0431, 0.0461, 0.0757, 0.117)]
    decays = [0.42, 0.36, 0.32, 0.28, 0.22, 0.16]
    wl = np.zeros_like(sig_l)
    wr = np.zeros_like(sig_r)
    for dl, dr, g in zip(delays_l, delays_r, decays):
        wl[dl:] += sig_l[:-dl] * g
        wr[dr:] += sig_r[:-dr] * g
    # 二次交叉早反射增加空间包裹感
    c = int(SR * 0.053)
    wl[c:] += wr[:-c] * 0.28
    wr[c:] += wl[:-c] * 0.28
    return sig_l * (1 - wet) + wl * wet, sig_r * (1 - wet) + wr * wet


def main():
    out_l = np.zeros(N, dtype=np.float64)
    out_r = np.zeros(N, dtype=np.float64)

    beat = 0.80  # 75 BPM -> 1 bar = 3.20s, 5 bars = 16.00s

    # 1. 温暖弦乐/大提琴 5 小节和声行进（Bar 4 9.6s 情感推至饱满高潮）
    chords = [
        (0.0,  3.5, ["A2", "E3", "C4"],        0.24),  # Bar 1: Am
        (3.2,  3.5, ["F2", "C3", "A3", "E4"],  0.27),  # Bar 2: Fmaj7
        (6.4,  3.5, ["C2", "G2", "E3", "B3"],  0.32),  # Bar 3: Cmaj7（28 束光丝蓄力）
        (9.6,  3.7, ["F2", "C3", "A3", "E4", "G4"], 0.44),  # Bar 4: Fmaj9（42° 虹彩绽放高潮！）
        (12.8, 3.2, ["A2", "E3", "B3", "C4"],  0.26),  # Bar 5: Am9 余韵收尾
    ]
    for st, dur, notes, g in chords:
        pad = warm_cello_pad([NOTE[k] for k in notes], dur=dur, swell=0.65)
        add_stereo(out_l, out_r, st, pad, gain=g, pan=0.0)

    # 2. 空灵钢琴分解琶音（贴合每拍 0.8s）
    arps = [
        # Bar 1 (0.0-3.2s): 轻柔苏醒
        (0.4, "E4", 0.22, -0.18), (1.2, "A4", 0.24, 0.12), (2.0, "B4", 0.24, -0.10), (2.8, "C5", 0.26, 0.16),
        # Bar 2 (3.2-6.4s): 单束光寻路
        (3.2, "F3", 0.24, -0.25), (3.6, "C4", 0.22, -0.12), (4.0, "A4", 0.26, 0.14), (4.8, "E5", 0.28, 0.22),
        (5.6, "D5", 0.26, 0.08),  (6.0, "C5", 0.28, -0.05),
        # Bar 3 (6.4-9.6s): 28 束丝绸光丝错峰蓄力（八分音符渐密）
        (6.4, "C3", 0.28, -0.25), (6.8, "G3", 0.24, -0.14), (7.2, "E4", 0.28, 0.06), (7.6, "G4", 0.28, 0.16),
        (8.0, "B4", 0.30, -0.10), (8.4, "C5", 0.32, 0.12),  (8.8, "E5", 0.34, 0.20), (9.2, "G5", 0.36, 0.26),
        # Bar 4 (9.6-12.8s): 虹彩焦散绽放主和弦 + 高音星光
        (9.6, "F2", 0.36, -0.15), (9.6, "C4", 0.32, -0.10), (9.6, "A4", 0.34, 0.12), (9.6, "E5", 0.38, 0.22),
        (10.4, "G5", 0.32, 0.25), (11.2, "A5", 0.34, 0.18), (12.0, "E5", 0.30, -0.08),
        # Bar 5 (12.8-16.0s): 诗意定格余韵
        (12.8, "A2", 0.26, -0.18), (12.8, "E4", 0.24, -0.08), (12.8, "B4", 0.26, 0.10), (13.6, "C5", 0.24, 0.16),
        (14.4, "E5", 0.20, 0.20),
    ]
    for st, nk, g, pan in arps:
        note_sig = soft_piano(NOTE[nk], dur=3.2, bright=0.42 if st >= 9.5 else 0.32)
        add_stereo(out_l, out_r, st, note_sig, gain=g, pan=pan)

    # 3. 精准卡点光学拟声 SFX
    # 0.65s: 第一束光触水滴微响
    add_stereo(out_l, out_r, 0.65, water_droplet_sfx(), gain=0.22, pan=0.28)
    # 5.95s: 单束光锁死 42.37° 临界角清脆玻璃泛音
    add_stereo(out_l, out_r, 5.95, glass_chime(NOTE["E6"], dur=2.2), gain=0.14, pan=0.22)
    # 9.58s: 虹彩焦散绽放——四音柔光风铃扫弦（C5-E5-G5-C6 错峰 45ms）
    for idx, nk in enumerate(["C5", "E5", "G5", "C6"]):
        add_stereo(out_l, out_r, 9.58 + idx * 0.045, glass_chime(NOTE[nk], dur=2.6), gain=0.12, pan=-0.25 + idx * 0.18)

    # 4. 空间混响 + 柔和全局淡入淡出
    out_l, out_r = simple_schroeder_reverb(out_l, out_r, wet=0.38)
    fade_in = np.minimum(1.0, T / 0.45)
    fade_out = np.minimum(1.0, np.maximum(0.0, (DUR - T) / 1.1))
    env_master = fade_in * (fade_out ** 1.3)
    out_l *= env_master
    out_r *= env_master

    # 峰值安全归一化至 -3 dBFS（交由 ffmpeg loudnorm 精确校准至 -14 LUFS）
    peak = max(np.max(np.abs(out_l)), np.max(np.abs(out_r)), 1e-6)
    scale = (10 ** (-3.0 / 20.0)) / peak
    out_l *= scale
    out_r *= scale

    pcm = np.stack([out_l, out_r], axis=1)
    pcm_i16 = np.clip(pcm * 32767.0, -32768, 32767).astype(np.int16)

    out_path = Path(__file__).parent / "out" / "sample-16s-raw.wav"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_i16.tobytes())
    print(f"Wrote {out_path} ({DUR}s, {SR}Hz stereo)")


if __name__ == "__main__":
    main()
