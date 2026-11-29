import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Backend, Progress, SessionBatch } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { sessionBatch, syncSession, type SessionInput, type SyncOptions } from './sync.ts'

export type SaveStatus = 'saving' | 'saved'

interface ProgressState {
  /** 'error' while loading keeps failing; it is retried in the background. */
  status: 'loading' | 'ready' | 'error'
  progress: Progress
  /**
   * Books a finished Lesson at once and saves it in the background, retrying until it succeeds.
   * `xp` is all it earned: the Lesson XP plus the review XP of due Items practised in it.
   */
  finishLesson(lessonId: string, result: LessonResult, redo: boolean): Finished
  /** The same for a finished review session. */
  finishReview(result: LessonResult): Finished
}

export interface Finished {
  saved: Promise<void>
  xp: number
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

  const finish = useCallback(
    (input: Omit<SessionInput, 'id' | 'cards' | 'xp' | 'now'>): Finished => {
      const batch: SessionBatch = sessionBatch({ ...input, id: newId(), cards: progress.cards, xp: progress.xp, now: new Date() } as SessionInput)
      setProgress((p) => ({
        cards: { ...p.cards, ...Object.fromEntries(batch.cards.map((c) => [c.item, c])) },
        completedLessons:
          batch.kind === 'review' || p.completedLessons.includes(batch.lessonId) ? p.completedLessons : [...p.completedLessons, batch.lessonId],
        xp: [...p.xp, ...batch.xp],
      }))
      return { saved: syncSession(backend, batch, sync), xp: batch.xp.reduce((sum, e) => sum + e.amount, 0) }
    },
    [backend, progress.cards, progress.xp, sync],
  )
  const finishLesson = useCallback(
    (lessonId: string, result: LessonResult, redo: boolean) => finish({ kind: 'lesson', lessonId, result, redo }),
    [finish],
  )
  const finishReview = useCallback((result: LessonResult) => finish({ kind: 'review', result, redo: false }), [finish])

  return <ProgressContext.Provider value={{ status, progress, finishLesson, finishReview }}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressState {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
