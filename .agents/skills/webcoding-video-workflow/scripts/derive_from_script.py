#!/usr/bin/env python3
"""单源脚本派生工具：从 script.json 生成分镜表、TTS 清单、音频 cue 与平台章节时间码。"""

from __future__ import annotations

import argparse
import json
import tempfile
from pathlib import Path


def fmt_mmss(sec: float) -> str:
    total = max(0, int(round(sec)))
    return f"{total // 60:02d}:{total % 60:02d}"


def estimate_sec(text: str) -> float:
    # 中文口播按约 4.5 字/秒估算，仅在未回填实测 durationSec 时使用
    chars = sum(1 for ch in text if not ch.isspace())
    return round(max(1.2, chars / 4.5), 2)


def derive(script_path: Path, out_dir: Path) -> dict[str, Path]:
    data = json.loads(script_path.read_text(encoding="utf-8"))
    fps = int(data.get("fps", 30))
    line_pause_default = float(data.get("defaultLinePause", 0.75))
    seg_pause_default = float(data.get("defaultSegmentPause", 1.1))
    segments = data.get("segments", [])
    if not segments:
        raise ValueError("script.json 缺少非空 segments 列表")

    out_dir.mkdir(parents=True, exist_ok=True)
    md_rows: list[str] = []
    tts_tasks: list[dict] = []
    audio_cues: list[dict] = []
    chapters: list[str] = []
    cursor = 0.0

    for seg_idx, seg in enumerate(segments):
        seg_id = seg["id"]
        seg_title = seg.get("title", seg_id)
        seg_start = cursor
        chapters.append(f"{fmt_mmss(seg_start)} {seg_title}")
        lines = seg.get("lines", [])

        for line_idx, line in enumerate(lines):
            dur = float(line.get("durationSec") or estimate_sec(line["text"]))
            is_last_line = line_idx == len(lines) - 1
            is_last_seg = seg_idx == len(segments) - 1
            pause = float(
                line.get(
                    "pause",
                    0.0 if (is_last_line and is_last_seg) else (seg_pause_default if is_last_line else line_pause_default),
                )
            )
            start_frame = round(cursor * fps)
            end_frame = round((cursor + dur) * fps)
            tag = "实测" if line.get("durationSec") else "估时"

            tts_tasks.append(
                {
                    "segmentId": seg_id,
                    "id": line["id"],
                    "text": line["text"],
                    "tts": line.get("tts", line["text"]),
                    "pauseSec": pause,
                    "startSec": round(cursor, 3),
                    "durationSec": dur,
                    "estimated": not bool(line.get("durationSec")),
                }
            )
            md_rows.append(
                "| "
                + " | ".join(
                    [
                        f"{seg_id} / {line['id']}",
                        line["text"].replace("|", "\\|"),
                        (seg.get("visual", "") if line_idx == 0 else "同节延续").replace("|", "\\|"),
                        (seg.get("seam", "") if line_idx == 0 else "—").replace("|", "\\|"),
                        (seg.get("beat", "") if line_idx == 0 else "—").replace("|", "\\|"),
                        (f"{seg.get('musicEnergy', '')} / {seg.get('sfx', '')}" if line_idx == 0 else "—").replace("|", "\\|"),
                        (seg.get("source", "") if line_idx == 0 else "—").replace("|", "\\|"),
                        f"{tag} {dur:.2f}s (f{start_frame}–f{end_frame})",
                    ]
                )
                + " |"
            )
            cursor += dur + pause

        audio_cues.append(
            {
                "segmentId": seg_id,
                "title": seg_title,
                "startSec": round(seg_start, 3),
                "endSec": round(cursor, 3),
                "musicEnergy": seg.get("musicEnergy", ""),
                "sfx": seg.get("sfx", ""),
            }
        )

    storyboard_md = "\n".join(
        [
            f"# {data.get('title', '未命名')} · 5–20 秒分节分镜与爽点表",
            "",
            f"> 由 `{script_path.name}` 自动派生（{fps}fps，总计约 {cursor:.2f}s）。改稿请编辑 `script.json` 后重跑派生脚本。",
            "",
            "| 节号 / 句 ID | 逐句大白话台词（含停顿） | 起止画面与 2–4 秒刷新点 | 接缝契约与入出画边界 | 爽点类型（或铺垫） | 配乐能量 / SFX 锚点 | 素材出处 / 事实源 | 估时 / 实测帧区间 |",
            "| --- | --- | --- | --- | --- | --- | --- | --- |",
            *md_rows,
            "",
        ]
    )

    outputs = {
        "storyboard": out_dir / "分镜爽点表.md",
        "tts": out_dir / "tts-tasks.json",
        "cues": out_dir / "audio-cues.json",
        "chapters": out_dir / "chapters.txt",
    }
    outputs["storyboard"].write_text(storyboard_md, encoding="utf-8")
    outputs["tts"].write_text(json.dumps({"fps": fps, "totalSec": round(cursor, 3), "tasks": tts_tasks}, ensure_ascii=False, indent=2), encoding="utf-8")
    outputs["cues"].write_text(json.dumps({"fps": fps, "totalSec": round(cursor, 3), "cues": audio_cues}, ensure_ascii=False, indent=2), encoding="utf-8")
    outputs["chapters"].write_text("\n".join(chapters) + "\n", encoding="utf-8")
    return outputs


def self_test() -> None:
    example = Path(__file__).resolve().parent.parent / "assets" / "script.example.json"
    with tempfile.TemporaryDirectory() as tmp:
        outs = derive(example, Path(tmp))
        assert all(p.exists() and p.stat().st_size > 0 for p in outs.values()), "派生文件缺失或为空"
        tts_data = json.loads(outs["tts"].read_text(encoding="utf-8"))
        assert len(tts_data["tasks"]) == 4, f"预期 4 句，实际 {len(tts_data['tasks'])}"
        assert tts_data["tasks"][-1]["pauseSec"] == 0.0, "末句尾留白应为 0"
        chapters = outs["chapters"].read_text(encoding="utf-8").strip().splitlines()
        assert chapters[0].startswith("00:00 "), f"首章应从 00:00 开始: {chapters[0]}"
        assert len(chapters) == 2, f"预期 2 章，实际 {len(chapters)}"
    print("SELF-TEST PASSED")


def main() -> None:
    parser = argparse.ArgumentParser(description="从单源 script.json 派生分镜表、TTS 清单、音频 cue 与章节时间码")
    parser.add_argument("script", nargs="?", type=Path, help="输入的 script.json 路径")
    parser.add_argument("-o", "--out-dir", type=Path, help="输出目录（默认与 script.json 同目录）")
    parser.add_argument("--self-test", action="store_true", help="使用内置示例运行自检")
    args = parser.parse_args()

    if args.self_test:
        self_test()
        return
    if not args.script:
        parser.error("请提供 script.json 路径或使用 --self-test")
    outs = derive(args.script, args.out_dir or args.script.parent)
    for k, p in outs.items():
        print(f"{k}: {p}")


if __name__ == "__main__":
    main()
