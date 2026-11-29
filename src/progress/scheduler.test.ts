import { describe, expect, it } from 'vitest'
import { dueItems, scheduleSession } from './scheduler.ts'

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

describe('the due Items', () => {
  const learnt = (item: string, grade: 'again' | 'good', at: Date) => scheduleSession({}, { [item]: grade }, at).cards[0]

  it('are exactly the cards the scheduler would reschedule now, the most overdue first', () => {
    const cards = {
      // Again at 10:00 is due again 1 minute later; Good at 10:00 ten minutes later.
      cha: learnt('cha', 'good', NOW),
      shui: learnt('shui', 'again', NOW),
      bula: learnt('bula', 'again', new Date(NOW.getTime() - 3600_000)),
    }
    const at = new Date(NOW.getTime() + 2 * 60_000)

    expect(dueItems(cards, at)).toEqual(['bula', 'shui'])
    const rescheduled = scheduleSession(cards, { cha: 'good', shui: 'good', bula: 'good' }, at).cards.map((c) => c.item)
    expect(rescheduled.sort()).toEqual(['bula', 'shui'])
  })

  it('include a card that is due this very moment', () => {
    const shui = learnt('shui', 'again', NOW)
    expect(dueItems({ shui }, new Date(shui.due))).toEqual(['shui'])
  })

  it('are none for a new Learner', () => {
    expect(dueItems({}, NOW)).toEqual([])
  })
})
