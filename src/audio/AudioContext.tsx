import { createContext, useContext, type ReactNode } from 'react'
import { clips, type AudioPlayer } from './player.ts'

const Context = createContext<AudioPlayer | undefined>(undefined)

export function AudioProvider({ player, children }: { player: AudioPlayer; children: ReactNode }) {
  return <Context.Provider value={player}>{children}</Context.Provider>
}

/** Plays Course audio by id. Call these from a tap handler, so iOS lets the audio play. */
export function useAudio() {
  const player = useContext(Context)
  if (!player) throw new Error('useAudio needs an <AudioProvider>')
  const play = (file: string | undefined) => {
    if (file) player.play(file)
  }
  return {
    item: (id: string) => play(clips.item(id)),
    line: (lessonId: string, index: number) => play(clips.line(lessonId, index)),
    sentence: (lessonId: string, id: string) => play(clips.sentence(lessonId, id)),
    syllable: (key: string) => play(clips.syllable(key)),
  }
}
