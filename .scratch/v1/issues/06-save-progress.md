# 06: Save progress

**What to build:** When a Learner finishes a Lesson, the session result is saved as one batch, with retry: card states via ts-fsrs, the review log, XP events and the completion. Home shows the lesson path by Stage and Unit, with finished Lessons marked and the next one unlocked. Redoing a Lesson works and earns redo XP.

**Blocked by:** 02 Username login, 05 Play a Lesson

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] Supabase migrations for card state, review log, XP events and Lesson completions, with RLS limiting each Learner to their own rows
- [ ] A scheduler wrapper over ts-fsrs (FSRS-6), built test-first
- [ ] The sync batch retries on failure, tested against the in-memory fake
- [ ] Playwright e2e against the fake backend: log in → play the sample Lesson → end screen → reload → Lesson marked done
