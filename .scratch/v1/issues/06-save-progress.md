# 06: Save progress

**What to build:** When a Learner finishes a Lesson, the session result is saved as one batch, with retry: card states via ts-fsrs, the review log, XP events and the completion. Home shows the lesson path by Stage and Unit, with finished Lessons marked and the next one unlocked. Redoing a Lesson works and earns redo XP.

**Blocked by:** 02 Username login, 05 Play a Lesson

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] Supabase migrations for card state, review log, XP events and Lesson completions, with RLS limiting each Learner to their own rows
- [x] A scheduler wrapper over ts-fsrs (FSRS-6), built test-first
- [x] The sync batch retries on failure, tested against the in-memory fake
- [x] Playwright e2e against the fake backend: log in → play the sample Lesson → end screen → reload → Lesson marked done

## Comments

- 2026-11-29: Done in code; **the migration still has to be applied to the live Supabase project** (SQL editor or `supabase db push`), because CI never touches Supabase.
  - **Scheduler** (`src/progress/scheduler.ts`): `scheduleSession(cards, grades, now)` over **ts-fsrs 5.4.2** (pinned exactly). Its default weights are FSRS-6 (21 parameters). v6 was skipped: it was a month old, async, and defaults to FSRS-7. Again/Hard/Good → ratings 1/2/3. The first Lesson of an Item creates its card. A card that isn't due yet is left alone and gets no review-log entry. Fuzz is off; learning steps keep the ts-fsrs defaults (1m, 10m).
  - **Lesson path** (`src/progress/path.ts`): one strict order over the whole Course (Stage → Unit → Lesson), as the developer decided. Finished = done (open for a redo), the first unfinished one = next, everything after it is locked. It is only locked on Home: `/lesson/<id>` still opens any Lesson. That's how the e2e reaches the Unit 4 sample Lesson, which sits behind Unit 1.
  - **Sync** (`src/progress/sync.ts`): `sessionBatch` builds a batch: changed cards, review log, one XP event (`lesson` or `lesson-redo`) and the completion. `syncSession` retries with backoff of 1 s, doubling, capped at 30 s, until the save succeeds. Each batch has a random id, so a resent batch is ignored (no double XP after a lost reply).
  - **Backend**: `loadProgress` / `saveSession`. Supabase: `supabase/migrations/20261129000000_progress.sql`, with tables `card_states`, `review_log`, `xp_events`, `lesson_completions`, RLS `learner_id = auth.uid()` on each, and an RPC `save_session(batch jsonb)` (security invoker, one transaction, a no-op when the session id already exists). The fake swaps in the new rows at once, can fail saves on purpose (`failingSaves`), and keeps progress in `localStorage` in the e2e build.
  - **UI**: `ProgressProvider` loads progress after login, books a finished Lesson locally at once (so Home is right straight away) and saves it in the background. The end screen shows "Wird gespeichert …" / "Gespeichert ✓". Home marks done ✓, highlights next and locks the rest 🔒.
  - **Known gap**: a batch that is still being retried is lost if the app is closed or reloaded before it succeeds. It isn't persisted locally, since the app is online-only.
  - **Tests**: at the four seams agreed with the developer: the scheduler (4), the path rules (4), sync against the fake (7: retry/backoff, cap, nothing visible until success, sending the same batch twice, a redo, batch building), and Playwright (log in → sample Lesson → end screen "Gespeichert" → reload → done ✓). The App test now checks that a new Learner only has the first Lesson open.
- 2026-11-29: Live fix. After the migration, every progress read returned **403**: this Supabase project gives new tables no default privileges for `authenticated`. Also, while loading failed, Home silently showed every Lesson as locked. Fixed:
  - `supabase/migrations/20261129120000_progress_grants.sql` grants `authenticated` select/insert/update/delete on the four tables and execute on `save_session`. It was applied by hand on the live project and is idempotent. **Rule for later migrations: always grant table privileges explicitly.**
  - Home shows "Fortschritt wird geladen …" while loading and an alert "Fortschritt konnte nicht geladen werden …" while loading fails. Nothing is shown as locked until the progress is known, and loading keeps retrying with backoff. Covered by an App test against the fake (`failingLoads`).
  - Cloudflare Workers Builds had not built the 06 push: the Cloudflare GitHub app did not have access to the repo any more. The developer re-added it.
