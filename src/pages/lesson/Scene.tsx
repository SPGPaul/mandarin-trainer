import { useState } from 'react'
import { useAudio } from '../../audio/AudioContext.tsx'
import type { Course, Lesson } from '../../content/types.ts'
import { RubyText } from './Ruby.tsx'
import { TeachingCard } from './TeachingCard.tsx'

/** The Scene: tap a line to hear it and see its German; tap a new Item to open its teaching card. */
export function Scene({ course, lesson }: { course: Course; lesson: Lesson }) {
  const audio = useAudio()
  const [revealed, setRevealed] = useState<Set<number>>(new Set())
  const [card, setCard] = useState<string>()
  const isNew = new Set(lesson.newItems)

  return (
    <div>
      <h1 className="text-xl font-bold">{lesson.title ?? 'Szene'}</h1>
      <p className="mt-1 text-sm text-mute">Tippe auf eine Zeile zum Anhören. Neue Wörter sind markiert.</p>
      <ol className="mt-4 space-y-3">
        {lesson.scene.map((line, i) => (
          <li key={i} className={`flex gap-2 ${line.learner ? 'flex-row-reverse' : ''}`}>
            <span className="mt-3 min-w-14 text-xs text-mute">{line.speaker}</span>
            <div className={`flex max-w-[80%] flex-col gap-1 ${line.learner ? 'items-end' : 'items-start'}`}>
              <button
                type="button"
                aria-label={`${line.speaker}: ${line.hanzi}`}
                onClick={() => {
                  audio.line(lesson.id, i)
                  setRevealed((r) => new Set(r).add(i))
                }}
                className={`rounded-2xl border border-line px-3 py-2 text-left text-2xl ${line.learner ? 'bg-accent/10' : 'bg-card'}`}
              >
                <RubyText hanzi={line.hanzi} pinyin={line.pinyin} items={line.items.map((id) => course.items[id])} />
                <small className="mt-1 block text-sm text-mute">{revealed.has(i) ? line.german : '▶ antippen'}</small>
              </button>
              <div className="flex flex-wrap gap-1">
                {line.items
                  .filter((id) => isNew.has(id))
                  .map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={`${course.items[id].hanzi} (neu)`}
                      onClick={() => {
                        audio.item(id)
                        setCard(id)
                      }}
                      className="rounded-full bg-new px-2 py-0.5 text-sm font-bold text-on-accent"
                    >
                      {course.items[id].hanzi}
                    </button>
                  ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {card && <TeachingCard item={course.items[card]} onClose={() => setCard(undefined)} />}
    </div>
  )
}
