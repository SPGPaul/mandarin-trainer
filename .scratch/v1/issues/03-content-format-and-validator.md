# 03: Content format and validator

**What to build:** The content source of truth: an Item registry and per-Lesson YAML files, compiled at build time into typed JSON that the app imports. The validator rejects bad content. Includes the Unit 4 Food & drink sample Lesson from the prototype (水, 茶, 我要, 这个, 不辣, 买单, plus 谢谢 and 你好).

**Blocked by:** 01 Scaffold and deploy

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] The schema covers:
  - Items: id, Hanzi, Pinyin, German, kind (Word/Phrase), HSK level or travel extra, source, optional phoneme override
  - Lessons: Unit, Stage, order, optional Scene lines with speaker + German, new Item ids, tile sentences, optional pinned Exercises
  - Units
- [ ] The validator rejects unknown Item references, Pinyin that doesn't match CC-CEDICT, Words missing from HanDeDict/CC-CEDICT, duplicate ids and Stage budget overruns. Each rule has a Vitest test
- [ ] The build fails on validation errors
- [ ] `content/LICENSE` (CC BY-SA 4.0) and `content/ATTRIBUTION.md` exist
- [ ] The dictionaries are fetched by a script rather than committed (they are large), and their licences are noted
