# XP, Streak and Leaderboard rules

Type: grilling
Status: resolved
Blocked by: —

## Question

What exactly earns XP (Lessons, reviews, perfect runs?), what counts as a studied day for the Streak (day boundary, time zones while travelling to China, any freeze), and when/how the weekly Leaderboard resets?

## Answer

Resolved by grilling with the developer on 2026-11-28.

- **XP**:
  - Finishing a Lesson: **10 XP**, plus **+5** if there were no mistakes.
  - Redoing an already-finished Lesson: **5 XP** (no bonus).
  - Review: **1 XP per item reviewed**.
  - Nothing else earns XP.
- **Studied day**: a day on which the Learner earned **at least 10 XP**.
- **Time**: a fixed **Europe/Berlin** time zone. A day ends at **04:00**, and a week runs from **Monday 04:00 to Monday 04:00**.
- **Streak**: the number of consecutive Studied days. **One automatic Streak freeze per week**: the first missed day in a week is forgiven; a second missed day in the same week breaks the Streak.
- **Leaderboard page**: this week's XP ranking of the three Learners, last week's winner with a crown, and each Learner's current Streak and total XP. No leagues, prizes or promotion.
- **Defaults the agent added** (not discussed; change if wrong):
  - An item earns review XP at most once per day.
  - An unused Streak freeze does not carry over to the next week.
  - Streak and Leaderboard are calculated from the XP events stored per Learner ([Tech stack and architecture](08-tech-stack-and-architecture.md)) and are never stored as separate counters.
