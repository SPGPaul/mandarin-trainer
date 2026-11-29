import { useState } from 'react'
import { useAudio } from '../../audio/AudioContext.tsx'
import type { Course, Lesson } from '../../content/types.ts'
import type { Answer, Exercise, RolePlayTurn } from '../../lesson/engine.ts'
import { ItemRuby, RubyText } from './Ruby.tsx'
import { SpeakerButton } from './TeachingCard.tsx'

interface ViewProps<E> {
  exercise: E
  course: Course
  lesson: Lesson
  /** The Learner's current answer, or undefined while they can't check yet. */
  onChange: (answer: Answer | undefined) => void
  /** True once checked: the view no longer takes input. */
  locked: boolean
}

const option = (selected: boolean) =>
  `block w-full rounded-2xl border-2 bg-card p-3.5 text-left text-lg ${selected ? 'border-accent bg-accent/10' : 'border-line'}`

function Choices({
  options,
  render,
  onPick,
  locked,
  className = 'space-y-2',
}: {
  options: string[]
  render: (o: string) => React.ReactNode
  onPick: (o: string) => void
  locked: boolean
  className?: string
}) {
  const [picked, setPicked] = useState<string>()
  return (
    <div className={className}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={picked === o}
          disabled={locked}
          onClick={() => {
            setPicked(o)
            onPick(o)
          }}
          className={option(picked === o)}
        >
          {render(o)}
        </button>
      ))}
    </div>
  )
}

function Listen({ exercise, course, onChange, locked }: ViewProps<Extract<Exercise, { kind: 'listen' }>>) {
  const audio = useAudio()
  return (
    <>
      <h2 className="text-xl font-bold">Was hörst du?</h2>
      <div className="my-4">
        <SpeakerButton big onClick={() => audio.item(exercise.item)} />
      </div>
      <Choices
        options={exercise.options}
        render={(id) => course.items[id].german}
        onPick={(id) => onChange({ choice: id })}
        locked={locked}
      />
    </>
  )
}

/** Hear one syllable alone and pick its spelling: by tone (Welcher Ton?) or among similar sounds. */
function SyllableDrill({ exercise, onChange, locked }: ViewProps<Extract<Exercise, { kind: 'tone' | 'sound' }>>) {
  const audio = useAudio()
  const tone = exercise.kind === 'tone'
  return (
    <>
      <h2 className="text-xl font-bold">{tone ? 'Welcher Ton?' : 'Welche Silbe hörst du?'}</h2>
      <p className="text-sm text-mute">{tone ? 'Eine Silbe allein, im Grundton.' : 'Achte auf den Anlaut.'}</p>
      <div className="my-4">
        <SpeakerButton big onClick={() => audio.syllable(exercise.syllable.key)} />
      </div>
      <Choices
        className="grid grid-cols-2 gap-2.5"
        options={exercise.options}
        render={(o) => <span className="block text-center text-2xl">{o}</span>}
        onPick={(o) => onChange({ choice: o })}
        locked={locked}
      />
    </>
  )
}

/** Tap tiles from the bank to build the answer; tap an answer tile to put it back. */
function Tiles({
  bank,
  render,
  onTap,
  onChange,
  locked,
  label,
}: {
  bank: string[]
  render: (tile: string) => React.ReactNode
  onTap?: (tile: string) => void
  onChange: (answer: Answer | undefined) => void
  locked: boolean
  label: string
}) {
  const [picked, setPicked] = useState<number[]>([])
  const update = (next: number[]) => {
    setPicked(next)
    onChange(next.length > 0 ? { tiles: next.map((i) => bank[i]) } : undefined)
  }
  const tile = 'rounded-xl border-2 border-b-4 border-line bg-card px-3 py-2 text-xl'
  return (
    <>
      <div role="group" aria-label={label} className="mb-3 flex min-h-16 flex-wrap items-end gap-2 border-b-2 border-line p-2.5">
        {picked.map((i, k) => (
          <button key={i} type="button" disabled={locked} className={tile} onClick={() => update(picked.filter((_, j) => j !== k))}>
            {render(bank[i])}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Bausteine" className="flex flex-wrap justify-center gap-2">
        {bank.map((t, i) => (
          <button
            key={i}
            type="button"
            disabled={locked || picked.includes(i)}
            className={`${tile} ${picked.includes(i) ? 'invisible' : ''}`}
            onClick={() => {
              onTap?.(t)
              update([...picked, i])
            }}
          >
            {render(t)}
          </button>
        ))}
      </div>
    </>
  )
}

function TilesZh({ exercise, course, onChange, locked }: ViewProps<Extract<Exercise, { kind: 'tiles-zh' }>>) {
  const audio = useAudio()
  return (
    <>
      <h2 className="text-xl font-bold">Übersetze ins Chinesische</h2>
      <p className="my-3 rounded-2xl border border-line bg-card p-4 text-lg">{exercise.german}</p>
      <Tiles
        label="Deine Antwort"
        bank={exercise.bank}
        render={(id) => <ItemRuby item={course.items[id]} />}
        onTap={(id) => audio.item(id)}
        onChange={onChange}
        locked={locked}
      />
    </>
  )
}

function TilesDe({ exercise, course, lesson, onChange, locked }: ViewProps<Extract<Exercise, { kind: 'tiles-de' }>>) {
  const audio = useAudio()
  const sentence = lesson.sentences.find((s) => s.id === exercise.sentence)!
  return (
    <>
      <h2 className="text-xl font-bold">Was bedeutet das?</h2>
      <div className="my-3 flex items-center gap-3 rounded-2xl border border-line bg-card p-4 text-3xl">
        <SpeakerButton onClick={() => audio.sentence(lesson.id, sentence.id)} />
        <span className="flex flex-wrap gap-2">
          {sentence.items.map((id, i) => (
            <ItemRuby key={i} item={course.items[id]} />
          ))}
        </span>
      </div>
      <Tiles label="Deine Antwort" bank={exercise.bank} render={(w) => <span className="text-lg">{w}</span>} onChange={onChange} locked={locked} />
    </>
  )
}

/** Tap characters, then their German. A wrong pair counts as a mistake for those characters. */
function Match({ exercise, course, onChange, locked }: ViewProps<Extract<Exercise, { kind: 'match' }>>) {
  const audio = useAudio()
  const [selected, setSelected] = useState<string>()
  const [done, setDone] = useState<string[]>([])
  const [mismatched, setMismatched] = useState<string[]>([])
  const [wrong, setWrong] = useState<string>()
  const right = [...exercise.items].sort((a, b) => course.items[a].german.localeCompare(course.items[b].german, 'de'))

  const pickRight = (id: string) => {
    if (!selected) return
    if (id === selected) {
      const next = [...done, id]
      setDone(next)
      setSelected(undefined)
      setWrong(undefined)
      if (next.length === exercise.items.length) onChange({ mismatched })
    } else {
      setWrong(id)
      if (!mismatched.includes(selected)) setMismatched([...mismatched, selected])
    }
  }
  const cell = 'min-h-16 rounded-2xl border-2 bg-card p-2 text-center disabled:opacity-25'
  return (
    <>
      <h2 className="text-xl font-bold">Finde die Paare</h2>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div role="group" aria-label="Zeichen" className="space-y-2.5">
          {exercise.items.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={selected === id}
              disabled={locked || done.includes(id)}
              onClick={() => {
                audio.item(id)
                setSelected(id)
                setWrong(undefined)
              }}
              className={`${cell} w-full text-2xl ${selected === id ? 'border-accent bg-accent/10' : 'border-line'}`}
            >
              <ItemRuby item={course.items[id]} />
            </button>
          ))}
        </div>
        <div role="group" aria-label="Deutsch" className="space-y-2.5">
          {right.map((id) => (
            <button
              key={id}
              type="button"
              disabled={locked || done.includes(id)}
              onClick={() => pickRight(id)}
              className={`${cell} w-full ${wrong === id ? 'border-bad bg-bad/10' : 'border-line'}`}
            >
              {course.items[id].german}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

export function ExerciseView(props: ViewProps<Exercise>) {
  const { exercise } = props
  switch (exercise.kind) {
    case 'listen':
      return <Listen {...props} exercise={exercise} />
    case 'tone':
    case 'sound':
      return <SyllableDrill {...props} exercise={exercise} />
    case 'tiles-zh':
      return <TilesZh {...props} exercise={exercise} />
    case 'tiles-de':
      return <TilesDe {...props} exercise={exercise} />
    case 'match':
      return <Match {...props} exercise={exercise} />
  }
}

/** A Role-play turn: the other speaker says their line; the Learner picks what they answer. */
export function RolePlayView({ turn, lesson, onChange, locked }: Omit<ViewProps<RolePlayTurn>, 'exercise' | 'course'> & { turn: RolePlayTurn }) {
  const audio = useAudio()
  const prompt = turn.prompt === undefined ? undefined : lesson.scene[turn.prompt]
  return (
    <>
      <h2 className="text-xl font-bold">Rollenspiel: Was sagst du?</h2>
      {prompt && (
        <div className="mt-3 flex items-start gap-2">
          <span className="mt-3 min-w-14 text-xs text-mute">{prompt.speaker}</span>
          <button
            type="button"
            aria-label={`${prompt.speaker} anhören`}
            onClick={() => audio.line(lesson.id, turn.prompt!)}
            className="rounded-2xl border border-line bg-card px-3 py-2 text-2xl"
          >
            🔊 <span lang="zh-CN">{prompt.hanzi}</span>
          </button>
        </div>
      )}
      <p className="my-3 rounded-2xl border border-line bg-card p-3 text-sm text-mute">Du willst sagen: {lesson.scene[turn.line].german}</p>
      <Choices
        options={turn.options.map(String)}
        render={(o) => {
          const line = lesson.scene[Number(o)]
          return <span className="text-2xl"><RubyText hanzi={line.hanzi} pinyin={line.pinyin} /></span>
        }}
        onPick={(o) => {
          audio.line(lesson.id, Number(o))
          onChange({ line: Number(o) })
        }}
        locked={locked}
      />
    </>
  )
}
