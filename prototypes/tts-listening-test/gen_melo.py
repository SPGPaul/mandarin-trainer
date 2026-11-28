import os
from melo.api import TTS
from clips import CLIPS
m = TTS(language="ZH", device="cpu")
spk = m.hps.data.spk2id["ZH"]
d = os.path.join("site", "audio", "melo-zh"); os.makedirs(d, exist_ok=True)
for cid, group, text, *_ in CLIPS:
    if group == "Erzwungen": continue
    m.tts_to_file(text, spk, os.path.join(d, cid + ".wav"), speed=0.9, quiet=True)
print("melo done", len(os.listdir(d)))
