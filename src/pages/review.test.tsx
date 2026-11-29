import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App.tsx'
import type { AudioPlayer } from '../audio/player.ts'
import { createFakeBackend } from '../backend/fake.ts'
import type { Backend } from '../backend/types.ts'
import { dueItems } from '../progress/scheduler.ts'
import { sessionBatch } from '../progress/sync.ts'

const silent: AudioPlayer = { play: () => {} }

/** A Learner who finished Unit 1's first Lesson: 你好 and 谢谢 missed an hour ago (due again), 请 learnt just now (not due). */
async function learnerWithDueItems(): Promise<Backend> {
  const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
  await backend.signIn('paul', 'pw')
  const hourAgo = new Date(Date.now() - 3600_000)
  const first = sessionBatch({ id: 'a', lessonId: 'hello-1', result: { grades: { nihao: 'again', xiexie: 'again' }, mistakes: 2, xp: 10 }, cards: {}, xp: [], redo: false, now: hourAgo })
  await backend.saveSession(first)
  await backend.saveSession(sessionBatch({ id: 'b', lessonId: 'hello-2', result: { grades: { qing: 'good' }, mistakes: 0, xp: 15 }, cards: {}, xp: [], redo: false, now: new Date() }))
  return backend
}

function renderAt(backend: Backend, path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} audio={silent} />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

beforeEach(() => localStorage.clear())

describe('the due count on Home', () => {
  it('shows as many due Items as the scheduler, and leads to the Review page', async () => {
    const backend = await learnerWithDueItems()
    const due = dueItems((await backend.loadProgress()).cards, new Date())
    expect(due).toHaveLength(2)

    const user = renderAt(backend, '/')

    const link = await screen.findByRole('link', { name: /2 Items fällig/ })
    await user.click(link)
    expect(await screen.findByRole('heading', { name: 'Wiederholen' })).toBeInTheDocument()
  })

  it('says when nothing is due', async () => {
    const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
    await backend.signIn('paul', 'pw')
    renderAt(backend, '/')

    expect(await screen.findByText('Keine Items fällig')).toBeInTheDocument()
  })
})

describe('a review session', () => {
  it('plays the due Items with Check and feedback, to an end screen with 1 XP per Item, and saves it', async () => {
    const backend = await learnerWithDueItems()
    const user = renderAt(backend, '/review')

    await user.click(await screen.findByRole('button', { name: 'Los geht’s' }))
    const seen = new Set<string>()
    for (let guard = 0; guard < 20 && !screen.queryByRole('heading', { name: 'Wiederholung geschafft!' }); guard++) {
      const heading = screen.getByRole('heading', { level: 2 }).textContent!
      seen.add(heading)
      await answerSomehow(user, heading)
      await user.click(screen.getByRole('button', { name: 'Prüfen' }))
      expect(screen.getByRole('status')).toHaveTextContent(/Richtig!|Nicht ganz\./)
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }

    expect(seen).toEqual(new Set(['Was hörst du?', 'Finde die Paare']))
    expect(screen.getByText('+2 XP')).toBeInTheDocument()
    const grades = screen.getByRole('list', { name: 'Bewertung pro Wort' })
    expect(grades).toHaveTextContent('你好')
    expect(grades).toHaveTextContent('谢谢')
    expect(grades).not.toHaveTextContent('请')
    expect(await screen.findByText('Gespeichert ✓')).toBeInTheDocument()

    const saved = await backend.loadProgress()
    expect(saved.xp.filter((e) => e.reason === 'review').map((e) => e.itemId).sort()).toEqual(['nihao', 'xiexie'])
    expect(saved.cards.nihao.reps).toBe(2)
    expect(saved.completedLessons).toEqual(['hello-1', 'hello-2'])

    await user.click(screen.getByRole('link', { name: 'Fertig' }))
    expect(await screen.findByText('Keine Items fällig')).toBeInTheDocument()
  }, 30_000)

  it('says when nothing is due, with a way back to the Lessons', async () => {
    const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
    await backend.signIn('paul', 'pw')
    renderAt(backend, '/review')

    expect(await screen.findByText(/Gerade ist nichts fällig/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zu den Lektionen' })).toHaveAttribute('href', '/')
  })
})

describe('due Items in a Lesson', () => {
  it('are mixed into the Lesson and earn their review XP on top of the Lesson XP', async () => {
    const backend = await learnerWithDueItems()
    const user = renderAt(backend, '/lesson/food-drink-1')
    await user.click(await screen.findByRole('button', { name: 'Jetzt üben' }))

    for (let guard = 0; guard < 80 && !screen.queryByRole('heading', { name: 'Lektion geschafft!' }); guard++) {
      // A card to learn from has no Check: move on.
      if (!screen.queryByRole('button', { name: 'Prüfen' })) {
        await user.click(screen.getByRole('button', { name: 'Weiter' }))
        continue
      }
      await answerSomehow(user, screen.getByRole('heading', { level: 2 }).textContent!)
      await user.click(screen.getByRole('button', { name: 'Prüfen' }))
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }

    const grades = screen.getByRole('list', { name: 'Bewertung pro Wort' })
    expect(grades).toHaveTextContent('你好')
    expect(grades).toHaveTextContent('谢谢')
    // 10 or 15 for the Lesson, +1 for each of the two due Items.
    expect(screen.getByText(/^\+1[27] XP$/)).toBeInTheDocument()
  }, 30_000)
})

type User = ReturnType<typeof userEvent.setup>

/** Gives some answer (not necessarily the right one), so Check can be pressed. */
async function answerSomehow(user: User, heading: string) {
  if (heading === 'Finde die Paare') {
    const enabled = (label: string) => within(screen.getByRole('group', { name: label })).queryAllByRole('button').filter((b) => !b.hasAttribute('disabled'))
    for (let left = enabled('Zeichen')[0]; left; left = enabled('Zeichen')[0]) {
      await user.click(left)
      for (const right of enabled('Deutsch')) {
        await user.click(right)
        if (left.hasAttribute('disabled')) break
      }
    }
    return
  }
  const option = screen.queryAllByRole('button').find((b) => b.hasAttribute('aria-pressed') && !b.hasAttribute('disabled'))
  if (option) return user.click(option)
  const [tile] = within(screen.getByRole('group', { name: 'Bausteine' })).getAllByRole('button')
  await user.click(tile)
}
