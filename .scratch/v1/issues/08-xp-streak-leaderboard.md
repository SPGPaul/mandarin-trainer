# 08: XP, Streak and Leaderboard

**What to build:** Home shows the current Streak. The Leaderboard page shows this week's XP ranking of the three Learners, last week's winner with a crown, and each Learner's current Streak and total XP. All of it is computed from XP events.

**Blocked by:** 06 Save progress

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] A progress-rules module, built test-first, covering:
  - a Studied day at 10 XP or more
  - the Europe/Berlin day ending at 04:00, including DST changes
  - one automatic freeze per week that doesn't carry over
  - weeks starting Monday 04:00
  - last week's winner
- [ ] A database view or RPC that exposes only weekly and total XP per Learner to the other Learners
- [ ] The Leaderboard renders correctly with 1, 2 and 3 active Learners
