# 04: Audio pipeline

**What to build:** One developer command generates Kokoro `zm_yunxi` MP3s for every Item, Scene line and tile sentence in the content. It honours phoneme overrides, skips unchanged clips, and writes a manifest the app uses to find audio.

**Blocked by:** 03 Content format and validator

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] A documented setup (Python 3.10 or newer venv, PyTorch CPU, `kokoro` + `misaki[zh]`) and a single command
- [ ] Files are named by a hash of text + phonemes, so re-running without content changes generates nothing
- [ ] Silence is trimmed; output is mono 64 kbps MP3, committed under `audio/`
- [ ] The sample Lesson's audio exists, including 不辣 spoken as bú là through an override
