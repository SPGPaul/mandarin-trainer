import { describe, expect, it } from 'vitest'
import { createFakeBackend } from '../backend/fake.ts'
import type { SessionBatch, XpEvent } from '../backend/types.ts'
import type { LessonResult } from '../lesson/engine.ts'
import { dueItems, scheduleSession, type CardState } from './scheduler.ts'
import { sessionBatch, syncSession } from './sync.ts'

const NOW = new Date('2026-12-01T10:00:00.000Z')

function batch(id = 'session-1'): SessionBatch {
  const { cards, reviews } = scheduleSession({}, { bula: 'good', la: 'again' }, NOW)
  return {
    id,
    kind: 'lesson',
    lessonId: 'food-drink-1',
    completedAt: NOW.toISOString(),
    cards,
    reviews,
    xp: [{ amount: 10, reason: 'lesson', lessonId: 'food-drink-1', at: NOW.toISOString() }],
  }
}

async function loggedIn(options: Parameters<typeof createFakeBackend>[1] = {}) {
  const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }], options)
  await backend.signIn('paul', 'pw')
  return backend
}

/** Stands in for the timer: records each backoff delay and resolves at once. */
function instantWait() {
  const delays: number[] = []
  return { delays, wait: async (ms: number) => void delays.push(ms) }
}

describe('building the batch for a finished Lesson', () => {
  const result = { grades: { bula: 'good' as const, la: 'hard' as const }, mistakes: 0, xp: 15 }

  it('holds the new cards, their reviews, the Lesson XP and the completion', () => {
    const b = sessionBatch({ id: 's1', lessonId: 'food-drink-1', result, cards: {}, xp: [], redo: false, now: NOW })

    expect(b).toMatchObject({ id: 's1', lessonId: 'food-drink-1', completedAt: NOW.toISOString() })
    expect(b.cards.map((c) => c.item)).toEqual(['bula', 'la'])
    expect(b.reviews.map((r) => [r.item, r.grade])).toEqual([
      ['bula', 'good'],
      ['la', 'hard'],
    ])
    expect(b.xp).toEqual([{ amount: 15, reason: 'lesson', lessonId: 'food-drink-1', at: NOW.toISOString() }])
  })

  it('books a redo as redo XP and leaves cards that are not due alone', () => {
    const first = sessionBatch({ id: 's1', lessonId: 'food-drink-1', result, cards: {}, xp: [], redo: false, now: NOW })
    const cards = Object.fromEntries(first.cards.map((c) => [c.item, c]))

    const redo = sessionBatch({ id: 's2', lessonId: 'food-drink-1', result: { ...result, xp: 5 }, cards, xp: first.xp, redo: true, now: NOW })

    expect(redo.xp).toEqual([{ amount: 5, reason: 'lesson-redo', lessonId: 'food-drink-1', at: NOW.toISOString() }])
    expect(redo.cards).toEqual([])
  })
})

describe('saving a finished Lesson', () => {
  it('retries a failed save with growing backoff until it succeeds', async () => {
    const backend = await loggedIn({ failingSaves: 3 })
    const { delays, wait } = instantWait()

    await syncSession(backend, batch(), { wait })

    expect(delays).toEqual([1000, 2000, 4000])
    const progress = await backend.loadProgress()
    expect(progress.completedLessons).toEqual(['food-drink-1'])
    expect(Object.keys(progress.cards).sort()).toEqual(['bula', 'la'])
    expect(progress.xp).toEqual([expect.objectContaining({ amount: 10, reason: 'lesson' })])
  })

  it('shows the Learner none of the batch while saving fails, and all of it once it succeeds', async () => {
    const backend = await loggedIn({ failingSaves: 2 })
    const seen: Awaited<ReturnType<typeof backend.loadProgress>>[] = []

    await syncSession(backend, batch(), { wait: async () => void seen.push(await backend.loadProgress()) })

    expect(seen).toEqual([
      { cards: {}, completedLessons: [], xp: [] },
      { cards: {}, completedLessons: [], xp: [] },
    ])
    const after = await backend.loadProgress()
    expect([Object.keys(after.cards).length, after.completedLessons.length, after.xp.length]).toEqual([2, 1, 1])
  })

  it('caps the backoff at 30 seconds and keeps trying', async () => {
    const backend = await loggedIn({ failingSaves: 8 })
    const { delays, wait } = instantWait()

    await syncSession(backend, batch(), { wait })

    expect(delays).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000])
    expect((await backend.loadProgress()).completedLessons).toEqual(['food-drink-1'])
  })

  it('applies a batch sent twice only once, so a retry after a lost reply earns no extra XP', async () => {
    const backend = await loggedIn()

    await syncSession(backend, batch('session-1'))
    await syncSession(backend, batch('session-1'))

    expect((await backend.loadProgress()).xp).toHaveLength(1)
  })

  it('keeps a redo as its own session: the Lesson stays done once and the redo XP adds up', async () => {
    const backend = await loggedIn()
    const redo: SessionBatch = { ...batch('session-2'), cards: [], reviews: [], xp: [{ amount: 5, reason: 'lesson-redo', lessonId: 'food-drink-1', at: NOW.toISOString() }] }

    await syncSession(backend, batch('session-1'))
    await syncSession(backend, redo)

    const progress = await backend.loadProgress()
    expect(progress.completedLessons).toEqual(['food-drink-1'])
    expect(progress.xp.map((e) => [e.reason, e.amount])).toEqual([
      ['lesson', 10],
      ['lesson-redo', 5],
    ])
  })
})

describe('a review session', () => {
  // Cards learnt on 1 December at 10:00 UTC: an Again comes back 1 minute later.
  const learnt = Object.fromEntries(scheduleSession({}, { bula: 'again', cha: 'again' }, NOW).cards.map((c) => [c.item, c]))
  const result = (grades: LessonResult['grades']): LessonResult => ({ grades, mistakes: 0, xp: 0 })
  const at = (iso: string) => new Date(iso)
  const reviewBatch = (cards: Record<string, CardState>, xp: XpEvent[], now: Date, grades: LessonResult['grades'] = { bula: 'good', cha: 'hard' }) =>
    sessionBatch({ id: `r-${now.toISOString()}`, kind: 'review', result: result(grades), cards, xp, redo: false, now })

  it('reschedules every due Item, logs each review and earns 1 XP per Item, with no Lesson completed', async () => {
    const backend = await loggedIn()
    const now = at('2026-12-01T10:05:00Z')
    expect(dueItems(learnt, now)).toEqual(['bula', 'cha'])

    const b = reviewBatch(learnt, [], now)
    await syncSession(backend, b)

    expect(b.reviews.map((r) => [r.item, r.grade, r.state])).toEqual([
      ['bula', 'good', 'learning'],
      ['cha', 'hard', 'learning'],
    ])
    const progress = await backend.loadProgress()
    expect(dueItems(progress.cards, now)).toEqual([])
    expect(progress.cards.bula.reps).toBe(2)
    expect(progress.completedLessons).toEqual([])
    expect(progress.xp).toEqual([
      { amount: 1, reason: 'review', itemId: 'bula', at: now.toISOString() },
      { amount: 1, reason: 'review', itemId: 'cha', at: now.toISOString() },
    ])
  })

  it('earns an Item its XP only once per study day; the day ends at 04:00 Berlin time', () => {
    const first = reviewBatch(learnt, [], at('2026-12-01T10:05:00Z'))
    const cards = { ...learnt, ...Object.fromEntries(first.cards.map((c) => [c.item, c])) }

    // Later that evening, and at 03:30 the next night (02:30 UTC): still the same study day.
    const evening = reviewBatch(cards, first.xp, at('2026-12-01T20:00:00Z'))
    const night = reviewBatch(cards, first.xp, at('2026-12-02T02:30:00Z'))
    // At 04:00 Berlin time a new study day begins.
    const nextDay = reviewBatch(cards, first.xp, at('2026-12-02T03:00:00Z'))

    expect(evening.reviews).toHaveLength(2)
    expect(evening.xp).toEqual([])
    expect(night.xp).toEqual([])
    expect(nextDay.xp.map((e) => e.itemId)).toEqual(['bula', 'cha'])
  })

  it('earns no XP for an Item that was not due, and saves nothing for it', () => {
    const b = reviewBatch(learnt, [], at('2026-12-01T10:00:30Z'))

    expect(b.cards).toEqual([])
    expect(b.reviews).toEqual([])
    expect(b.xp).toEqual([])
  })

  it('also earns the review XP for due Items mixed into a Lesson, next to the Lesson XP, but not for new Items', () => {
    const now = at('2026-12-01T10:05:00Z')
    const lesson = sessionBatch({
      id: 'l1',
      lessonId: 'food-drink-1',
      result: { grades: { bula: 'good', shui: 'good' }, mistakes: 0, xp: 15 },
      cards: learnt,
      xp: [],
      redo: false,
      now,
    })

    expect(lesson.xp).toEqual([
      { amount: 15, reason: 'lesson', lessonId: 'food-drink-1', at: now.toISOString() },
      { amount: 1, reason: 'review', itemId: 'bula', at: now.toISOString() },
    ])
  })
})
