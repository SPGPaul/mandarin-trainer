import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { course } from '../content/index.ts'
import type { Course, Lesson } from '../content/types.ts'
import { answer, current, fadedItems, next, progress, result, reveal, sandhiItem, startLesson, type Answer, type LessonResult, type LessonRun, type Step } from '../lesson/engine.ts'
import { dueInCourse } from '../progress/due.ts'
import { useProgress, type Finished, type SaveStatus } from '../progress/ProgressContext.tsx'
import { useAudio } from '../audio/AudioContext.tsx'
import { EndScreen } from './lesson/EndScreen.tsx'
import { FadingProvider } from './lesson/Fading.tsx'
import { ExerciseView, RolePlayView } from './lesson/ExerciseView.tsx'
import { LearnView } from './lesson/LearnView.tsx'
import { SandhiHint } from './lesson/SandhiHint.tsx'
import { markSandhiHintSeen, sandhiHintSeen } from './lesson/sandhiHintSeen.ts'
import { Scene } from './lesson/Scene.tsx'

const allLessons = (c: Course) => c.stages.flatMap((s) => s.units.flatMap((u) => u.lessons))

export function LessonPage() {
  const { lessonId } = useParams()
  const lesson = allLessons(course).find((l) => l.id === lessonId)
  if (!lesson) {
    return (
      <section>
        <h1 className="text-2xl font-bold">Lektion</h1>
        <p className="mt-2 text-mute">Diese Lektion gibt es nicht.</p>
        <Link to="/" className="mt-4 inline-block font-bold text-accent">
          Zur Übersicht
        </Link>
      </section>
    )
  }
  return <PlayLesson key={lesson.id} lesson={lesson} />
}

function PlayLesson({ lesson }: { lesson: Lesson }) {
  const { status, progress: saved, finishLesson } = useProgress()
  // The due Items to mix in are only known once the progress has loaded.
  if (status !== 'ready') {
    return (
      <p role={status === 'error' ? 'alert' : undefined} className="text-mute">
        {status === 'error' ? 'Fortschritt konnte nicht geladen werden. Neuer Versuch läuft …' : 'Fortschritt wird geladen …'}
      </p>
    )
  }
  return (
    <PlaySession
      // Due Items from earlier Lessons are mixed in.
      start={() => startLesson(course, lesson.id, { review: dueInCourse(course, saved) })}
      finish={(run) => {
        const redo = saved.completedLessons.includes(lesson.id)
        const final = result({ ...run, redo })
        return { result: final, ...finishLesson(lesson.id, final, redo) }
      }}
      endTitle="Lektion geschafft!"
      quitLabel="Lektion beenden"
    />
  )
}

function solution(step: Step, lesson: Lesson): string {
  if (step.type === 'role-play') return lesson.scene[step.turn.line].hanzi
  if (step.type !== 'exercise') return ''
  const e = step.exercise
  const item = (id: string) => course.items[id]
  switch (e.kind) {
    case 'listen':
      return `${item(e.item).hanzi} (${item(e.item).pinyin}) = ${item(e.item).german}`
    case 'tone':
      return e.syllable.hanzi ? `${e.syllable.hanzi} = ${e.syllable.pinyin}` : e.syllable.pinyin
    case 'sound':
      return e.syllable.pinyin
    case 'tiles-zh':
      return e.answer.map((id) => item(id).hanzi).join('')
    case 'tiles-de':
      return e.answer.join(' ')
    case 'match':
      return ''
  }
}

interface PlaySessionProps {
  start: () => LessonRun
  /** Books the finished run once and starts saving it. */
  finish: (run: LessonRun) => Finished & { result: LessonResult }
  endTitle: string
  quitLabel: string
}

/** Plays a Lesson or a review session: step by step with Check and feedback, then the end screen. */
export function PlaySession({ start, finish, endTitle, quitLabel }: PlaySessionProps) {
  const [run, setRun] = useState<LessonRun>(start)
  const lesson = run.lesson
  const [given, setGiven] = useState<Answer>()
  const [feedback, setFeedback] = useState<{ correct: boolean; solution: string }>()
  // When the current step appeared, to tell slow answers (Hard) from quick ones.
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = Date.now()
  }, [run.index])
  const step = current(run)
  // The finished session is booked once, when the end screen first shows.
  const [finished, setFinished] = useState<{ result: LessonResult; xp: number; save: SaveStatus }>()
  const booked = useRef(false)
  const finishRef = useRef(finish)
  useEffect(() => {
    finishRef.current = finish
  })
  useEffect(() => {
    if (step.type !== 'done' || booked.current) return
    booked.current = true
    const done = finishRef.current(run)
    setFinished({ result: done.result, xp: done.xp, save: 'saving' })
    done.saved.then(() => setFinished((f) => f && { ...f, save: 'saved' }))
  }, [step.type, run])
  // The one-time third-tone sandhi hint, on the first step where two third tones meet.
  const sandhi = sandhiItem(course, lesson, step)
  const hint = sandhi !== undefined && !sandhiHintSeen() ? course.items[sandhi] : undefined

  // Pinyin fades on Items the Learner knows well (unless turned off in Settings), until revealed.
  const { progress: saved, settings } = useProgress()
  const known = useMemo(() => (settings.pinyinFading ? fadedItems(saved.cards) : new Set<string>()), [settings.pinyinFading, saved.cards])
  const fading = {
    faded: (item: string) => known.has(item) && !run.revealed.includes(item),
    reveal: (item: string) => setRun((r) => reveal(r, item)),
  }

  const audio = useAudio()
  const advance = () => {
    if (hint) markSandhiHintSeen()
    const moved = next(run)
    // A new Item's card plays it on the way in (from this tap, so iOS allows it).
    const coming = current(moved)
    if (coming.type === 'learn' && coming.card.kind === 'item') audio.item(coming.card.item)
    setRun(moved)
    setGiven(undefined)
    setFeedback(undefined)
    window.scrollTo?.(0, 0)
  }
  const check = () => {
    if (!given) return
    const checked = answer(run, given, { ms: Date.now() - shownAt.current })
    setRun(checked.run)
    setFeedback({ correct: checked.correct, solution: checked.correct ? '' : solution(step, lesson) })
  }

  if (step.type === 'done')
    return finished ? <EndScreen course={course} title={endTitle} result={finished.result} xp={finished.xp} save={finished.save} /> : null

  const view = { course, lesson, onChange: setGiven, locked: feedback !== undefined }
  return (
    <FadingProvider value={fading}>
      <div className="pb-40">
        <div className="mb-4 flex items-center gap-3">
          <Link to="/" aria-label={quitLabel} className="text-xl text-mute">
            ✕
          </Link>
          <div
            role="progressbar"
            aria-label="Fortschritt"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress(run) * 100)}
            className="h-3 flex-1 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full bg-accent transition-[width]" style={{ width: `${progress(run) * 100}%` }} />
          </div>
        </div>

        {/* A new key per step resets the views' own selection state. */}
        <div key={`${run.index}/${run.steps.length}`}>
          {hint && <SandhiHint item={hint} />}
          {step.type === 'scene' && <Scene course={course} lesson={lesson} />}
          {step.type === 'learn' && <LearnView card={step.card} course={course} />}
          {step.type === 'exercise' && (
            <>
              {step.retry && <p className="mb-1 text-xs font-bold text-mute">Noch einmal</p>}
              <ExerciseView {...view} exercise={step.exercise} />
            </>
          )}
          {step.type === 'role-play' && <RolePlayView {...view} turn={step.turn} />}
        </div>

        <footer
          className={`fixed inset-x-0 bottom-0 z-10 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${
            feedback === undefined ? 'bg-bg' : feedback.correct ? 'bg-[color-mix(in_srgb,var(--color-ok)_15%,var(--color-bg))]' : 'bg-[color-mix(in_srgb,var(--color-bad)_15%,var(--color-bg))]'
          }`}
        >
          <div className="mx-auto max-w-md">
            {feedback && (
              <div role="status" className="mb-2">
                <p className={`font-bold ${feedback.correct ? 'text-ok' : 'text-bad'}`}>{feedback.correct ? 'Richtig!' : 'Nicht ganz.'}</p>
                {feedback.solution && <p lang="zh-CN">Lösung: {feedback.solution}</p>}
              </div>
            )}
            {step.type === 'scene' ? (
              <Cta onClick={advance}>Jetzt üben</Cta>
            ) : feedback || step.type === 'learn' ? (
              <Cta onClick={advance}>Weiter</Cta>
            ) : (
              <Cta onClick={check} disabled={!given}>
                Prüfen
              </Cta>
            )}
          </div>
        </footer>
      </div>
    </FadingProvider>
  )
}

function Cta({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-2xl bg-accent p-3.5 text-lg font-bold text-on-accent disabled:opacity-40"
    >
      {children}
    </button>
  )
}
