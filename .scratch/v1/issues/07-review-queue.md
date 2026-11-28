# 07: Review queue

**What to build:** Home shows how many Items are due. The Review page runs a session of the due Items with the Lesson engine's Exercise types: it grades them, reschedules them through FSRS, awards 1 XP per Item (once per Item per day) and saves the batch. Due review Items are also mixed into Lessons.

**Blocked by:** 06 Save progress

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] The due count on Home matches the scheduler
- [ ] A review session updates cards and the review log, and adds XP events
- [ ] Engine tests cover review sessions and the mixing of review Items into Lessons
