# Spaced-repetition algorithm and library

Type: research
Status: resolved
Blocked by: —

## Question

Which spaced-repetition algorithm should drive the Review queue (e.g. FSRS vs SM-2 vs simpler Leitner), and which maintained JavaScript/TypeScript library implements it? Consider how it handles items learned in lessons rather than flashcards, grading from exercise correctness (no manual 'hard/easy' buttons), and how much state per word per Learner it needs.

## Answer

Findings: branch `research/spaced-repetition-algorithm`, file `research/spaced-repetition-algorithm.md`.

- **Recommendation**: FSRS via `ts-fsrs` v6 (MIT, maintained by the Open Spaced Repetition org; about 62 KB minified). Pin `version: 'FSRS-6'` because FSRS-7 has only just shipped, keep the full review log, and migrate later by replaying it.
- **Why FSRS**: SM-2 and Leitner ignore the real time since the last review (which matters when Learners skip days), and SM-2 needs a self-rated grade. FSRS with default parameters beats Duolingo's HLR in the Anki benchmark.
- **Automatic grading**: wrong → Again, correct but slow or hinted → Hard, correct → Good. Easy is not used.
- **Words learned in Lessons**: a word's card is created when a Lesson first teaches it, and that counts as its first review. All Exercises on a word within one session merge into a single grade. Later Lessons only update a card when the word is due.
- **State**: about 300 bytes per Learner per word, plus about 300 bytes per review-log row.
