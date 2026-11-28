# Free Mandarin TTS for pre-generated audio

Type: research
Status: resolved
Blocked by: —

## Question

Which free text-to-speech option gives the most natural Standard Mandarin (mainland) audio that we may generate once and ship as files with the app at €0? Compare e.g. Microsoft Edge TTS voices, Azure / Google / AWS free tiers, and open-source models (Piper, CosyVoice, etc.). Cover voice quality, tone accuracy on single syllables (needed for tone drills), licensing of generated audio, rate limits, and effort to batch-generate a few thousand clips.

## Answer

Findings: branch `research/free-mandarin-tts`, file `research/free-mandarin-tts.md`.

- **Recommendation**: Google Cloud TTS on its free tier. Use Chirp 3 HD voices (30 Mandarin voices) for words and sentences, and a WaveNet voice with pinyin phoneme markup (`<phoneme alphabet="pinyin" ph="ma3">`) for tone-drill syllables, since Chirp 3 HD doesn't accept that markup. Google permits shipping the generated audio in apps. The free quota (1M / 4M characters a month) far exceeds our roughly 20k–40k characters. A billing account is required, so set a €1 budget alert.
- **Fallback**: Amazon Polly, voice Zhiyu. AWS says the output belongs to you, it supports pinyin markup, and it is free for 12 months. It has only one Mandarin voice, which sounds less natural.
- **Rejected**:
  - edge-tts: good tones in a local test, but it is an unofficial endpoint, can't force tones, and the audio rights are for paid customers only. Prototypes only.
  - Azure free tier: same rights problem.
  - Open-source (Piper: licence unknown; CosyVoice: needs a GPU).
- **Tone drills with any engine**: isolated syllables must be forced with pinyin markup. Characters with several readings (行, 长) otherwise come out in the default reading.
- **Batch generation**: low effort. Trim the silence from the clips.
- **Not verified**: Google and Polly were not heard. A listening comparison by the Learners is advised before committing.

## Comments

- 2026-11-28: **Superseded in part** by the €0 no-card rule from [Tech stack and architecture](08-tech-stack-and-architecture.md). Google Cloud TTS and Amazon Polly both need a card, so both are out. The choice moves to the [TTS listening test](14-tts-listening-test.md), which now compares only no-card options.
