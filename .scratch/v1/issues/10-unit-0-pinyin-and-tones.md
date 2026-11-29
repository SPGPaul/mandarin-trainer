# 10: Unit 0 Pinyin & tones

**What to build:** Unit 0's 3–4 tone Lessons exist and play. They have no Scene and are built around tone drills and difficult sounds (zh/ch/sh, x/q/j, ü). Tones are forced through phoneme input, so every syllable is spoken in the intended tone.

**Blocked by:** 04 Audio pipeline, 05 Play a Lesson

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The engine supports tone Lessons without a Scene
- [x] The Unit 0 content validates, and its audio is generated with forced phonemes
- [x] Tone drills test the base tone, and the one-time third-tone sandhi hint shows where relevant

## Comments

- 2026-11-29: Done.
  - **Content** (`content/units/00-pinyin/`, Unit `pinyin` at `order: 0` in `course.yaml`): 4 tone Lessons, Die vier Töne; zh, ch, sh und r; j, q, x und ü; Zwei dritte Töne. They have no Scene. Each has 12–15 Exercises from authored `drills`: `tones: [ma3, …]` gives one tone drill per syllable, and `sounds: [[zhi1, zi1], …]` gives one "Welche Silbe hörst du?" drill per set, playing one member at random. Only Lesson 4 introduces Items (可以 HSK 2, 洗手间 HSK 1, both Words), to show third-tone sandhi in real words. That leaves Unit 0 at 2 Words and 0 Phrases of the Stage 1 budget.
  - **Engine**: new Exercise kind `sound`. A `tone` Exercise may come without an Item (`item` is optional, `items: []`). Such drills grade no Item, so a tone Lesson's end screen shows XP only. `sandhiItem(course, lesson, step)` names the Item of a step in which two third tones meet (the Scene's highlighted Items for the Scene step).
  - **Validator**: a Lesson without a Scene is allowed only in the Unit at `order: 0`. Every drill syllable must be toneless Pinyin + tone 1–4. A sound set needs ≥ 2 distinct syllables.
  - **Audio**: every drill syllable gets a clip forced through Pinyin (`render.py` → misaki's table, ü included), which makes 47 new clips. 可以 and 洗手间 have `phonemes` overrides with the natural rising first syllable (`kʰɤ↗i↓`), because Kokoro reads both third tones as written.
  - **Sandhi hint**: shown above the first step in which two third tones meet (你好 in the first Scene of Unit 1, or 可以 in Unit 0 Lesson 4). It is remembered in `localStorage` once the Learner moves on from that step, so it is per device. 06 could move it into synced progress.
  - **Tests**: engine (tone Lesson, sound drills, sandhi), validator (Unit 0 rules, drill syllables), `planAudio` and the committed audio/, real-content compile (Unit 0 shape, zh/ch/sh vs z/c/s, j/q/x vs zh/ch/sh, ü vs u), LessonPage in RTL (tone Lesson end to end, hint once). The audio has not been listened to by a person yet.
