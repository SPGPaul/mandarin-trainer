# 07: Review queue

**What to build:** Home shows how many Items are due. The Review page runs a session of the due Items with the Lesson engine's Exercise types: it grades them, reschedules them through FSRS, awards 1 XP per Item (once per Item per day) and saves the batch. Due review Items are also mixed into Lessons.

**Blocked by:** 06 Save progress

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The due count on Home matches the scheduler
- [x] A review session updates cards and the review log, and adds XP events
- [x] Engine tests cover review sessions and the mixing of review Items into Lessons

## Comments

- 2026-11-29: Done in code; **the migration `supabase/migrations/20261129190000_review_sessions.sql` still has to be applied to the live Supabase project** (SQL editor). It is idempotent and grants its privileges explicitly.
  - **Study day**: the daily XP rule uses `studyDay()` from 08's `src/progress/rules.ts` (Europe/Berlin, 04:00 boundary, DST-safe). That function landed on main while this ticket was in progress, so the copy on this branch was dropped in the rebase.
  - **Due Items** (`dueItems` in `src/progress/scheduler.ts`): cards with `due <= now`, most overdue first. It uses the same check as `scheduleSession`, so the count on Home is exactly what a session would reschedule. `dueInCourse` (`src/progress/due.ts`) drops Items no longer in the Course.
  - **Engine**: `startReview(course, due)` plays up to `REVIEW_SIZE` (20) due Items: a listen-and-pick each, then match pairs. Misses come back once at the end, grading is the same as in a Lesson, and the result has no Lesson XP. `startLesson(…, { review })` mixes up to `REVIEW_IN_LESSON` (3) due Items from earlier Lessons into the Practice as listen-and-pick, spread among the other Exercises. To stay within 15, generated tone drills on Items are dropped first. A due Item the Lesson practises anyway gets no extra Exercise.
  - **XP** (`sessionBatch` in `src/progress/sync.ts`): every *due* Item that gets reviewed earns 1 XP (`reason: 'review'`, `itemId`), at most once per Item and study day. That holds in a review session and for due Items in a Lesson, as the developer decided. First learning earns none. The rule is checked on the client against the loaded XP events, so two devices reviewing the same Item at the same moment could both earn it.
  - **Batch**: `SessionBatch` has `kind: 'lesson' | 'review'`. A review batch completes no Lesson. Supabase: new table `review_sessions` (RLS, grants), the FKs of `review_log` / `xp_events` to `lesson_completions` are dropped, and `save_session` branches on `kind` (a missing kind means lesson, so old clients still work).
  - **UI**: Home shows "N Items fällig" (a link to Review) or "Keine Items fällig". `/review` shows the count and "Los geht’s". `/review/session` plays the due Items (fixed at its start) full-screen through the shared `PlaySession`, ending on "Wiederholung geschafft!" with +XP. The end screen now shows all XP earned, review XP included. A Lesson now waits for the progress to load before it starts, so it knows which Items are due.
  - **Tests**: due Items vs scheduler (3), engine review sessions and mixing (10), sync review batch and daily XP rule (4), UI against the fake (5: Home count = scheduler, nothing due, a full review session, Review page with nothing due, mixing into a Lesson with its XP), and Playwright with a fake clock (Lesson → 15 min later 7 Items due → review → +7 XP → nothing due after a reload).
  - The SQL was not run against a database here (Docker was not running). Apply it in the SQL editor and check one review session.
- 2026-11-29: The migration was applied to the live Supabase project by hand (SQL editor), together with the other v1 migration still missing. Checked afterwards: the live API now finds `review_sessions` and `leaderboard()` and refuses them to anonymous callers.
