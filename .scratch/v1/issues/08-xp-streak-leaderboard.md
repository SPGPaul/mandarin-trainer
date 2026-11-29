# 08: XP, Streak and Leaderboard

**What to build:** Home shows the current Streak. The Leaderboard page shows this week's XP ranking of the three Learners, last week's winner with a crown, and each Learner's current Streak and total XP. All of it is computed from XP events.

**Blocked by:** 06 Save progress

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] A progress-rules module, built test-first, covering:
  - a Studied day at 10 XP or more
  - the Europe/Berlin day ending at 04:00, including DST changes
  - one automatic freeze per week that doesn't carry over
  - weeks starting Monday 04:00
  - last week's winner
- [x] A database view or RPC that exposes only weekly and total XP per Learner to the other Learners
- [x] The Leaderboard renders correctly with 1, 2 and 3 active Learners

## Comments

- 2026-11-29: Done in code; **the migration `supabase/migrations/20261129181500_leaderboard.sql` still has to be applied to the live Supabase project** (SQL editor), because CI never touches Supabase.
  - **Progress rules** (`src/progress/rules.ts`, pure, 15 tests):
    - `studyDay(at)`: the Europe/Berlin date of an instant, hours before 04:00 counting as the day before. It reads the Berlin wall clock (not "UTC minus 4 h"), so the boundary stays at 04:00 on both DST change days. **Exported for 07 Review queue** (review XP once per Item per day).
    - `studyWeek(day)`: the Monday of a study day's week, so a week runs Monday 04:00 → Monday 04:00.
    - `dailyXp(events)` sums XP per study day; a Studied day has ≥ `STUDIED_DAY_XP` (10).
    - `streak(daily, today)`: walks forward from the first Studied day. The first missed day of a week is forgiven (it doesn't add to the Streak), a second one in the same week breaks it; freezes don't carry over. Today not being studied yet breaks nothing.
    - `leaderboard(learners, today)`: this week's XP (most first, ties by name), total XP, Streak, and `lastWeekWinner`. Ties for last week all get the crown; a week nobody earned XP in has no winner.
  - **Database**: RPC `leaderboard()` (security definer, callable only by `authenticated`, explicit grants). **Deviation from the ticket wording**: it returns XP **per Learner and study day**, not only weekly and total XP, because the Leaderboard also shows every Learner's Streak, which can't be derived from weekly sums. It exposes nothing else (no Lessons, Items, cards or timestamps), and `xp_events` itself stays RLS-limited. Display names come from `auth.users` metadata (`display_name`, …, else the username).
  - **Backend**: `loadLeaderboard()` on the interface; the fake takes seeded XP per username (`xp` option).
  - **UI**: Home shows "🔥 n Tage Streak" once progress is loaded. The Leaderboard lists all Learners ("(du)" for oneself, 👑 for last week's winner, weekly XP, Streak, total XP), with a load error + retry. The logged-in Learner's own row uses local progress, so a Lesson just finished counts at once.
  - **Tests**: the rules (15) and the Leaderboard with 1, 2 and 3 Learners plus the Streak on Home, against the fake (4).

- 2026-11-29: The migration was applied to the live Supabase project by hand (SQL editor), together with the other v1 migration still missing. Checked afterwards: the live API now finds `review_sessions` and `leaderboard()` and refuses them to anonymous callers.
