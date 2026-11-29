import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Backend, Progress } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { sessionBatch, syncSession, type SyncOptions } from './sync.ts'

export type SaveStatus = 'saving' | 'saved'

interface ProgressState {
  /** 'error' while loading keeps failing; it is retried in the background. */
  status: 'loading' | 'ready' | 'error'
  progress: Progress
  /** Books a finished Lesson at once and saves it in the background, retrying until it succeeds. */
  finishLesson(lessonId: string, result: LessonResult, redo: boolean): { saved: Promise<void> }
}

const EMPTY: Progress = { cards: {}, completedLessons: [], xp: [] }
const ProgressContext = createContext<ProgressState | null>(null)

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

/** Holds the logged-in Learner's progress. Mount it only for a logged-in Learner. */
export function ProgressProvider({ backend, sync, children }: { backend: Backend; sync?: SyncOptions; children: ReactNode }) {
  const [status, setStatus] = useState<ProgressState['status']>('loading')
  const [progress, setProgress] = useState<Progress>(EMPTY)

  useEffect(() => {
    let active = true
    const load = async (delay: number): Promise<void> => {
      try {
        const loaded = await backend.loadProgress()
        if (!active) return
        setProgress(loaded)
        setStatus('ready')
      } catch (error) {
        console.error('Loading progress failed; retrying', error)
        if (active) setStatus('error')
        await new Promise((r) => setTimeout(r, delay))
        if (active) return load(Math.min(delay * 2, 30_000))
      }
    }
    load(1000)
    return () => {
      active = false
    }
  }, [backend])

  const finishLesson = useCallback(
    (lessonId: string, result: LessonResult, redo: boolean) => {
      const batch = sessionBatch({ id: newId(), lessonId, result, cards: progress.cards, redo, now: new Date() })
      setProgress((p) => ({
        cards: { ...p.cards, ...Object.fromEntries(batch.cards.map((c) => [c.item, c])) },
        completedLessons: p.completedLessons.includes(lessonId) ? p.completedLessons : [...p.completedLessons, lessonId],
        xp: [...p.xp, ...batch.xp],
      }))
      return { saved: syncSession(backend, batch, sync) }
    },
    [backend, progress.cards, sync],
  )

  return <ProgressContext.Provider value={{ status, progress, finishLesson }}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressState {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
