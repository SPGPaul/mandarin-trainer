"""Renders audio clips with Kokoro v1.0, voice zm_yunxi, as trimmed mono 64 kbps MP3.

Called by `npm run audio` (scripts/audio/generate.ts), which decides what to render:

    python scripts/audio/render.py <jobs.json> <out dir>

jobs.json is a list of {"file", "text", "segments"}. A segment is {"text"} for Kokoro to read,
{"text", "phonemes"} to speak as given (a pronunciation override such as 不辣 → pu↗la↘), or
{"text", "pinyin"}: one syllable with a tone digit (la4), spoken in exactly that tone (tone drills).
"""

import json
import sys
from pathlib import Path

import lameenc
import numpy as np
from kokoro import KPipeline
from misaki.zh import ZHG2P

VOICE = "zm_yunxi"
SPEED = 0.9
RATE = 24000
BITRATE_KBPS = 64
# Trim everything quieter than this, relative to the clip's peak, from both ends,
# but keep a short pad so consonants and the tail of the last syllable aren't cut.
SILENCE_DB = -40
PAD_SECONDS = 0.05
PUNCTUATION = ",.!?;:"


def segment_phonemes(pipe: KPipeline, segment: dict) -> str:
    if "phonemes" in segment:
        return segment["phonemes"]
    if "pinyin" in segment:
        # misaki's own Pinyin → phoneme table, as its G2P for Kokoro v1.0 uses it (without U+032F).
        return ZHG2P.py2ipa(segment["pinyin"]).replace(chr(815), "")
    return pipe.g2p(segment["text"])[0]


def phonemes_for(pipe: KPipeline, segments: list[dict]) -> str:
    """Kokoro's own reading of the text segments, with override and Pinyin phonemes spliced in."""
    parts = [segment_phonemes(pipe, s) for s in segments]
    joined = ""
    for part in (p.strip() for p in parts):
        if not part:
            continue
        joined += part if not joined or part[0] in PUNCTUATION else " " + part
    return joined


def synthesize(pipe: KPipeline, clip: dict) -> np.ndarray:
    segments = clip["segments"]
    if all(set(s) == {"text"} for s in segments):
        results = pipe(clip["text"], voice=VOICE, speed=SPEED)
    else:
        results = pipe.generate_from_tokens(tokens=phonemes_for(pipe, segments), voice=VOICE, speed=SPEED)
    return np.concatenate([np.asarray(r.audio, dtype=np.float32) for r in results])


def trim_silence(audio: np.ndarray) -> np.ndarray:
    peak = float(np.max(np.abs(audio))) if audio.size else 0.0
    if peak == 0.0:
        return audio
    loud = np.flatnonzero(np.abs(audio) >= peak * 10 ** (SILENCE_DB / 20))
    pad = int(PAD_SECONDS * RATE)
    return audio[max(loud[0] - pad, 0) : min(loud[-1] + pad + 1, audio.size)]


def to_mp3(audio: np.ndarray) -> bytes:
    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype(np.int16)
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(BITRATE_KBPS)
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(1)
    encoder.set_quality(2)
    return encoder.encode(pcm.tobytes()) + encoder.flush()


def main() -> None:
    jobs_path, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    clips = json.loads(jobs_path.read_text(encoding="utf-8"))
    pipe = KPipeline(lang_code="z", repo_id="hexgrad/Kokoro-82M")
    for i, clip in enumerate(clips, 1):
        # Write then rename, so an interrupted run never leaves a half file that looks done.
        partial = out_dir / (clip["file"] + ".part")
        partial.write_bytes(to_mp3(trim_silence(synthesize(pipe, clip))))
        partial.replace(out_dir / clip["file"])
        print(f"[{i}/{len(clips)}] {clip['file']} {clip['text']}", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
