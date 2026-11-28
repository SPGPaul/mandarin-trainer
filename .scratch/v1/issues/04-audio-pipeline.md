# 04: Audio pipeline

**What to build:** One developer command generates Kokoro `zm_yunxi` MP3s for every Item, Scene line and tile sentence in the content. It honours phoneme overrides, skips unchanged clips, and writes a manifest the app uses to find audio.

**Blocked by:** 03 Content format and validator

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] A documented setup (Python 3.10 or newer venv, PyTorch CPU, `kokoro` + `misaki[zh]`) and a single command
- [x] Files are named by a hash of text + phonemes, so re-running without content changes generates nothing
- [x] Silence is trimmed; output is mono 64 kbps MP3, committed under `audio/`
- [x] The sample Lesson's audio exists, including 不辣 spoken as bú là through an override

## Comments

- 2026-11-29: Done.
  - **Command**: `npm run audio` (`scripts/audio/generate.ts`) compiles `content/`, works out the clips, hands the missing ones to `scripts/audio/render.py` (Kokoro v1.0, `zm_yunxi`, speed 0.9), deletes MP3s no longer used and writes `audio/manifest.json`. Setup (Python ≥3.10 `.venv`, PyTorch CPU, `kokoro` + `misaki[zh]` + `lameenc`) is in the README. MP3 encoding uses `lameenc`, so no ffmpeg is needed.
  - **Manifest**: `items.<item id>`, `lines.<lesson id>[<line index>]`, `sentences.<lesson id>.<sentence id>` → file name under `audio/`. Serving `audio/` from the app is left to 05 Play a Lesson.
  - **Hash**: sha256 of the clip's text + segments, 16 hex characters. Identical audio (茶 as an Item and as a one-Item sentence) shares one file.
  - **Overrides**: an Item's `phonemes` replace Kokoro's reading wherever its Hanzi occur in a Scene line (longest match first) and in tile sentences, which are built from their Items. The rest of the line is still read by Kokoro, and the phonemes are spliced together. Known limit: a one-character override (e.g. 长 → cháng) would also apply inside other words in Scene lines.
  - **Silence**: trimmed from both ends below −40 dB of the peak, keeping 50 ms (e.g. 茶 1.62 s → 0.45 s).
  - **Sample Lesson**: 18 clips, 152 KB, mono 64 kbps 24 kHz (checked from the MP3 frame headers). 不辣 uses `pu↗la↘` alone, in the Scene line 不辣，谢谢。我要茶。 and in the sentence 不辣谢谢. A re-run generates nothing.
  - **Tests**: 10 Vitest tests in `scripts/audio/` at two seams agreed with the developer (`planAudio`, and `syncAudio` with a fake renderer), plus a check that the committed `audio/` matches `content/`. The Python renderer was checked by hand.
