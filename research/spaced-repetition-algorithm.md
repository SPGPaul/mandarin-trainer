# Spaced-repetition algorithm and library for the Review queue

Resolves ticket `04-spaced-repetition-algorithm`. Researched 2026-11-28.

## Recommendation

Use **FSRS** through **`ts-fsrs` v6** (MIT, maintained by the Open Spaced Repetition org). Pin the scheduler to **FSRS-6** for now. Save the review log from day one so cards can be replayed into FSRS-7 later. Drop Hard/Easy buttons and grade automatically: a wrong answer is `Again`, a slow or hinted correct answer is `Hard`, and any other correct answer is `Good`. Leave `Easy` unused. Create a word's card when a Lesson first teaches the word, and record the lesson as the card's first review. Merge all exercises on one word in one session into a single review.

SM-2 and Leitner were considered and rejected (reasons below). Neither needs a library worth depending on.

## 1. Algorithms compared

| | Leitner | SM-2 | FSRS |
|---|---|---|---|
| Model | Boxes. A correct answer moves the item up one box and a wrong answer sends it back to box 1. Each box has a fixed interval. | Per-item ease factor (EF). Intervals: I(1)=1, I(2)=6, I(n)=I(n-1)·EF. Grade q is 0–5. If q<3, repetitions restart. EF never goes below 1.3. [S1] | Memory model with Difficulty, Stability and Retrievability (DSR). Each review is scheduled for when predicted recall falls to a desired retention, e.g. 0.9. [S2] |
| Grade input | Binary | 0–5 scale built around self-judged ease ("hesitation", "serious difficulty") [S1] | Again/Hard/Good/Easy. Hard counts as a **pass** [S5]. |
| Late or irregular reviews | Ignores time | Ignores elapsed time beyond the planned interval | Elapsed time is a direct model input. "Much better at scheduling cards that have been reviewed late." [S2] |
| Calibration evidence | Duolingo's HLR paper used it as a baseline that HLR beat [S6] | Legacy Anki algorithm, replaced by FSRS as the modern option [S5] | Best non-neural results in the 10k-user Anki benchmark. Even FSRS-7 with *default* (unoptimised) parameters has log loss 0.3620 vs 0.4694 for Duolingo's HLR [S3]. |
| Per-item state | 1 int (box) + due date | EF, repetition count, interval, due | ~10 small fields (§4) |

Why FSRS fits this app:
- **Grading without self-assessment.** SM-2's 0–5 scale depends on the learner judging their own ease, which we cannot observe. FSRS works with pass/fail. Community reports say Again/Good-only users get *more* accurate predictions, and the benchmark has a `--two_buttons` mode that folds Hard and Easy into Good [S3][S7]. Those reports are forum evidence, not official FSRS documentation. The one habit FSRS cannot adapt to is using Hard for a lapse [S5]. Auto-grading removes that risk, because a wrong answer always maps to Again.
- **Irregular study.** Three colleagues will miss days. FSRS bases each schedule on actual elapsed time. SM-2 and Leitner do not.
- **No training data needed.** Default parameters are a usable baseline. The optimiser needs "a few hundred" reviews per learner before it helps [S5], so skip it at first.
- **Leitner's one advantage is that it is trivial.** It has no notion of elapsed time or forgetting probability. Duolingo's own published research went past it to a trained model (HLR) [S6]. FSRS outperforms HLR in turn [S3].

## 2. Library: `ts-fsrs`

| Package | Algorithm | Version / last publish | License | Notes |
|---|---|---|---|---|
| **`ts-fsrs`** | FSRS-3 … FSRS-7 | 6.0.1, 2026-11-22 [S8] | MIT [S4] | Official Open Spaced Repetition implementation. ESM + CJS + UMD. TypeScript. Single runtime dependency `@open-spaced-repetition/srs-kit` 1.0.1, BSD-3-Clause, same repo [S8]. |
| `femto-fsrs` | FSRS-5 only | 2.0.0, 2025-05-03 [S8] | MIT | Minimal (18 KB). Stuck on an older model. Not from the FSRS org. |
| `supermemo` | SM-2 | 2.0.23, 2025-03-20 [S8] | MIT | Fine, but it is SM-2. The algorithm is about 15 lines and could be written by hand if ever wanted. |

Facts checked against the `ts-fsrs@6.0.1` tarball and a local run (Node 24.13):
- API: `const s = await DefaultScheduler({ version, desiredRetention, enableFuzz, maximumInterval, learningSteps, relearningSteps })`, then `s.newCard({ now })` and `s.review({ card, grade, now })`, which returns `{ card, revlog }` without mutating its input. `s.preview()` returns all four outcomes [S4].
- `Rating` = `{ Manual: 0, Again: 1, Hard: 2, Good: 3, Easy: 4 }` (from `dist/*.d.mts`).
- `DefaultScheduler()` defaults to **FSRS-7** [S4]. FSRS-6 is selected with `version: 'FSRS-6'`.
- The package declares `engines.node >= 24.0.0` [S8]. This only constrains build tooling. The code runs in the browser: an esbuild `--platform=browser` bundle of a test script using FSRS-6 and FSRS-7 came to about 62 KB minified. Card IDs use `crypto.randomUUID` and have a fallback when it is unavailable (seen in `middlewares-*.mjs`).
- v6 renamed the v5 fields: `due`→`dueAt`, `last_review`→`lastReviewAt`, and so on. The legacy `fsrs()`/`createEmptyCard` names remain exported but should not be used in new code [S9].
- Moving FSRS-6 cards to FSRS-7 is done by replaying the full review history with `Reschedule.replay()`, not by copying values. **Keep the revlog** [S9].

Why pin FSRS-6 rather than take the default FSRS-7: v6 and FSRS-7 shipped in October–November 2026 [S8]. The FSRS-7 card stores one extra float. Upstream's own migration guide recommends moving the API to v6 first and the model second [S9]. FSRS-7 does score better in the benchmark, especially on same-day reviews [S3], so switching later is a cheap one-line change plus a replay. Starting on FSRS-7 now is also defensible. The deciding factor is how much risk we accept in brand-new code.

## 3. Lessons, not flashcards: how to feed the scheduler

The project's GLOSSARY defines the Review queue as words "chosen by spaced repetition independent of the lesson path". This design is an inference built on the sources:

1. **Card creation.** The first time a Lesson introduces a word, call `newCard` for that (Learner, word) and immediately `review` it with the grade earned in that lesson. The lesson is the first review, so there is no separate "new cards" stage.
2. **One review per word per session.** A lesson can test the same word several times, through tiles, matching and listening. Fold those exposures into one grade at the end of the session. Duolingo's HLR data does the same: its `p_recall` is the "proportion of exercises from this lesson/practice where the word/lexeme was correctly recalled" [S10].
3. **Automatic grade mapping:**
   - Any wrong answer for the word in the session → `Again`.
   - All correct, but slow or with a hint/retry → `Hard`. Keep the threshold simple: a per-exercise-type time limit in ms.
   - All correct and on time → `Good`.
   - `Easy` → not used. It is not needed (§1), and response time is too noisy to infer it safely.
4. **Words met again in later lessons.** This is also memory evidence. Record a review only if the word is due or nearly due. Otherwise skip the scheduler update, or the lesson path will inflate stability.
5. **Review queue.** Today's queue is the cards with `dueAt <= end of today`. Sort them by lowest retrievability (`scheduler.model.forgettingCurve`) and cap the count per day [S4].
6. **Learning steps.** Anki recommends keeping learning steps under one day [S5]. A web app with one session per day can disable short-term steps entirely (`enableShortTerm: false`) or keep the defaults. In the local run, a first `Good` on FSRS-7 defaults went straight to a 4.8-day interval.

## 4. Persisted state per (Learner, word)

A `ts-fsrs` v6 card, from a local run:

```json
{"stability":3.9221,"stabilityFast":3.13768,"difficulty":3.53,"state":2,"scheduleStatus":"review",
 "dueAt":"2026-01-06T03:39:55.164Z","lastReviewAt":"2026-01-01T09:00:00.000Z",
 "cardId":"…uuid…","reps":1,"lapses":0,"scheduledDays":4.78,"learningStep":0}
```

- FSRS-6 cards are the same minus `stabilityFast`. Essential fields: 3 floats (2 on FSRS-6), 2 timestamps, and 5 small ints/enums. That is about 250–300 bytes as JSON, or under 64 bytes as columns.
- The review log has one row per review: pre-review snapshot, rating and `reviewTime`, about 300 bytes JSON. It is needed for FSRS-6→7 replay, rollback and later optimisation. Rough upper bound: 3 learners × 1,000 words × 20 reviews ≈ 60k rows ≈ 18 MB JSON, which IndexedDB or a small DB handles easily. Keep it.
- `cardId` can be the app's own `(learnerId, wordId)` key instead of the generated UUID.

## Open points for later tickets

- The response-time thresholds for `Hard` depend on the exercise type and need tuning.
- Whether to run the optimiser (`@open-spaced-repetition/binding`) once each learner has a few hundred reviews [S4][S5].
- Whether the app is offline-first or server-first decides where cards and revlogs live. This file does not settle that.

## Sources

- [S1] SuperMemo, "Algorithm SM-2" — https://super-memory.com/english/ol/sm2.htm
- [S2] Open Spaced Repetition, "ABC of FSRS" — https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS
- [S3] Open Spaced Repetition, SRS benchmark (10k Anki collections; log loss / RMSE(bins) / AUC tables; `--two_buttons` option) — https://github.com/open-spaced-repetition/srs-benchmark
- [S4] `ts-fsrs` README (v6.0.1, read from npm tarball) and repo — https://github.com/open-spaced-repetition/ts-fsrs ; API docs https://open-spaced-repetition.github.io/ts-fsrs/
- [S5] Anki Manual, Deck Options → FSRS — https://docs.ankiweb.net/deck-options.html
- [S6] Settles & Meeder, "A Trainable Spaced Repetition Model for Language Learning", ACL 2016 — https://aclanthology.org/P16-1174/ (Leitner/Pimsleur baselines are described in the paper; the PDF could not be text-extracted for this note)
- [S7] Anki forums, pass/fail with FSRS (community evidence, not official) — https://forums.ankiweb.net/t/pass-fail-grading-as-default/34147 , https://forums.ankiweb.net/t/pass-fail-ease-reset-to-250-daily-fsrs-not-for-me-right/37993
- [S8] npm registry metadata (`npm view`): https://www.npmjs.com/package/ts-fsrs , https://www.npmjs.com/package/@open-spaced-repetition/srs-kit , https://www.npmjs.com/package/femto-fsrs , https://www.npmjs.com/package/supermemo
- [S9] `ts-fsrs` v5→v6 and FSRS-7 migration guide — https://open-spaced-repetition.github.io/ts-fsrs/guide/migration
- [S10] Duolingo, `halflife-regression` repo (MIT; dataset field definitions) — https://github.com/duolingo/halflife-regression
