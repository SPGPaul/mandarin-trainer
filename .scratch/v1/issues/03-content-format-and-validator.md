# 03: Content format and validator

**What to build:** The content source of truth: an Item registry and per-Lesson YAML files, compiled at build time into typed JSON that the app imports. The validator rejects bad content. Includes the Unit 4 Food & drink sample Lesson from the prototype (水, 茶, 我要, 这个, 不辣, 买单, plus 谢谢 and 你好).

**Blocked by:** 01 Scaffold and deploy

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The schema covers:
  - Items: id, Hanzi, Pinyin, German, kind (Word/Phrase), HSK level or travel extra, source, optional phoneme override
  - Lessons: Unit, Stage, order, optional Scene lines with speaker + German, new Item ids, tile sentences, optional pinned Exercises
  - Units
- [x] The validator rejects unknown Item references, Pinyin that doesn't match CC-CEDICT, Words missing from HanDeDict/CC-CEDICT, duplicate ids and Stage budget overruns. Each rule has a Vitest test
- [x] The build fails on validation errors
- [x] `content/LICENSE` (CC BY-SA 4.0) and `content/ATTRIBUTION.md` exist
- [x] The dictionaries are fetched by a script rather than committed (they are large), and their licences are noted

## Comments

- 2026-11-29: Done.
  - **Layout**: `content/course.yaml` holds the Stages, each with its Item budget (Stage 1: 300 Words / 150 Phrases, Stage 2: 500 / 100), and the Units. `content/items.yaml` is the Item registry, and `content/units/<nn-unit>/lesson-NN.yaml` holds the Lessons. A Lesson's Stage comes from its Unit. Learner lines in a Scene carry `learner: true`. A tile sentence is a list of Item ids plus its German.
  - **Code**: `scripts/content/`. `validateCourse` is pure, `compileCourseDir` reads `content/`, and a Vite plugin serves the Course as `virtual:course`, which the app imports through `src/content`. Any content error fails `vite build` and the dev server start. `npm run content:check` validates on its own.
  - **Pinyin rule**: Pinyin is compared with CC-CEDICT, ignoring spaces, capitals and punctuation. A Word must match its own entry. A Phrase or Scene line may be split into dictionary words. 不 must show the spoken tone (bú before a 4th tone). 一 may be yī or the sandhi tone. Third-tone sandhi stays unmarked.
  - **Dictionaries**: after the developer's question about free-tier load, it was agreed to commit only extracts. `npm run content:dicts` downloads CC-CEDICT and HanDeDict into the gitignored `.cache/dictionaries/` (~75 MB raw) and writes `content/dictionaries/*.u8`, which keep only the entries whose headword occurs in the content, plus the original licence headers. Builds on CI and Cloudflare therefore need no download, and Supabase is not involved. New Chinese text fails the build with a hint to rerun the script.
  - **HSK levels** were checked against `ivankra/hsk30`: 水, 茶 and 谢谢 are level 1. 你好, 这个, 我要, 不辣 and 买单 are on no HSK 3.0 list, so they are `travel`.
  - **Tests**: 40 Vitest tests in `scripts/content/` (each rejection rule, a known-good fixture, and the real `content/`). The build failure was checked by hand: wrong tone on 茶 → `content\items.yaml items[3].pinyin: Pinyin "chà" does not match CC-CEDICT for 茶`.

