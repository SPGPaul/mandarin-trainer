// Sync: writes one finished Lesson's results to the backend as a single batch,
// retrying with exponential backoff until it succeeds.
import type { Backend, SessionBatch } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { scheduleSession, type CardState } from './scheduler.ts'

export const FIRST_DELAY_MS = 1000
export const MAX_DELAY_MS = 30_000

export interface SyncOptions {
  /** Waits between attempts; tests pass one that resolves at once. */
  wait?: (ms: number) => Promise<void>
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function syncSession(backend: Backend, batch: SessionBatch, options: SyncOptions = {}): Promise<void> {
  const wait = options.wait ?? sleep
  for (let delay = FIRST_DELAY_MS; ; delay = Math.min(delay * 2, MAX_DELAY_MS)) {
    try {
      await backend.saveSession(batch)
      return
    } catch {
      await wait(delay)
    }
  }
}

export interface SessionInput {
  /** A fresh id per played Lesson; it makes a resent batch harmless. */
  id: string
  lessonId: string
  result: LessonResult
  /** The Learner's cards before this session. */
  cards: Record<string, CardState>
  /** The Lesson was finished before. */
  redo: boolean
  now: Date
}

/** Everything one finished Lesson writes: changed cards, review log, XP event and the completion. */
export function sessionBatch({ id, lessonId, result, cards, redo, now }: SessionInput): SessionBatch {
  const scheduled = scheduleSession(cards, result.grades, now)
  const at = now.toISOString()
  return {
    id,
    lessonId,
    completedAt: at,
    cards: scheduled.cards,
    reviews: scheduled.reviews,
    xp: [{ amount: result.xp, reason: redo ? 'lesson-redo' : 'lesson', lessonId, at }],
  }
}
