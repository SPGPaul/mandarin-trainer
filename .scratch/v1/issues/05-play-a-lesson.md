# 05: Play a Lesson

**What to build:** A Learner opens the sample Lesson and plays it end to end:

- the Scene, with tap-to-hear and German reveal, and highlighted new Items that open a teaching card
- 10–15 generated Exercises with real audio: listen-and-pick, tone drill, tiles both ways, match pairs
- missed Exercises once more
- the Role-play
- the end screen, with per-Item grades and XP

Nothing is saved yet.

**Blocked by:** 03 Content format and validator, 04 Audio pipeline

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] The Lesson engine is a pure module, built test-first: sequence generation, distractors, re-queue once before the Role-play, grading Again/Hard/Good, XP per the rules
- [ ] The UI follows prototype variant B (branch `prototype/lesson-anatomy`) and is mobile-first
- [ ] Audio plays on tap in iPhone Safari
- [ ] Pinyin shows above characters, with the spoken tone displayed for 不/一
