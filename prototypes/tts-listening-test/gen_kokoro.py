import os, json
import numpy as np, soundfile as sf
from kokoro import KPipeline
from clips import CLIPS

OUT = os.path.join(os.path.dirname(__file__), "site", "audio")
VOICES = {"kokoro-xiaobei": "zf_xiaobei", "kokoro-yunxi": "zm_yunxi"}
pipe = KPipeline(lang_code="z")
phon = {}
for key, voice in VOICES.items():
    d = os.path.join(OUT, key); os.makedirs(d, exist_ok=True)
    for cid, _, text, *_ in CLIPS:
        parts, ps_all = [], []
        for gs, ps, audio in pipe(text, voice=voice, speed=0.9):
            parts.append(np.asarray(audio)); ps_all.append(ps)
        sf.write(os.path.join(d, cid + ".wav"), np.concatenate(parts), 24000)
        phon[cid] = " | ".join(ps_all)
    print(key, "done", len(os.listdir(d)))
with open(os.path.join(os.path.dirname(__file__), "kokoro_phonemes.json"), "w", encoding="utf-8") as f:
    json.dump(phon, f, ensure_ascii=False, indent=1)
