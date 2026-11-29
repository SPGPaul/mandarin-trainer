// Progress rules (pure): Studied days, the Streak with its weekly freeze, weekly windows and the
// Leaderboard. Everything is computed from XP events; nothing is stored as a counter.
// Time is always Europe/Berlin; a day ends at 04:00 and a week runs Monday 04:00 → Monday 04:00.

/** A calendar date `YYYY-MM-DD` naming one study day. */
export type StudyDay = string

/** XP earned per study day. */
export type DailyXp = Record<StudyDay, number>

const DAY_END_HOUR = 4
/** A Studied day is one with at least this much XP. */
export const STUDIED_DAY_XP = 10

const berlin = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

/**
 * The study day an instant belongs to: its Europe/Berlin date, where the hours before 04:00 still
 * count as the day before. Safe across DST changes, which happen before 04:00.
 */
export function studyDay(at: Date | string): StudyDay {
  const parts = Object.fromEntries(berlin.formatToParts(new Date(at)).map((p) => [p.type, p.value]))
  const date = `${parts.year}-${parts.month}-${parts.day}`
  return Number(parts.hour) < DAY_END_HOUR ? addDays(date, -1) : date
}

/** Sums XP events per study day. */
export function dailyXp(events: readonly { amount: number; at: string }[]): DailyXp {
  const daily: DailyXp = {}
  for (const e of events) {
    const day = studyDay(e.at)
    daily[day] = (daily[day] ?? 0) + e.amount
  }
  return daily
}

const studied = (daily: DailyXp, day: StudyDay) => (daily[day] ?? 0) >= STUDIED_DAY_XP

/**
 * The current Streak on `today`: consecutive Studied days. The first missed day of each week is
 * forgiven (a Streak freeze; it doesn't count as a day and doesn't carry over to the next week);
 * a second missed day in the same week breaks the Streak.
 */
export function streak(daily: DailyXp, today: StudyDay): number {
  const days = Object.keys(daily).filter((d) => d <= today && studied(daily, d)).sort()
  if (days.length === 0) return 0
  let count = 0
  let frozenWeek: StudyDay | null = null
  // Walk forward from the first Studied day, so "first missed day of the week" means the earliest.
  for (let day = days[0]; day < today; day = addDays(day, 1)) {
    if (studied(daily, day)) count++
    else if (count > 0 && frozenWeek !== studyWeek(day)) frozenWeek = studyWeek(day)
    else count = 0
  }
  // Today is not over yet: not having studied today yet breaks nothing.
  return studied(daily, today) ? count + 1 : count
}

/** The week a study day belongs to, named by its Monday. A week starts Monday 04:00. */
export function studyWeek(day: StudyDay): StudyDay {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay() // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7))
}

export interface LeaderboardLearner {
  id: string
  name: string
  daily: DailyXp
}

export interface LeaderboardRow {
  id: string
  name: string
  /** XP earned this week (since Monday 04:00). */
  weekXp: number
  totalXp: number
  streak: number
  /** Had the most XP last week (ties all win; nobody wins a week without XP). */
  lastWeekWinner: boolean
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** XP earned in the week that starts on `week` (a Monday). */
function xpInWeek(daily: DailyXp, week: StudyDay): number {
  return sum(Object.entries(daily).filter(([day]) => studyWeek(day) === week).map(([, xp]) => xp))
}

/** This week's ranking on `today`, most XP first. */
export function leaderboard(learners: readonly LeaderboardLearner[], today: StudyDay): LeaderboardRow[] {
  const week = studyWeek(today)
  const lastWeek = addDays(week, -7)
  const best = Math.max(0, ...learners.map((l) => xpInWeek(l.daily, lastWeek)))
  return learners
    .map((l) => ({
      id: l.id,
      name: l.name,
      weekXp: xpInWeek(l.daily, week),
      totalXp: sum(Object.values(l.daily)),
      streak: streak(l.daily, today),
      lastWeekWinner: best > 0 && xpInWeek(l.daily, lastWeek) === best,
    }))
    .sort((a, b) => b.weekXp - a.weekXp || a.name.localeCompare(b.name, 'de'))
}

/** The day `n` days after `day` (calendar arithmetic, no time zone involved). */
function addDays(day: StudyDay, n: number): StudyDay {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
