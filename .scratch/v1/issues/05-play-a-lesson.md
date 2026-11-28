# 05: Play a Lesson

**What to build:** A Learner opens the sample Lesson and plays it end to end:

- the Scene, with tap-to-hear and German reveal, and highlighted new Items that open a teaching card
- 10–15 generated Exercises with real audio: listen-and-pick, tone drill, tiles both ways, match pairs
- missed Exercises once more
- the Role-play
- the end screen, with per-Item grades and XP

Nothing is saved yet.

**Blocked by:** 03 Content format and validator, 04 Audio pipeline

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Lesson engine is a pure module, built test-first: sequence generation, distractors, re-queue once before the Role-play, grading Again/Hard/Good, XP per the rules
- [x] The UI follows prototype variant B (branch `prototype/lesson-anatomy`) and is mobile-first
- [ ] Audio plays on tap in iPhone Safari
- [x] Pinyin shows above characters, with the spoken tone displayed for 不/一

## Comments

- 2026-11-29: Done, except the check on a real iPhone.
  - **Engine** (`src/lesson/engine.ts`, pure): `startLesson` → `current` / `answer` / `next` / `progress` / `result`. Steps: Scene (skipped when a Lesson has none) → Practice → missed Exercises once → Role-play. Practice: listen-and-pick for every new Item (2 distractors with a different German, the Lesson's own Items first), up to 3 tone drills, every authored sentence as tiles alternating zh/de, and one match-pairs round of up to 5 new Items. Kinds are interleaved and capped at 15 (the match is kept). Pinned Exercises come first and replace the generated one of the same kind and Items. Role-play: one turn per Learner line, with the other speaker's line before it as the prompt and 3 Learner lines to choose from. Grades: Again = any mistake (Role-play included), Hard = hint or slower than 15 s (`SLOW_MS`), Good = clean. XP: 10, +5 without mistakes, 5 for a redo (`redo` option, wired up in 06).
  - **Tone drills**: `src/lesson/pinyin.ts` splits an Item's Pinyin into syllables per character and gives the base tone (不 → bù, 一 → yī; neutral-tone syllables are left out). `planAudio` gives each such syllable a clip (`manifest.syllables.la4`), and `render.py` forces the tone with misaki's Pinyin→phoneme table (`la4` → `la↘`). Sample Lesson and Unit 1: 42 syllable clips.
  - **UI** (`src/pages/LessonPage.tsx`, `src/pages/lesson/`): variant B, mobile-first, full screen without the bottom nav. ✕ quits to Home. Pinyin is ruby per character in Scene lines and per Item on tiles and cards; 不辣 shows bú là. Home lists the Lessons as links until 06 builds the path.
  - **Audio**: `src/audio/player.ts` plays the clip synchronously inside the tap on one reused `<audio>` element, which iOS requires. Clips are bundled as files through `import.meta.glob` (never inlined as data: URLs, see `vite.config.ts`). **Not yet checked on a real iPhone**, only in Playwright's iPhone 13 emulation (Chromium), where the tap loads the MP3.
  - **Tests**: at the four seams agreed with the developer: `planAudio` (3 new + 1 for the committed audio/), the engine (18), LessonPage in RTL with a fake audio player (4 + 1 Home link), and Playwright from Home to the end screen.
