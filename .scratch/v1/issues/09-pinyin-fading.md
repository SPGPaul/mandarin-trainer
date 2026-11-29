# 09: Pinyin fading

**What to build:** The Pinyin above an Item fades automatically once the Learner knows it well. Tapping faded Pinyin reveals it and counts as a hint (Hard). Settings has a switch that turns automatic fading off.

**Blocked by:** 07 Review queue

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The fade threshold is an engine parameter based on card stability or clean reviews, and has a test
- [x] A reveal counts as a hint in grading
- [x] The settings switch is saved per Learner

## Comments

- 2026-11-29: Done in code; **the migration `supabase/migrations/20261129200000_learner_settings.sql` still has to be applied to the live Supabase project** (SQL editor). It is idempotent and grants its privileges explicitly. No content or audio changes.
  - **Threshold** (`FADE_STABILITY_DAYS` = 10 in `src/lesson/engine.ts`, chosen by the developer): `fadedItems(cards)` returns the Items whose card is in `review` and has an FSRS stability of at least 10 days. With clean answers that is the first Lesson plus 2 reviews (the 10-minute step and the one 2 days later, stability 2.3 → 11). Hard keeps the card in learning, so nothing fades. A mistake (Again) drops the stability to about 3, and the Pinyin shows again until 3 clean reviews (2.9 → 7.8 → 18.8). 21 days (Lesson + 3 clean reviews, about 13 days) was the alternative.
  - **Engine**: `reveal(run, item)` records a revealed Item in `run.revealed` on any step: Scene, learning card, Exercise, review session. `result` grades each revealed Item Hard at best (Again stays Again). An Item the session does not grade gets no grade from a reveal.
  - **UI**: `PlaySession` provides a `FadingContext` (`src/pages/lesson/Fading.tsx`): faded = `fadedItems(progress.cards)` while the switch is on, minus what was revealed this session. `ItemRuby` (Exercises, tiles, match, learning cards, teaching card) and `RubyText` in Scene lines (for the line's Items) show a dashed "···" with the name "Pinyin zu X zeigen" instead of the Pinyin. A tap shows it for the rest of the session. That control sits inside buttons (tiles, match, Scene line), so it is a `span role="button"` that stops the click: revealing never picks a tile or pair. Outside a session (end screen, sandhi hint, solution line) every Pinyin shows.
  - **Settings per Learner**: `Backend.loadSettings` / `saveSettings` with `Settings { pinyinFading }` (default on). Supabase: table `learner_settings` (one row per Learner, RLS `learner_id = auth.uid()`, grants select/insert/update for `authenticated`). `saveSettings` upserts, and no row means the defaults. The fake keeps settings with the progress rows (localStorage in the e2e build). `ProgressProvider` loads them alongside the progress, separately, with retry and backoff. `changeSettings` changes them at once and saves in the background through `retrying()` (the backoff loop from `syncSession`, now shared). A newer change replaces an older one still being retried. The switch in Profil ("Pinyin automatisch ausblenden", `role="switch"`) is disabled until the settings have loaded.
  - **Tests**: engine (8: threshold, Hard, mistake and recovery, no card, reveal in a Lesson / on a learning card / in a review / for an unpractised Item, mistake stays Again), UI against the fake (5 fading: match reveal → Schwer, hidden → Gut, switch off, learning card of a redone Lesson, Scene line; 3 settings: default on and persists, per Learner, retry after a failed save), Playwright (switch off survives a reload).
  - Not covered: the SQL was not run against a database here. After applying it, turn the switch off on one device and check that it is still off on another.
