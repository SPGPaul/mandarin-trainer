// Sync: writes one finished session's results (a Lesson or a review session) to the backend as a single batch,
// retrying with exponential backoff until it succeeds.
import type { Backend, SessionBatch, XpEvent } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { studyDay } from './rules.ts'
import { scheduleSession, type CardState } from './scheduler.ts'

export const FIRST_DELAY_MS = 1000
export const MAX_DELAY_MS = 30_000

export interface SyncOptions {
  /** Waits between attempts; tests pass one that resolves at once. */
  wait?: (ms: number) => Promise<void>
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Runs `attempt` until it succeeds, with backoff of 1 s, doubling, capped at 30 s. It gives up
 * quietly once `stale()` says a newer write has taken its place.
 */
export async function retrying(attempt: () => Promise<void>, options: SyncOptions = {}, stale: () => boolean = () => false): Promise<void> {
  const wait = options.wait ?? sleep
  for (let delay = FIRST_DELAY_MS; !stale(); delay = Math.min(delay * 2, MAX_DELAY_MS)) {
    try {
      await attempt()
      return
    } catch {
      await wait(delay)
    }
  }
}

export function syncSession(backend: Backend, batch: SessionBatch, options: SyncOptions = {}): Promise<void> {
  return retrying(() => backend.saveSession(batch), options)
}

/** XP for reviewing one due Item: once per Item and study day. */
export const REVIEW_XP = 1

export type SessionInput = {
  /** A fresh id per played session; it makes a resent batch harmless. */
  id: string
  result: LessonResult
  /** The Learner's cards before this session. */
  cards: Record<string, CardState>
  /** The Learner's XP events so far, for the once-per-day review XP. */
  xp: XpEvent[]
  /** The Lesson was finished before. */
  redo: boolean
  now: Date
} & ({ kind?: 'lesson'; lessonId: string } | { kind: 'review'; lessonId?: undefined })

/**
 * Everything one finished session writes: changed cards, review log, XP events and, for a Lesson,
 * the completion. Every due Item reviewed earns REVIEW_XP, unless it earned it earlier that study day.
 */
export function sessionBatch(input: SessionInput): SessionBatch {
  const { id, result, cards, redo, now } = input
  const scheduled = scheduleSession(cards, result.grades, now)
  const at = now.toISOString()
  const today = studyDay(now)
  const rewarded = new Set(input.xp.filter((e) => e.reason === 'review' && e.itemId && studyDay(new Date(e.at)) === today).map((e) => e.itemId))
  const reviewXp: XpEvent[] = scheduled.reviews
    // A first learning creates the card; only an existing card that was due counts as reviewed.
    .filter((r) => cards[r.item] !== undefined && !rewarded.has(r.item))
    .map((r) => ({ amount: REVIEW_XP, reason: 'review', itemId: r.item, at }))
  const common = { id, completedAt: at, cards: scheduled.cards, reviews: scheduled.reviews }
  if (input.kind === 'review') return { ...common, kind: 'review', xp: reviewXp }
  const lessonId = input.lessonId
  return {
    ...common,
    kind: 'lesson',
    lessonId,
    xp: [{ amount: result.xp, reason: redo ? 'lesson-redo' : 'lesson', lessonId, at }, ...reviewXp],
  }
}
