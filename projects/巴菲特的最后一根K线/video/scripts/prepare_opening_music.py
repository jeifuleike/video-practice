import json
import wave
from pathlib import Path

import numpy as np


video = Path(__file__).resolve().parents[1]
score = json.loads((video / "src/opening-score.json").read_text(encoding="utf-8"))
seconds_per_beat = 60 / score["bpm"]
frames = int(score["bars"] * 4 * seconds_per_beat * score["fps"] + 0.5)
source_path = video / "out/f-audition/beat-128-raw.wav"

with wave.open(str(source_path), "rb") as original:
    rate = original.getframerate()
    assert original.getnchannels() == 2 and original.getsampwidth() == 2
    source = np.frombuffer(original.readframes(original.getnframes()), "<i2").reshape(-1, 2) / 32768

loop = round(16 * seconds_per_beat * rate)
overlap = round(0.016 * rate)
length = round(frames / score["fps"] * rate)
assert len(source) >= loop + overlap
mix = np.tile(source[:loop], (int(np.ceil(length / loop)), 1))[:length]
crossfade = np.linspace(1, 0, overlap)[:, None]
for at in range(loop, length - overlap, loop):
    mix[at:at + overlap] += source[loop:loop + overlap] * crossfade

beat_at = np.arange(length) / (seconds_per_beat * rate)
gain = np.interp(beat_at, [0, 8, 16, 24, 32, 40], [1.05, 0.90, 1.00, 1.05, 1.09, 1.03])
for name, beat in score["accents"].items():
    if name in {"firstSale", "geicoSale", "disneySale"}:
        beat += score["settlementSweep"]
    at = round(beat * seconds_per_beat * rate)
    down = name == "firstDrawdown"
    turn = name == "takeControl"
    anticipation = round((0.60 if turn else 0.30) * seconds_per_beat * rate)
    gain[at - anticipation:at] *= np.linspace(1, 0.08 if turn else 0.56, anticipation)
    t = np.arange(round(0.27 * rate)) / rate
    attack = np.minimum(t * 260, 1)
    if down:
        phase = 2 * np.pi * (37 * t + 3.0 * (1 - np.exp(-34 * t)))
        accent = 0.29 * attack * np.sin(phase) * np.exp(-t * 13)
    elif turn:
        bass = np.sin(2 * np.pi * (43 * t + 2.7 * (1 - np.exp(-28 * t))))
        chord = sum(np.sin(2 * np.pi * frequency * t) for frequency in (146.83, 220, 440, 587.33))
        accent = attack * (0.50 * bass * np.exp(-t * 10) + 0.12 * chord * np.exp(-t * 16))
    else:
        notes = sum(np.sin(2 * np.pi * frequency * t) for frequency in (146.83, 220, 440))
        accent = 0.13 * attack * notes * np.exp(-t * 19)
    mix[at:at + len(t)] += accent[:, None]

tail = round(0.16 * rate)
gain[-tail:] *= np.linspace(1, 0, tail)
mix *= gain[:, None]
assert np.isfinite(mix).all() and 15 <= frames / score["fps"] <= 25
mix *= 0.84 / np.max(np.abs(mix))

target = video / "out/opening-f-v3-music-raw.wav"
with wave.open(str(target), "wb") as output:
    output.setparams((2, 2, rate, 0, "NONE", "not compressed"))
    output.writeframes((mix * 32767).astype("<i2").tobytes())
print(f"{score['bpm']} BPM, {frames} frames, {frames / score['fps']:.3f} seconds")
