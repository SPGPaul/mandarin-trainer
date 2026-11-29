import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.tsx'
import type { Backend, LeaderboardEntry } from '../backend/types.ts'
import { dailyXp, leaderboard, studyDay } from '../progress/rules.ts'
import { useProgress } from '../progress/ProgressContext.tsx'
import { streakLabel } from './streakLabel.ts'

const CROWN_LABEL = 'Siegerin oder Sieger der letzten Woche'

/** This week's XP ranking of all Learners, last week's winner crowned, with each Streak and total XP. */
export function LeaderboardPage({ backend }: { backend: Backend }) {
  const { learner } = useAuth()
  const { status: progressStatus, progress } = useProgress()
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [today] = useState(() => studyDay(new Date()))
  const failed = failedAttempt === attempt

  useEffect(() => {
    let active = true
    backend.loadLeaderboard().then(
      (loaded) => active && setEntries(loaded),
      (error) => {
        console.error('Loading the Leaderboard failed', error)
        if (active) setFailedAttempt(attempt)
      },
    )
    return () => {
      active = false
    }
  }, [backend, attempt])

  // The logged-in Learner's own XP comes from local progress, so a Lesson just finished counts at once.
  const learners = (entries ?? []).map((e) => ({
    id: e.learnerId,
    name: e.displayName,
    daily: e.learnerId === learner?.id && progressStatus === 'ready' ? dailyXp(progress.xp) : e.dailyXp,
  }))
  const rows = leaderboard(learners, today)

  return (
    <section aria-busy={!entries && !failed}>
      <h1 className="text-2xl font-bold">Rangliste</h1>
      <p className="mt-1 text-sm text-mute">Diese Woche · neue Woche ab Montag 04:00</p>
      {failed && (
        <div role="alert" className="mt-3 rounded-2xl border border-bad p-3 text-sm text-bad">
          Rangliste konnte nicht geladen werden.{' '}
          <button onClick={() => setAttempt((a) => a + 1)} className="font-bold underline">
            Nochmal versuchen
          </button>
        </div>
      )}
      {!entries && !failed && <p className="mt-3 text-sm text-mute">Rangliste wird geladen …</p>}
      {entries && (
        <ol aria-label="Wochen-Rangliste" className="mt-4 space-y-2">
          {rows.map((row, i) => {
            const me = row.id === learner?.id
            return (
              <li
                key={row.id}
                className={`flex items-center gap-3 rounded-2xl border p-4 ${me ? 'border-accent bg-card' : 'border-line bg-card'}`}
              >
                <span className="w-6 text-lg font-bold text-mute">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {row.name}
                    {me && ' (du)'}
                    {row.lastWeekWinner && (
                      <span role="img" aria-label={CROWN_LABEL} title={CROWN_LABEL} className="ml-1">
                        👑
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-mute">
                    <span aria-hidden>🔥 </span>
                    {streakLabel(row.streak)} · Gesamt {row.totalXp} XP
                  </p>
                </div>
                <span className="text-lg font-bold">{row.weekXp} XP</span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
