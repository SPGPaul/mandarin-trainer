import { createContext, useContext, type KeyboardEvent, type MouseEvent } from 'react'

interface Fading {
  /** True while the Item's Pinyin is hidden: the Learner knows it well and hasn't revealed it. */
  faded(item: string): boolean
  /** Shows the Item's Pinyin for the rest of the session; a hint for that Item. */
  reveal(item: string): void
}

// Outside a session (e.g. the end screen) every Pinyin shows.
const FadingContext = createContext<Fading>({ faded: () => false, reveal: () => {} })

export const FadingProvider = FadingContext.Provider
export const useFading = () => useContext(FadingContext)

/**
 * Stands in for faded Pinyin. It often sits inside a button (a tile, a match card, a Scene line),
 * so it is a span with the button role, and a tap on it does not reach that button.
 */
export function RevealPinyin({ item, hanzi }: { item: string; hanzi: string }) {
  const { reveal } = useFading()
  const onReveal = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault()
    event.stopPropagation()
    reveal(item)
  }
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Pinyin zu ${hanzi} zeigen`}
      onClick={onReveal}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onReveal(event)
      }}
      className="inline-block min-w-6 cursor-pointer rounded-full border border-dashed border-line px-1 leading-tight tracking-widest"
    >
      ···
    </span>
  )
}
