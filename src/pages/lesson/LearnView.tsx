import { useAudio } from '../../audio/AudioContext.tsx'
import type { Course } from '../../content/types.ts'
import type { LearnCard } from '../../lesson/engine.ts'
import type { DrillSyllable, Tone } from '../../lesson/pinyin.ts'
import { ItemRuby } from './Ruby.tsx'
import { SpeakerButton } from './TeachingCard.tsx'

const TONES: Record<Tone, { name: string; how: string; mark: string }> = {
  1: { name: '1. Ton', how: 'hoch und gleichbleibend, wie ein gesungener Ton', mark: 'ā' },
  2: { name: '2. Ton', how: 'steigend, wie eine erstaunte Frage: „Hä?“', mark: 'á' },
  3: { name: '3. Ton', how: 'tief, sinkt ab und steigt am Ende leicht wieder', mark: 'ǎ' },
  4: { name: '4. Ton', how: 'kurz und scharf fallend, wie ein Befehl: „Halt!“', mark: 'à' },
}

/** A card to learn from before the Exercises: a new Item, the four tones, or similar sounds. */
export function LearnView({ card, course }: { card: LearnCard; course: Course }) {
  const audio = useAudio()
  if (card.kind === 'item') {
    const item = course.items[card.item]
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold">{item.kind === 'phrase' ? 'Neue Phrase' : 'Neues Wort'}</h2>
        <div className="my-6 text-6xl">
          <ItemRuby item={item} />
        </div>
        <p className="text-xl">{item.german}</p>
        <div className="mt-6">
          <SpeakerButton big onClick={() => audio.item(item.id)} />
        </div>
      </div>
    )
  }
  if (card.kind === 'tones') {
    return (
      <div>
        <h2 className="text-xl font-bold">Die vier Töne</h2>
        <p className="mt-1 text-sm text-mute">Jede Silbe hat einen Ton, und er ändert die Bedeutung. Tippe auf eine Silbe zum Anhören.</p>
        <ul className="mt-4 space-y-3">
          {([1, 2, 3, 4] as Tone[]).map((tone) => (
            <li key={tone} className="rounded-2xl border border-line bg-card p-3">
              <h3 className="font-bold">
                {TONES[tone].name} <span className="ml-1 text-mute">{TONES[tone].mark}</span>
              </h3>
              <p className="text-sm text-mute">{TONES[tone].how}</p>
              <Syllables syllables={card.syllables.filter((s) => s.tone === tone)} play={audio.syllable} />
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <div>
      <h2 className="text-xl font-bold">Ähnliche Laute</h2>
      <p className="mt-1 text-sm text-mute">Diese Silben klingen fast gleich. Tippe sie nacheinander an und achte auf den Unterschied.</p>
      <ul className="mt-4 space-y-3">
        {card.sets.map((set) => (
          <li key={set.map((s) => s.key).join()} role="group" aria-label={set.map((s) => s.pinyin).join(' – ')} className="rounded-2xl border border-line bg-card p-3">
            <Syllables syllables={set} play={audio.syllable} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Syllables({ syllables, play }: { syllables: DrillSyllable[]; play: (key: string) => void }) {
  if (syllables.length === 0) return null
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {syllables.map((s) => (
        <button key={s.key} type="button" onClick={() => play(s.key)} className="rounded-xl border-2 border-line px-4 py-2 text-2xl">
          {s.pinyin}
        </button>
      ))}
    </div>
  )
}
