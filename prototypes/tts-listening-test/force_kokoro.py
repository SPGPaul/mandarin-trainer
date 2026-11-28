import os, numpy as np, soundfile as sf
from kokoro import KPipeline
pipe = KPipeline(lang_code="z")
FORCED = {"a-chang": "ꭧʰa↗ŋ", "a-xing": "ɕi↗ŋ", "w-bula": "pu↗la↘"}
for key, voice in {"kokoro-xiaobei": "zf_xiaobei", "kokoro-yunxi": "zm_yunxi"}.items():
    for cid, ps in FORCED.items():
        parts = [np.asarray(r.audio) for r in pipe.generate_from_tokens(tokens=ps, voice=voice, speed=0.9)]
        sf.write(os.path.join("site", "audio", key, cid + "-forced.wav"), np.concatenate(parts), 24000)
print("forced ok")
