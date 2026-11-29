import { Link } from 'react-router'
import type { Course } from '../../content/types.ts'
import type { Grade, LessonResult } from '../../lesson/engine.ts'
import type { SaveStatus } from '../../progress/ProgressContext.tsx'
import { ItemRuby } from './Ruby.tsx'

const GRADE: Record<Grade, { label: string; className: string; note: string }> = {
  again: { label: 'Nochmal', className: 'text-bad', note: 'mit Fehler' },
  hard: { label: 'Schwer', className: 'text-hard', note: 'mit Hilfe oder langsam' },
  good: { label: 'Gut', className: 'text-ok', note: 'sauber' },
}

interface EndScreenProps {
  course: Course
  title: string
  result: LessonResult
  /** All XP the session earned, review XP included. */
  xp: number
  save: SaveStatus
}

/** The end of a Lesson or review session: XP, how each Item went, and whether it is saved yet. */
export function EndScreen({ course, title, result, xp, save }: EndScreenProps) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-3 rounded-2xl border border-line bg-card p-4 text-xl font-bold">
        <span>+{xp} XP</span>
        <span className="ml-2 text-sm font-normal text-mute">
          {result.mistakes === 0 ? 'ohne Fehler' : `${result.mistakes} Fehler`}
        </span>
      </p>
      <p role="status" aria-live="polite" className="mt-2 text-sm text-mute">
        {save === 'saved' ? 'Gespeichert ✓' : 'Wird gespeichert …'}
      </p>
      {/* A Unit 0 tone Lesson drills syllables only: no Item to grade. */}
      {Object.keys(result.grades).length > 0 && (
        <section className="mt-3 rounded-2xl border border-line bg-card p-4">
          <h2 className="font-bold">So lief es</h2>
          <ul aria-label="Bewertung pro Wort" className="mt-2 divide-y divide-line">
            {Object.entries(result.grades).map(([id, grade]) => (
              <li key={id} className="flex items-center justify-between gap-3 py-2">
                <span className="text-2xl">
                  <ItemRuby item={course.items[id]} />
                </span>
                <span className="flex-1 text-sm text-mute">{course.items[id].german}</span>
                <span className={`font-bold ${GRADE[grade].className}`} title={GRADE[grade].note}>
                  {GRADE[grade].label}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mute">Nochmal = Fehler · Schwer = Hilfe genutzt oder langsam · Gut = sauber</p>
        </section>
      )}
      <Link to="/" className="mt-4 block rounded-2xl bg-accent p-3.5 text-center font-bold text-on-accent">
        Fertig
      </Link>
    </div>
  )
}
