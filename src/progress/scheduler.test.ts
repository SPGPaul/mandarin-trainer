import { describe, expect, it } from 'vitest'
import { scheduleSession } from './scheduler.ts'

const NOW = new Date('2026-12-01T10:00:00.000Z')

describe('scheduling a finished Lesson', () => {
  it("creates a card for an Item's first Lesson and logs the review", () => {
    const { cards, reviews } = scheduleSession({}, { bula: 'good' }, NOW)

    expect(cards).toHaveLength(1)
    expect(cards[0]).toMatchObject({ item: 'bula', reps: 1, lapses: 0, lastReview: NOW.toISOString() })
    expect(new Date(cards[0].due).getTime()).toBeGreaterThan(NOW.getTime())
    expect(reviews).toEqual([expect.objectContaining({ item: 'bula', grade: 'good', rating: 3, reviewedAt: NOW.toISOString() })])
  })

  it('maps Again, Hard and Good to the FSRS ratings 1, 2 and 3, so a worse grade comes back sooner', () => {
    const { cards, reviews } = scheduleSession({}, { a: 'again', h: 'hard', g: 'good' }, NOW)

    expect(Object.fromEntries(reviews.map((r) => [r.item, r.rating]))).toEqual({ a: 1, h: 2, g: 3 })
    const due = Object.fromEntries(cards.map((c) => [c.item, new Date(c.due).getTime()]))
    expect(due.a).toBeLessThan(due.h)
    expect(due.h).toBeLessThan(due.g)
  })

  it('leaves a card that is not due yet unchanged, and logs no review for it', () => {
    const first = scheduleSession({}, { bula: 'good' }, NOW).cards[0]
    const beforeDue = new Date(new Date(first.due).getTime() - 60_000)

    const { cards, reviews } = scheduleSession({ bula: first }, { bula: 'again' }, beforeDue)

    expect(cards).toEqual([])
    expect(reviews).toEqual([])
  })

  it('updates a due card from its previous state: a lapse after a clean review', () => {
    let card = scheduleSession({}, { bula: 'good' }, NOW).cards[0]
    for (let i = 0; i < 3; i++) card = scheduleSession({ bula: card }, { bula: 'good' }, new Date(card.due)).cards[0]
    expect(card).toMatchObject({ state: 'review', reps: 4, lapses: 0 })

    const { cards, reviews } = scheduleSession({ bula: card }, { bula: 'again' }, new Date(card.due))

    expect(cards[0]).toMatchObject({ item: 'bula', state: 'relearning', reps: 5, lapses: 1 })
    expect(reviews[0]).toMatchObject({ item: 'bula', grade: 'again', rating: 1, state: 'review' })
  })
})
