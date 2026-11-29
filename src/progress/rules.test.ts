import { describe, expect, it } from 'vitest'
import type { XpEvent } from '../backend/types.ts'
import { dailyXp, leaderboard, streak, studyDay, studyWeek } from './rules.ts'

describe('the study day (Europe/Berlin, ending at 04:00)', () => {
  it('counts the hours after midnight up to 04:00 as the day before', () => {
    // Winter (CET, UTC+1): 03:59 and 04:00 local.
    expect(studyDay('2026-12-02T02:59:00Z')).toBe('2026-12-01')
    expect(studyDay('2026-12-02T03:00:00Z')).toBe('2026-12-02')
    // Summer (CEST, UTC+2).
    expect(studyDay('2026-07-15T01:59:00Z')).toBe('2026-07-14')
    expect(studyDay('2026-07-15T02:00:00Z')).toBe('2026-07-15')
  })

  it('keeps the 04:00 boundary on the day the clocks go forward', () => {
    // 2027-03-28: 02:00 CET → 03:00 CEST. 04:00 CEST is 02:00 UTC.
    expect(studyDay('2027-03-28T01:59:00Z')).toBe('2027-03-27')
    expect(studyDay('2027-03-28T02:00:00Z')).toBe('2027-03-28')
  })

  it('keeps the 04:00 boundary on the day the clocks go back', () => {
    // 2026-10-25: 03:00 CEST → 02:00 CET. 04:00 CET is 03:00 UTC.
    expect(studyDay('2026-10-25T02:59:00Z')).toBe('2026-10-24')
    expect(studyDay('2026-10-25T03:00:00Z')).toBe('2026-10-25')
  })

  it('takes a Date as well as an ISO string', () => {
    expect(studyDay(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-02')
  })
})

/** XP events at noon Berlin time (11:00 UTC in winter) on each given day. */
const xpOn = (...days: [string, number][]): XpEvent[] =>
  days.map(([day, amount]) => ({ amount, reason: 'lesson', at: `${day}T11:00:00Z` }))

describe('the Streak', () => {
  it('counts a day with 10 XP or more as studied, and a day with less as missed', () => {
    expect(streak(dailyXp(xpOn(['2026-11-30', 10])), '2026-11-30')).toBe(1)
    expect(streak(dailyXp(xpOn(['2026-11-30', 9])), '2026-11-30')).toBe(0)
    expect(streak(dailyXp(xpOn(['2026-11-30', 5], ['2026-11-30', 5])), '2026-11-30')).toBe(1)
  })

  it('counts consecutive Studied days, and today does not break it before it is over', () => {
    // Tue 2026-12-01 … Thu 2026-12-03.
    const daily = dailyXp(xpOn(['2026-12-01', 10], ['2026-12-02', 15], ['2026-12-03', 10]))
    expect(streak(daily, '2026-12-03')).toBe(3)
    expect(streak(daily, '2026-12-04')).toBe(3)
  })

  // The week Mon 2026-11-30 … Sun 2026-12-06.
  it('forgives the first missed day of a week, without counting it', () => {
    const daily = dailyXp(xpOn(['2026-11-30', 10], ['2026-12-01', 10], ['2026-12-03', 10], ['2026-12-04', 10]))
    expect(streak(daily, '2026-12-04')).toBe(4)
  })

  it('breaks on the second missed day of the same week', () => {
    // Missed Tuesday (forgiven) and Thursday (breaks): only Friday is left.
    const daily = dailyXp(xpOn(['2026-11-30', 10], ['2026-12-02', 10], ['2026-12-04', 10]))
    expect(streak(daily, '2026-12-04')).toBe(1)
    // Two missed days in a row.
    expect(streak(dailyXp(xpOn(['2026-11-30', 10], ['2026-12-01', 10], ['2026-12-04', 10])), '2026-12-04')).toBe(1)
  })

  it('gives every week its own freeze, and an unused one does not carry over', () => {
    // One missed day in each week: Wed 2026-12-02 and Wed 2026-12-09.
    const oneMissEachWeek = ['2026-11-30', '2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-10']
    expect(streak(dailyXp(xpOn(...oneMissEachWeek.map((d): [string, number] => [d, 10]))), '2026-12-10')).toBe(9)

    // No miss in the first week, two in the second (Tue 12-08, Thu 12-10): the second one breaks.
    const twoMissesInWeekTwo = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-09', '2026-12-11']
    expect(streak(dailyXp(xpOn(...twoMissesInWeekTwo.map((d): [string, number] => [d, 10]))), '2026-12-11')).toBe(1)
  })

  it('keeps the Streak through a forgiven yesterday while today is not over', () => {
    const daily = dailyXp(xpOn(['2026-11-30', 10], ['2026-12-01', 10], ['2026-12-02', 10]))
    expect(streak(daily, '2026-12-04')).toBe(3) // Thursday missed and forgiven, Friday still open
    expect(streak(daily, '2026-12-05')).toBe(0) // Friday missed too
  })
})

describe('the week', () => {
  it('runs from Monday 04:00 to Monday 04:00, Berlin time', () => {
    expect(studyWeek('2026-11-30')).toBe('2026-11-30') // Monday
    expect(studyWeek('2026-12-06')).toBe('2026-11-30') // Sunday
    // Monday 2026-12-07 03:59 CET still belongs to the week before; 04:00 starts the new one.
    expect(studyWeek(studyDay('2026-12-07T02:59:00Z'))).toBe('2026-11-30')
    expect(studyWeek(studyDay('2026-12-07T03:00:00Z'))).toBe('2026-12-07')
  })
})

describe('the Leaderboard', () => {
  // This week starts Mon 2026-12-07; last week was Mon 2026-11-30 … Sun 2026-12-06.
  const today = '2026-12-09'

  it("ranks the Learners by this week's XP and shows total XP and Streak", () => {
    const rows = leaderboard(
      [
        { id: 'a', name: 'Anna', daily: dailyXp(xpOn(['2026-12-04', 50], ['2026-12-08', 10])) },
        { id: 'b', name: 'Ben', daily: dailyXp(xpOn(['2026-12-08', 15], ['2026-12-09', 15])) },
        { id: 'c', name: 'Clara', daily: {} },
      ],
      today,
    )
    expect(rows.map((r) => [r.name, r.weekXp, r.totalXp, r.streak])).toEqual([
      ['Ben', 30, 30, 2],
      ['Anna', 10, 60, 1],
      ['Clara', 0, 0, 0],
    ])
  })

  it('resets the weekly XP on Monday at 04:00', () => {
    const daily = dailyXp([
      { amount: 20, reason: 'lesson', at: '2026-12-07T02:59:00Z' }, // Mon 03:59: last week
      { amount: 5, reason: 'lesson', at: '2026-12-07T03:00:00Z' }, // Mon 04:00: this week
    ])
    const [row] = leaderboard([{ id: 'a', name: 'Anna', daily }], '2026-12-07')
    expect(row.weekXp).toBe(5)
    expect(row.totalXp).toBe(25)
  })

  it("crowns last week's winner, even when someone else leads this week", () => {
    const rows = leaderboard(
      [
        { id: 'a', name: 'Anna', daily: dailyXp(xpOn(['2026-11-30', 40], ['2026-12-08', 10])) },
        { id: 'b', name: 'Ben', daily: dailyXp(xpOn(['2026-12-01', 30], ['2026-12-08', 20])) },
        { id: 'c', name: 'Clara', daily: dailyXp(xpOn(['2026-11-23', 99])) }, // two weeks ago
      ],
      today,
    )
    expect(rows.map((r) => [r.name, r.lastWeekWinner])).toEqual([
      ['Ben', false],
      ['Anna', true],
      ['Clara', false],
    ])
  })

  it('crowns everyone tied for first last week, and nobody when nobody earned XP', () => {
    const tied = leaderboard(
      [
        { id: 'a', name: 'Anna', daily: dailyXp(xpOn(['2026-12-02', 20])) },
        { id: 'b', name: 'Ben', daily: dailyXp(xpOn(['2026-12-05', 20])) },
      ],
      today,
    )
    expect(tied.map((r) => r.lastWeekWinner)).toEqual([true, true])

    const quiet = leaderboard([{ id: 'a', name: 'Anna', daily: dailyXp(xpOn(['2026-12-08', 20])) }], today)
    expect(quiet[0].lastWeekWinner).toBe(false)
  })
})
