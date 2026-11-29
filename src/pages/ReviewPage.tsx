import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { course } from '../content/index.ts'
import { result, startReview } from '../lesson/engine.ts'
import { dueInCourse } from '../progress/due.ts'
import { useProgress } from '../progress/ProgressContext.tsx'
import { PlaySession } from './LessonPage.tsx'

const items = (n: number) => (n === 1 ? '1 Item' : `${n} Items`)

/** The Review queue: how many Items are due now, and a button to start the session. */
export function ReviewPage() {
  const { status, progress } = useProgress()
  const navigate = useNavigate()
  const due = dueInCourse(course, progress)
  return (
    <section aria-busy={status === 'loading'}>
      <h1 className="text-2xl font-bold">Wiederholen</h1>
      {status !== 'ready' ? (
        <p className="mt-2 text-mute">Fortschritt wird geladen …</p>
      ) : due.length === 0 ? (
        <>
          <p className="mt-2 text-mute">Gerade ist nichts fällig. Neue Wörter aus den Lektionen kommen hier wieder, sobald sie dran sind.</p>
          <Link to="/" className="mt-4 inline-block font-bold text-accent">
            Zu den Lektionen
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2">{items(due.length)} fällig.</p>
          <button
            type="button"
            onClick={() => navigate('/review/session')}
            className="mt-4 w-full rounded-2xl bg-accent p-3.5 text-lg font-bold text-on-accent"
          >
            Los geht’s
          </button>
        </>
      )}
    </section>
  )
}

/** One review session of the Items due when it starts. */
export function ReviewSessionPage() {
  const { status } = useProgress()
  if (status !== 'ready') return <p className="text-mute">Fortschritt wird geladen …</p>
  return <ReviewSession />
}

function ReviewSession() {
  const { progress, finishReview } = useProgress()
  // Fixed when the session starts: finishing it makes them not due any more.
  const [due] = useState(() => dueInCourse(course, progress))
  if (due.length === 0) return <ReviewPage />
  return (
    <PlaySession
      start={() => startReview(course, due)}
      finish={(run) => {
        const final = result(run)
        return { result: final, ...finishReview(final) }
      }}
      endTitle="Wiederholung geschafft!"
      quitLabel="Wiederholung beenden"
    />
  )
}
