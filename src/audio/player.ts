// Plays the pre-generated clips under audio/. iOS Safari only plays audio started inside a tap,
// so play() starts the clip synchronously, on one reused <audio> element.
import manifest from '../../audio/manifest.json'

export interface AudioPlayer {
  /** Plays a clip by its file name under audio/ (as the manifest names it). */
  play(file: string): void
}

const urls: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../audio/*.mp3', { query: '?url', import: 'default', eager: true })).map(
    ([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url],
  ),
)

export function createBrowserPlayer(): AudioPlayer {
  let element: HTMLAudioElement | undefined
  return {
    play(file) {
      const url = urls[file]
      if (!url) return
      element ??= new Audio()
      element.pause()
      element.src = url
      element.play().catch(() => {
        // Interrupted by the next tap, or blocked outside a tap: nothing to do.
      })
    },
  }
}

/** The clip files for each kind of id, as audio/manifest.json lists them. */
export const clips = {
  item: (id: string): string | undefined => manifest.items[id as keyof typeof manifest.items],
  line: (lessonId: string, index: number): string | undefined =>
    (manifest.lines as Record<string, string[]>)[lessonId]?.[index],
  sentence: (lessonId: string, id: string): string | undefined =>
    (manifest.sentences as Record<string, Record<string, string>>)[lessonId]?.[id],
  syllable: (key: string): string | undefined => (manifest.syllables as Record<string, string>)[key],
}
