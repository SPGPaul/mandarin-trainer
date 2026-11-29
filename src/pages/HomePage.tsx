import { useState } from 'react'
import { Link } from 'react-router'
import { course } from '../content/index.ts'
import { lessonStatus } from '../progress/path.ts'
import { dailyXp, streak, studyDay } from '../progress/rules.ts'
import { dueInCourse } from '../progress/due.ts'
import { useProgress } from '../progress/ProgressContext.tsx'
import { InstallGuide } from './InstallGuide.tsx'
import { streakLabel } from './streakLabel.ts'

/** The lesson path by Stage and Unit: finished Lessons marked, the next one highlighted, later ones locked. */
export function HomePage() {
  const { status: loading, progress } = useProgress()
  const status = lessonStatus(course, progress.completedLessons)
  const [today] = useState(() => studyDay(new Date()))
  const due = dueInCourse(course, progress).length
  return (
    <section aria-busy={loading === 'loading'}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Lernen</h1>
        {loading === 'ready' && (
          <p className="rounded-full border border-line bg-card px-3 py-1 text-sm font-bold">
            <span aria-hidden>🔥 </span>
            {streakLabel(streak(dailyXp(progress.xp), today))}
          </p>
        )}
      </div>
      {loading === 'loading' && <p className="mt-2 text-sm text-mute">Fortschritt wird geladen …</p>}
      {loading === 'error' && (
        <p role="alert" className="mt-2 rounded-2xl border border-bad p-3 text-sm text-bad">
          Fortschritt konnte nicht geladen werden. Neuer Versuch läuft …
        </p>
      )}
      {loading === 'ready' &&
        (due > 0 ? (
          <Link to="/review" className="mt-3 flex items-center justify-between rounded-2xl border border-accent bg-card p-4 font-bold">
            <span>
              <span aria-hidden>🔁 </span>
              {due === 1 ? '1 Item fällig' : `${due} Items fällig`}
            </span>
            <span className="text-sm text-accent">Wiederholen</span>
          </Link>
        ) : (
          <p className="mt-3 rounded-2xl border border-line p-4 text-sm text-mute">
            <span aria-hidden>🔁 </span>
            <span>Keine Items fällig</span>
          </p>
        ))}
      <InstallGuide dismissible />
      {course.stages
        .filter((stage) => stage.units.some((u) => u.lessons.length > 0))
        .map((stage) => (
          <div key={stage.stage} className="mt-4">
            <h2 className="text-sm font-bold text-mute">
              Stage {stage.stage}: {stage.title}
            </h2>
            {stage.units.map((unit) => (
              <div key={unit.id} className="mt-2">
                <h3 className="font-bold">{unit.title}</h3>
                <ul className="mt-1 space-y-2">
                  {unit.lessons.map((lesson) => {
                    const title = lesson.title ?? `Lektion ${lesson.order}`
                    if (loading !== 'ready') {
                      // Until the progress is known, nothing is shown as locked or done.
                      return (
                        <li key={lesson.id} className="rounded-2xl border border-line p-4 font-bold text-mute">
                          {title}
                        </li>
                      )
                    }
                    const s = status[lesson.id]
                    if (s === 'locked') {
                      return (
                        <li key={lesson.id} aria-disabled="true" className="flex items-center justify-between rounded-2xl border border-line p-4 font-bold text-mute">
                          {title}
                          <span aria-label="gesperrt">🔒</span>
                        </li>
                      )
                    }
                    return (
                      <li key={lesson.id}>
                        <Link
                          to={`/lesson/${lesson.id}`}
                          aria-current={s === 'next' ? 'step' : undefined}
                          className={`flex items-center justify-between rounded-2xl border p-4 font-bold ${
                            s === 'next' ? 'border-accent bg-accent text-on-accent' : 'border-line bg-card'
                          }`}
                        >
                          {title}
                          {s === 'done' ? <span aria-label="erledigt" className="text-ok">✓</span> : <span className="text-sm">Weiter</span>}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        ))}
    </section>
  )
}
