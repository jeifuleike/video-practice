"""Synthesize one Chinese narration line with WordBoundary timings via Edge-TTS."""
import asyncio
import sys

import edge_tts


async def main() -> None:
    text, voice, rate, pitch, audio, metadata = sys.argv[1:7]
    proxy = sys.argv[7] if len(sys.argv) > 7 and sys.argv[7] != "none" else None
    await edge_tts.Communicate(
        text,
        voice,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary",
        proxy=proxy,
    ).save(audio, metadata)


asyncio.run(main())
