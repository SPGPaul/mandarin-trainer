import { Link } from 'react-router'
import { course } from '../content/index.ts'
import { lessonStatus } from '../progress/path.ts'
import { useProgress } from '../progress/ProgressContext.tsx'

/** The lesson path by Stage and Unit: finished Lessons marked, the next one highlighted, later ones locked. */
export function HomePage() {
  const { status: loading, progress } = useProgress()
  const status = lessonStatus(course, progress.completedLessons)
  return (
    <section aria-busy={loading === 'loading'}>
      <h1 className="text-2xl font-bold">Lernen</h1>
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
                    const s = loading === 'ready' ? status[lesson.id] : 'locked'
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
