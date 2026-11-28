import { useAudio } from '../../audio/AudioContext.tsx'
import type { Item } from '../../content/types.ts'
import { ItemRuby } from './Ruby.tsx'

/** The mini teaching card for a new Item: characters with Pinyin, German, audio. */
export function TeachingCard({ item, onClose }: { item: Item; onClose: () => void }) {
  const audio = useAudio()
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={item.hanzi}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs text-mute">Neu: {item.kind === 'phrase' ? 'Phrase' : 'Wort'}</p>
        <div className="my-3 text-6xl">
          <ItemRuby item={item} />
        </div>
        <p className="text-lg text-mute">{item.german}</p>
        <div className="mt-4 flex justify-center gap-3">
          <SpeakerButton onClick={() => audio.item(item.id)} />
          <button type="button" onClick={onClose} className="rounded-2xl border-2 border-line px-5 font-bold">
            Schließen
          </button>
        </div>
      </div>
    </div>
  )
}

export function SpeakerButton({ onClick, big = false }: { onClick: () => void; big?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Anhören"
      onClick={onClick}
      className={`rounded-2xl bg-accent text-on-accent ${big ? 'mx-auto block h-20 w-20 text-4xl' : 'h-12 w-14 text-xl'}`}
    >
      🔊
    </button>
  )
}
