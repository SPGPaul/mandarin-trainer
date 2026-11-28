# 11: Draft Unit 1 and the drafting workflow

**What to build:** Claude drafts the first real scenario Unit (Hello & about me) in a Claude Code session from the open sources. It passes the validator, has audio, and is reviewed in the git diff. The workflow (prompt, sources, checks) is written down so that Units 2–9 each become their own ticket following it.

**Blocked by:** 03 Content format and validator, 04 Audio pipeline

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] A drafting guide in the repo: the inputs (HSK 3.0 levels 1–2 list, HanDeDict, CC-CEDICT, the Wikivoyage section), the budget, the Scene style and the travel-extra rule
- [x] All Unit 1 Lessons validate and play, with audio
- [x] Follow-up tickets "Draft Unit 2" to "Draft Unit 9" are created, each blocked by this one

## Comments

- 2026-11-29: Done.
  - **Unit 1** (`content/units/01-hello/`, unit id `hello`): 5 Lessons — Hallo und danke, Wie heißt du?, Woher kommst du?, Freut mich!, Ich verstehe nicht — each with a Scene, 7–8 new Items and 2–5 tile sentences. 28 Words + 11 Phrases; 你好 and 谢谢 are now introduced here.
  - **Audio**: 83 new clips. Kokoro misread neutral tones and 不/一 sandhi in 8 Items, which got `phonemes` overrides (checked with Kokoro's G2P, not by ear).
  - **Guide**: `content/DRAFTING.md`, with a per-Unit budget table that adds up to the Stage 1 budget. `npm run content:lookup` prints HSK 3.0 level, CC-CEDICT and HanDeDict for candidate Items.
  - **Follow-ups**: tickets 12–19 (Draft Unit 2 … Unit 9), each blocked by this one.
  - **"Play"**: the Lessons validate, compile into the app and have audio; actually playing them needs the Lesson UI from 05 Play a Lesson.
  - Wikivoyage basics left out for now: 你好吗/很好, 早安/晚上好/晚安, 不用谢.
