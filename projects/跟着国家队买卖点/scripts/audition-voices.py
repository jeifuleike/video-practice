"""Generate 3 Chinese voiceover auditions for the opening hook using Edge-TTS."""
import argparse
import asyncio
import json
import os
import pathlib
import urllib.request

import edge_tts

OUT_DIR = pathlib.Path(__file__).resolve().parent.parent / "out" / "auditions"
TEXT = (
    "11月27号，沪深300一根放量巨阳暴涨4.17%，过去两个月国家队悄悄砸了8000亿护盘！"
    "如果过去三年，你跟着它买、跟着它卖，到底能赚多少？先说答案，年化高达20%！"
)

VOICES = [
    ("v1-yunxi-fast", "zh-CN-YunxiNeural", "+16%", "+0Hz"),
    ("v2-yunjian-punchy", "zh-CN-YunjianNeural", "+14%", "+0Hz"),
    ("v3-xiaoxiao-lively", "zh-CN-XiaoxiaoNeural", "+15%", "+0Hz"),
]


def detect_proxy(explicit: str | None) -> str | None:
    if explicit:
        return explicit
    for key in ("HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy"):
        if os.environ.get(key):
            return os.environ[key]
    proxies = urllib.request.getproxies()
    raw = proxies.get("https") or proxies.get("http")
    if raw and "://" not in raw:
        return f"http://{raw}"
    return raw


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--proxy", default=None, help="HTTP proxy URL, or 'none' for direct")
    args = parser.parse_args()
    proxy = None if args.proxy == "none" else detect_proxy(args.proxy)
    print(f"Using proxy: {proxy or 'direct'}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for slug, voice, rate, pitch in VOICES:
        mp3 = OUT_DIR / f"{slug}.mp3"
        meta = OUT_DIR / f"{slug}.jsonl"
        tmp_mp3 = OUT_DIR / f"{slug}.tmp.mp3"
        tmp_meta = OUT_DIR / f"{slug}.tmp.jsonl"
        try:
            await edge_tts.Communicate(
                TEXT,
                voice,
                rate=rate,
                pitch=pitch,
                boundary="WordBoundary",
                proxy=proxy,
            ).save(str(tmp_mp3), str(tmp_meta))
            tmp_mp3.replace(mp3)
            tmp_meta.replace(meta)
        except Exception:
            tmp_mp3.unlink(missing_ok=True)
            tmp_meta.unlink(missing_ok=True)
            raise
        end_ms = 0.0
        for line in meta.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            item = json.loads(line)
            end_ms = max(
                end_ms, (item.get("offset", 0) + item.get("duration", 0)) / 10000.0
            )
        print(f"{slug}: {mp3.stat().st_size} bytes, {end_ms / 1000:.2f}s -> {mp3}")


if __name__ == "__main__":
    asyncio.run(main())
