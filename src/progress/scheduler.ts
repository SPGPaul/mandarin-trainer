// The scheduler: a thin wrapper over ts-fsrs (FSRS-6 default weights). It turns one session's
// grades into new card states and review-log entries. Cards are plain JSON so they can be stored.
import { createEmptyCard, fsrs, Rating, State, type Card, type Grade as FsrsGrade } from 'ts-fsrs'
import type { Grade } from '../lesson/engine.ts'

export type CardStateName = 'new' | 'learning' | 'review' | 'relearning'

/** A Learner's card for one Item, as stored. Dates are ISO strings. */
export interface CardState {
  item: string
  due: string
  stability: number
  difficulty: number
  scheduledDays: number
  learningSteps: number
  reps: number
  lapses: number
  state: CardStateName
  lastReview?: string
}

/** One graded Item in one session. `rating` is the FSRS rating (1 Again, 2 Hard, 3 Good). */
export interface ReviewEntry {
  item: string
  grade: Grade
  rating: 1 | 2 | 3
  /** The card's state before this review. */
  state: CardStateName
  /** The card's due date after this review. */
  due: string
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  reviewedAt: string
}

const RATING: Record<Grade, FsrsGrade> = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good }
const STATE_NAME: Record<State, CardStateName> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
}

const scheduler = fsrs({ enable_fuzz: false })
const STATE: Record<CardStateName, State> = { new: State.New, learning: State.Learning, review: State.Review, relearning: State.Relearning }

function toFsrs(card: CardState): Card {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: 0,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: STATE[card.state],
    ...(card.lastReview ? { last_review: new Date(card.lastReview) } : {}),
  }
}

function fromFsrs(item: string, card: Card): CardState {
  return {
    item,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: STATE_NAME[card.state],
    ...(card.last_review ? { lastReview: card.last_review.toISOString() } : {}),
  }
}

const isDue = (card: CardState, now: Date) => new Date(card.due).getTime() <= now.getTime()

/** The Items whose cards are due now (the ones a session would reschedule), the most overdue first. */
export function dueItems(cards: Record<string, CardState>, now: Date): string[] {
  return Object.values(cards)
    .filter((card) => isDue(card, now))
    .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
    .map((card) => card.item)
}

/** Applies a session's grades (one per Item) to the Learner's cards. Returns only the cards that changed. */
export function scheduleSession(
  cards: Record<string, CardState>,
  grades: Record<string, Grade>,
  now: Date,
): { cards: CardState[]; reviews: ReviewEntry[] } {
  const changed: CardState[] = []
  const reviews: ReviewEntry[] = []
  for (const [item, grade] of Object.entries(grades)) {
    const stored = cards[item]
    // A card is only updated when due, or on first learning; practising it early changes nothing.
    if (stored && !isDue(stored, now)) continue
    const { card, log } = scheduler.next(stored ? toFsrs(stored) : createEmptyCard(now), now, RATING[grade])
    changed.push(fromFsrs(item, card))
    reviews.push({
      item,
      grade,
      rating: RATING[grade] as 1 | 2 | 3,
      state: STATE_NAME[log.state],
      due: card.due.toISOString(),
      stability: card.stability,
      difficulty: card.difficulty,
      elapsedDays: log.elapsed_days,
      scheduledDays: card.scheduled_days,
      reviewedAt: now.toISOString(),
    })
  }
  return { cards: changed, reviews }
}
