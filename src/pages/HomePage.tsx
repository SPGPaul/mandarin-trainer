import { Link } from 'react-router'
import { course } from '../content/index.ts'

/** The Lessons by Stage and Unit. Progress marks and unlocking come with saved progress (ticket 06). */
export function HomePage() {
  return (
    <section>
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
                  {unit.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <Link to={`/lesson/${lesson.id}`} className="block rounded-2xl border border-line bg-card p-4 font-bold">
                        {lesson.title ?? `Lektion ${lesson.order}`}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
    </section>
  )
}
