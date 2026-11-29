import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App.tsx'
import { createFakeBackend, type FakeUser } from '../backend/fake.ts'
import type { XpEvent } from '../backend/types.ts'

// "Now" is Wed 2026-12-09 12:00 Berlin. This week started Mon 2026-12-07 04:00; last week was 11-30 … 12-06.
const NOW = '2026-12-09T11:00:00Z'

const users: FakeUser[] = [
  { username: 'paul', password: 'pw', displayName: 'Paul' },
  { username: 'anna', password: 'pw', displayName: 'Anna' },
  { username: 'ben', password: 'pw', displayName: 'Ben' },
]

/** Lesson XP at noon Berlin time on each given day. */
const xpOn = (...days: [string, number][]): XpEvent[] =>
  days.map(([day, amount]) => ({ amount, reason: 'lesson', lessonId: 'pinyin-1', at: `${day}T11:00:00Z` }))

async function renderAt(path: string, learners: FakeUser[], xp: Record<string, XpEvent[]>) {
  const backend = createFakeBackend(learners, { xp })
  await backend.signIn('paul', 'pw')
  render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} />
    </MemoryRouter>,
  )
}

/** The Leaderboard rows, top to bottom. */
async function rows() {
  const list = await screen.findByRole('list', { name: 'Wochen-Rangliste' })
  return within(list).getAllByRole('listitem')
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(NOW))
})
afterEach(() => vi.useRealTimers())

describe('the Leaderboard', () => {
  it("ranks all three Learners by this week's XP, with Streak, total XP and last week's winner crowned", async () => {
    await renderAt('/leaderboard', users, {
      paul: xpOn(['2026-12-07', 10], ['2026-12-08', 10], ['2026-12-09', 10]),
      anna: xpOn(['2026-12-01', 60], ['2026-12-08', 15]),
      ben: xpOn(['2026-12-02', 20], ['2026-12-07', 40]),
    })

    const [first, second, third] = await rows()
    expect(first).toHaveTextContent(/1\.\s*Ben/)
    expect(first).toHaveTextContent('40 XP')
    expect(first).toHaveTextContent('Gesamt 60 XP')
    expect(second).toHaveTextContent(/2\.\s*Paul \(du\)/)
    expect(second).toHaveTextContent('30 XP')
    expect(second).toHaveTextContent('3 Tage Streak')
    expect(third).toHaveTextContent(/3\.\s*Anna/)
    expect(third).toHaveTextContent('Gesamt 75 XP')

    expect(within(third).getByLabelText('Siegerin oder Sieger der letzten Woche')).toBeInTheDocument()
    expect(within(first).queryByLabelText('Siegerin oder Sieger der letzten Woche')).not.toBeInTheDocument()
    expect(within(second).queryByLabelText('Siegerin oder Sieger der letzten Woche')).not.toBeInTheDocument()
  })

  it('works with two Learners', async () => {
    await renderAt('/leaderboard', users.slice(0, 2), { anna: xpOn(['2026-12-08', 10]) })

    const all = await rows()
    expect(all).toHaveLength(2)
    expect(all[0]).toHaveTextContent(/1\.\s*Anna/)
    expect(all[1]).toHaveTextContent(/2\.\s*Paul \(du\)/)
    expect(all[1]).toHaveTextContent('0 XP')
    expect(screen.queryByLabelText('Siegerin oder Sieger der letzten Woche')).not.toBeInTheDocument()
  })

  it('works with a single Learner', async () => {
    await renderAt('/leaderboard', users.slice(0, 1), { paul: xpOn(['2026-12-03', 25]) })

    const all = await rows()
    expect(all).toHaveLength(1)
    expect(all[0]).toHaveTextContent(/1\.\s*Paul \(du\)/)
    expect(all[0]).toHaveTextContent('Gesamt 25 XP')
    expect(within(all[0]).getByLabelText('Siegerin oder Sieger der letzten Woche')).toBeInTheDocument()
  })
})

describe('Home', () => {
  it('shows the current Streak', async () => {
    await renderAt('/', users.slice(0, 1), { paul: xpOn(['2026-12-07', 10], ['2026-12-08', 10]) })
    expect(await screen.findByText('2 Tage Streak')).toBeInTheDocument()
  })
})
