# What one Lesson looks like

Type: prototype
Status: resolved
Blocked by: 06

## Question

What does a single Lesson look like end to end: its Exercise mix (listening, sentence tiles, matching, tone drills), length, how new words are introduced, how Pinyin fading appears, and how a Lesson feeds the Review queue? Answer by reacting to a rough clickable prototype.

## Answer

Resolved by prototype on 2026-11-28. The prototype is on the throwaway branch `prototype/lesson-anatomy` at `prototypes/lesson-anatomy/index.html`. It holds three variants (A teach-then-practise, B scene-first, C short rounds), switchable with `?variant=`. The developer picked **B (scene first)**, with these refinements:

- **Structure of a Lesson**:
  1. **Scene**: a short dialogue in the Unit's situation. Tapping a line plays it and reveals the German. New items are marked, and tapping a marked item opens a **mini teaching card** with characters, Pinyin, German and audio. The card is optional and adds no extra screen.
  2. **Practice**: Exercises drawn from the Scene (listen and pick, tone drill, sentence tiles in both directions, match pairs). Review-queue items are mixed in.
  3. **Missed Exercises come back once**, before the Role-play.
  4. **Role-play**: the other person speaks a line of the Scene and the Learner picks their answer.
- **Length**: 10–15 Exercises, about 5–8 minutes. A 15-minute day is about one Lesson plus the Review queue.
- **Units that aren't scenes**: tone Lessons in Unit 0 skip the Scene. Every other Lesson, Numbers & prices included, has at least a mini-scene (e.g. a market stall with 多少钱).
- **Pinyin fading**: automatic. Pinyin fades once an item has been answered correctly a few times in review, and there is a manual override in settings. Tapping faded Pinyin reveals it but counts as a hint.
- **Feeding the Review queue**: every item practised in a Lesson gets one grade for that session: Again = any mistake, Hard = hint used or slow, Good = clean. The end screen shows the grades. This matches [Spaced-repetition algorithm and library](04-spaced-repetition-algorithm.md).
- Nothing was taken from variants A or C.
