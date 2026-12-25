import json
import re
import subprocess
from pathlib import Path

out_dir = Path(__file__).parent / "out"
vid = out_dir / "full-38s-silent.mp4"
wav = out_dir / "full-38s-raw.wav"
final = out_dir / "为什么彩虹总是42度-完整版.mp4"
sheet = out_dir / "full-38s-contact-sheet.png"

# Pass 1 loudnorm
p1 = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.6:LRA=9:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
)
stats = json.loads(re.search(r"\{[\s\S]*\}", p1.stderr).group(0))

# Pass 2 mux + loudnorm
af = (
    f"loudnorm=I=-14:TP=-1.6:LRA=9:measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}"
    f":measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}"
    f":offset={stats['target_offset']}:linear=true"
)
subprocess.run(
    [
        "ffmpeg", "-y", "-hide_banner", "-i", str(vid), "-i", str(wav),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
        "-af", af, "-movflags", "+faststart", str(final),
    ],
    capture_output=True, text=True, check=True,
)

# Verify final MP4 loudness (-vn per playbook/common.md)
p3 = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", str(final), "-vn", "-af", "loudnorm=I=-14:TP=-1.6:LRA=9:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
)
fstats = json.loads(re.search(r"\{[\s\S]*\}", p3.stderr).group(0))
print(f"FINAL_LOUDNESS: I={fstats['input_i']} LUFS, TP={fstats['input_tp']} dBTP, LRA={fstats['input_lra']} LU")

# Generate 3x3 contact sheet across all 3 acts
times = [1.8, 4.6, 7.8, 12.0, 17.5, 21.5, 25.0, 29.5, 34.8]
tmp_imgs = []
for i, ts in enumerate(times):
    img = out_dir / f"_fcs_{i}.png"
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-ss", str(ts), "-i", str(final), "-frames:v", "1", "-update", "1", "-vf", "scale=640:360", str(img)],
        capture_output=True, check=True,
    )
    tmp_imgs.append(img)

cmd = ["ffmpeg", "-y", "-hide_banner"]
for img in tmp_imgs:
    cmd += ["-i", str(img)]
cmd += [
    "-filter_complex",
    "xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3",
    str(sheet),
]
subprocess.run(cmd, capture_output=True, check=True)
for img in tmp_imgs:
    img.unlink()

print("FINAL_SIZE_MB:", round(final.stat().st_size / 1048576, 2))
print("SHEET:", sheet)
