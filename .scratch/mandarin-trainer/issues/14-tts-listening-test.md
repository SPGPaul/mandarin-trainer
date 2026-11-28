# TTS listening test

Type: task
Status: resolved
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

## Comments

- 2026-11-28: The clips are generated, and a blind comparison page is live at **https://stimmen-test.pages.dev**. The scripts, page and audio are on the throwaway branch `task/tts-listening-test` under `prototypes/tts-listening-test/`.
  - **Candidates**, as labelled on the page:

    | Label | Engine | Voice |
    |---|---|---|
    | A | MeloTTS ZH | single speaker |
    | B | edge-tts | Xiaoxiao (female) |
    | C | the phone's built-in voice | live via speechSynthesis |
    | D | Kokoro v1.0 | zm_yunxi (male) |
    | E | edge-tts | Yunxi (male) |
    | F | Kokoro v1.0 | zf_xiaobei (female) |

  - **Clip set**: 28 clips: 9 Words/Phrases, 5 sentences, 7 tone syllables (妈麻马骂, 茶, 买, 辣), 4 characters with several readings, and 3 forced readings (Kokoro only).
  - **Tone forcing**:
    - Kokoro accepts phoneme input (`KPipeline.generate_from_tokens`, with tones written as arrows, e.g. `ꭧʰa↗ŋ`), so any tone or reading can be forced. This worked for 长 → cháng, 行 → xíng and 不辣 → bú là.
    - Kokoro's own reading of text gets **长 alone as zhǎng** and does **not** apply 不 tone sandhi (it outputs bù là).
    - edge-tts can't force tones (no custom SSML). MeloTTS wasn't checked for phoneme input.
  - **Licences**: Kokoro Apache-2.0 and MeloTTS MIT, so the generated audio can ship. edge-tts has the known terms caveat: audio-output rights are for paid customers only.
  - **Effort**: everything runs on CPU, with no card or account. Kokoro needs Python ≥3.10 + PyTorch CPU. MeloTTS needs Python 3.10, `torch==2.5.1`/`torchaudio==2.5.1`, `setuptools<70`, and the unidic-lite dictionary copied into `unidic/dicdir`.
  - **Waiting for** the three Learners' votes. Each gets JSON from the page's copy button.
- 2026-11-28, vote 1 (**Paul**, Windows desktop, Firefox). Favourite: **edge-xiaoxiao**. Natural / tones per voice:

  | Voice | Natural | Tones |
  |---|---|---|
  | edge-xiaoxiao | 4 | 5 |
  | kokoro-yunxi | 4 | 5 |
  | edge-yunxi | 4 | 4 |
  | kokoro-xiaobei | 3 | 3 |
  | melo-zh | 3 | 1 |
  | phone (Firefox on Windows) | 1 | 1 |

  The phone score here reflects a desktop voice, not a phone.
- 2026-11-28, votes 2 and 3 (the two colleagues, reported by the developer): both also favoured **B (edge-xiaoxiao)** and **D (kokoro-yunxi)**.

## Answer

Done on 2026-11-28. A blind test of 6 voices was run at https://stimmen-test.pages.dev; clips, scripts and the page are on the throwaway branch `task/tts-listening-test`.

- **Result**: all three Learners favoured edge-tts Xiaoxiao and Kokoro Yunxi. The developer chose **Kokoro v1.0, voice `zm_yunxi`**. It scored the same as Xiaoxiao (natural 4, tones 5), its Apache-2.0 licence lets the audio ship, and tones can be forced.
- **Generation**:
  - Python ≥3.10 with PyTorch CPU and `kokoro>=0.9` + `misaki[zh]`. Use `KPipeline(lang_code="z")`, voice `zm_yunxi`, `speed=0.9`, output 24 kHz WAV. It runs on CPU; no account, no card.
  - Reference script: `prototypes/tts-listening-test/gen_kokoro.py` on the throwaway branch.
- **Tone drills and ambiguous readings**: feed phonemes directly with `KPipeline.generate_from_tokens(tokens=…)`. Tones are written as arrows (→ 1, ↗ 2, ↓ 3, ↘ 4); e.g. 长 cháng = `ꭧʰa↗ŋ`, 不辣 bú là = `pu↗la↘`. See `force_kokoro.py`.
- **Known Kokoro G2P gaps**: it reads 长 on its own as zhǎng and does not apply 不/一 tone sandhi. The content pipeline should therefore keep an explicit Pinyin/phoneme override per item where the text reading is wrong.
- **Rejected**:
  - edge-tts: audio-rights terms, and tones can't be forced.
  - MeloTTS: tones scored 1.
  - The phone's built-in voice: quality depends on the device.
- **Not yet done**: trimming silence, and converting the WAVs to a smaller format (about 100 KB per clip as WAV).
