# TTS listening test

Type: task
Status: claimed
Blocked by: —

## Question

Which Mandarin voice that needs no payment card do the Learners prefer by ear? Google Cloud TTS and Amazon Polly are ruled out because both need a card (see [Tech stack and architecture](08-tech-stack-and-architecture.md)). Sound quality is secondary to costing €0.

This ticket is mostly AFK. The agent generates the same set of about 20 clips (Words, Phrases, sentences, and the tone-drill syllables 妈麻马骂, 茶, 买, 辣) with each candidate:
- **Kokoro-82M**: Apache-2.0, has Mandarin voices, runs on CPU.
- **MeloTTS**: MIT, Chinese.
- **edge-tts**: the audio-rights terms are a known caveat; record it.
- **The phone's built-in zh-CN voice**: as the zero-effort baseline.

For each candidate, the agent checks the licence for shipping the generated audio, and whether a tone can be forced on an isolated syllable (e.g. 行 and 长 have several readings). It then puts the clips on a simple comparison page.

The human step: the three Learners vote. Record the winning voice(s), how tone-drill syllables are produced, and the generation command. Background: [Free Mandarin TTS for pre-generated audio](02-free-mandarin-tts.md).
