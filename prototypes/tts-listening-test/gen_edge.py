import asyncio, os, sys
import edge_tts
from clips import CLIPS

OUT = os.path.join(os.path.dirname(__file__), "site", "audio")
VOICES = {"edge-xiaoxiao": "zh-CN-XiaoxiaoNeural", "edge-yunxi": "zh-CN-YunxiNeural"}

async def main():
    for key, voice in VOICES.items():
        d = os.path.join(OUT, key); os.makedirs(d, exist_ok=True)
        for cid, _, text, *_ in CLIPS:
            p = os.path.join(d, cid + ".mp3")
            if os.path.exists(p): continue
            await edge_tts.Communicate(text, voice, rate="-10%").save(p)
        print(key, "done", len(os.listdir(d)))

asyncio.run(main())
