import json
import math
import sys
import wave
from pathlib import Path

import numpy as np


VIDEO = Path(__file__).resolve().parents[1]
DESK_AUDIO = VIDEO.parents[1] / "国家队操作复盘" / "video" / "public" / "audio" / "sfx-desk"
RATE = 48000
FPS = 30


def read_pcm(path):
    with wave.open(str(path), "rb") as source:
        channels, width, rate, count, *_ = source.getparams()
        assert width == 2 and count > 0, f"Expected 16-bit PCM in {path}"
        samples = np.frombuffer(source.readframes(count), dtype="<i2")
    mono = samples.reshape(-1, channels).mean(axis=1) / 32768
    if rate != RATE:
        mono = np.interp(np.arange(round(count * RATE / rate)) * rate / RATE, np.arange(count), mono)
    return mono


def frame(seconds):
    return math.ceil(seconds * FPS - 1e-8)


def rms_match(audio, level):
    rms = np.sqrt(np.mean(audio**2))
    assert rms > 0, "Silent audio"
    return audio * (level / rms)


take = VIDEO / "out" / "voices" / (sys.argv[1] if len(sys.argv) > 1 else "selected")
takes = json.loads((take / "takes.json").read_text(encoding="utf-8"))
lines = []
segments = []
cursor = frame(0.12)
for line in takes["lines"]:
    pcm = read_pcm(take / f"{line['id']}.wav")
    start = cursor / FPS
    end = start + len(pcm) / RATE
    assert end > start and line["words"], f"Missing speech timing for {line['id']}"
    words = [
        {"offset": word["offset"], "at": round(min(start + word["at"], end), 4)}
        for word in line["words"]
    ]
    lines.append({
        "id": line["id"], "text": line["display"], "start": start,
        "end": round(end, 4), "words": words,
    })
    segments.append(pcm)
    cursor = frame(end + 0.16)

duration_frames = frame(lines[-1]["end"] + 0.9)
duration = duration_frames / FPS
assert 15 <= duration <= 25, "Narration does not fit the sample"
names = lines[2]["words"]
entries = [frame(next(w["at"] for w in names if w["offset"] == offset)) for offset in (0, 3, 8)]
redeems = [
    frame(lines[3]["start"] + 1.25),
    frame(lines[3]["start"] + 2.30),
    frame(lines[4]["start"] + 0.55),
]
assert entries[0] < entries[1] < entries[2] < redeems[0] < redeems[1] < redeems[2] < duration_frames
assert redeems[0] - entries[2] >= FPS, "The three charts need at least one second of shared drawing time"

count = round(duration * RATE)
voice = np.zeros(count)
music_gain = np.ones(count)
attack = round(0.09 * RATE)
release = round(0.46 * RATE)
for line, pcm in zip(lines, segments):
    start = round(line["start"] * RATE)
    end = start + len(pcm)
    voice[start:end] = pcm
    left, right = max(0, start - attack), min(count, end + release)
    music_gain[left:start] = np.minimum(music_gain[left:start], np.linspace(1, 0.50, start - left))
    music_gain[start:end] = 0.50
    music_gain[end:right] = np.minimum(music_gain[end:right], np.linspace(0.50, 1, right - end))

voice = rms_match(voice, 0.13)
music = read_pcm(DESK_AUDIO / "desk-bed.wav")
assert len(music) >= count
music = rms_match(music[:count], 0.068) * music_gain
anticipation = round(redeems[0] / FPS * RATE)
build = round(0.42 * RATE)
music[anticipation - build:anticipation] *= np.linspace(1, 0.39, build)
fade = round(0.62 * RATE)
music[-fade:] *= np.linspace(1, 0, fade)
stereo = np.repeat((voice + music)[:, None], 2, axis=1)

cues = [(0.18, "thump-low.wav", 0.16, 0)]
cues += [(cue / FPS, "pin-click.wav", 0.17, pan) for cue, pan in zip(entries, (-0.26, 0, 0.26))]
cues += [(cue / FPS, "stamp-slam.wav", 0.23, pan) for cue, pan in zip(redeems, (-0.22, 0.22, 0))]
for at, name, level, pan in cues:
    sound = read_pcm(DESK_AUDIO / name)
    peak = int(np.argmax(np.abs(sound)))
    start = round(at * RATE) - peak
    left, right = max(0, start), min(count, start + len(sound))
    signal = sound[left - start:right - start] * (level / abs(sound[peak]))
    stereo[left:right] += signal[:, None] * np.array([1 - pan, 1 + pan])

stereo *= min(1, 0.85 / np.max(np.abs(stereo)))
with wave.open(str(VIDEO / "out" / "mix-raw.wav"), "wb") as output:
    output.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
    output.writeframes((stereo * 32767).astype("<i2").tobytes())

timing = {
    "fps": FPS,
    "durationFrames": duration_frames,
    "lines": lines,
    "entryFrames": entries,
    "redeemFrames": redeems,
}
(VIDEO / "src" / "sample-timing.json").write_text(
    json.dumps(timing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
)
print(f"{duration:.2f} s, entries {entries}, redemptions {redeems}, voice {takes['voice']}")
