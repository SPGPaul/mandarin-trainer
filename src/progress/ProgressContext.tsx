import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { DEFAULT_SETTINGS, type Backend, type Progress, type SessionBatch, type Settings } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { retrying, sessionBatch, syncSession, type SessionInput, type SyncOptions } from './sync.ts'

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
  /** The Learner's settings: the defaults until they have loaded. */
  settings: Settings
  settingsLoaded: boolean
  /** Changes the settings at once and saves them in the background, retrying until it succeeds. */
  changeSettings(change: Partial<Settings>): Promise<void>
}

export interface Finished {
  saved: Promise<void>
  xp: number
}

const EMPTY: Progress = { cards: {}, completedLessons: [], xp: [] }
const ProgressContext = createContext<ProgressState | null>(null)

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

/** Loads with backoff until it succeeds, or gives up once `active()` turns false. */
async function loadRetrying<T>(load: () => Promise<T>, active: () => boolean, onError: () => void): Promise<T | undefined> {
  for (let delay = 1000; active(); delay = Math.min(delay * 2, 30_000)) {
    try {
      return await load()
    } catch (error) {
      console.error('Loading failed; retrying', error)
      if (active()) onError()
      await new Promise((r) => setTimeout(r, delay))
    }
  }
  return undefined
}

/** Holds the logged-in Learner's progress and settings. Mount it only for a logged-in Learner. */
export function ProgressProvider({ backend, sync, children }: { backend: Backend; sync?: SyncOptions; children: ReactNode }) {
  const [status, setStatus] = useState<ProgressState['status']>('loading')
  const [progress, setProgress] = useState<Progress>(EMPTY)

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const settingsVersion = useRef(0)

  useEffect(() => {
    let active = true
    const isActive = () => active
    void loadRetrying(() => backend.loadProgress(), isActive, () => setStatus('error')).then((loaded) => {
      if (!loaded || !active) return
      setProgress(loaded)
      setStatus('ready')
    })
    // Settings load on their own: until they do, fading stays on and nothing else waits for them.
    void loadRetrying(() => backend.loadSettings(), isActive, () => {}).then((loaded) => {
      if (!loaded || !active) return
      setSettings(loaded)
      setSettingsLoaded(true)
    })
    return () => {
      active = false
    }
  }, [backend])

  const changeSettings = useCallback(
    (change: Partial<Settings>) => {
      const next = { ...settings, ...change }
      setSettings(next)
      const version = ++settingsVersion.current
      // A newer change replaces an older one that is still being retried.
      return retrying(() => backend.saveSettings(next), sync, () => version !== settingsVersion.current)
    },
    [backend, settings, sync],
  )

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

  return <ProgressContext.Provider value={{ status, progress, finishLesson, finishReview, settings, settingsLoaded, changeSettings }}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressState {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
