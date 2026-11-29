import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import manifest from '../../audio/manifest.json'
import { App } from '../App.tsx'
import type { AudioPlayer } from '../audio/player.ts'
import { createFakeBackend } from '../backend/fake.ts'
import type { Backend } from '../backend/types.ts'
import { course } from '../content/index.ts'
import { fadedItems } from '../lesson/engine.ts'
import { dueItems } from '../progress/scheduler.ts'
import { sessionBatch } from '../progress/sync.ts'

const DAY = 86_400_000

/**
 * A Learner who finished Unit 1's first Lesson 70 days ago and since reviewed 你好 cleanly
 * whenever it was due, so they know it well, but never reviewed 谢谢. Both are due now.
 */
async function learnerWhoKnowsNihao(): Promise<Backend> {
  const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
  await backend.signIn('paul', 'pw')
  const learnt = new Date(Date.now() - 70 * DAY)
  const first = { grades: { nihao: 'good', xiexie: 'good' } as const, mistakes: 0, xp: 15 }
  await backend.saveSession(sessionBatch({ id: 'lesson', lessonId: 'hello-1', result: first, cards: {}, xp: [], redo: false, now: learnt }))
  for (let i = 0; i < 3; i++) {
    const { cards, xp } = await backend.loadProgress()
    const now = new Date(cards.nihao.due)
    await backend.saveSession(sessionBatch({ id: `r${i}`, kind: 'review', result: { grades: { nihao: 'good' }, mistakes: 0, xp: 0 }, cards, xp, redo: false, now }))
  }
  const { cards } = await backend.loadProgress()
  expect([...fadedItems(cards)]).toEqual(['nihao'])
  expect(dueItems(cards, new Date()).sort()).toEqual(['nihao', 'xiexie'])
  return backend
}

function renderAt(backend: Backend, path: string) {
  const played: string[] = []
  const player: AudioPlayer = { play: (file) => void played.push(file) }
  render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} audio={player} />
    </MemoryRouter>,
  )
  return { user: userEvent.setup(), played }
}

type User = ReturnType<typeof userEvent.setup>
const itemByFile = (file: string) => Object.entries(manifest.items).find(([, f]) => f === file)?.[0]
const itemByHanzi = (text: string) => Object.values(course.items).find((item) => text.startsWith(item.hanzi))!

/** Answers a listen-and-pick or match pairs right: by the clip that played, or by the characters. */
async function answerRight(user: User, played: string[]) {
  if (screen.queryByRole('heading', { name: 'Finde die Paare' })) {
    for (const left of within(screen.getByRole('group', { name: 'Zeichen' })).getAllByRole('button', { pressed: false })) {
      await user.click(left)
      const german = itemByHanzi(left.textContent!).german
      await user.click(within(screen.getByRole('group', { name: 'Deutsch' })).getByRole('button', { name: german }))
    }
    return
  }
  await user.click(screen.getByRole('button', { name: 'Anhören' }))
  const id = itemByFile(played.at(-1)!)!
  await user.click(screen.getByRole('button', { name: course.items[id].german }))
}

/** Plays the review session to its end screen, answering everything right, calling `onStep` on each step first. */
async function playReview(user: User, played: string[], onStep: () => Promise<void> = async () => {}) {
  await user.click(await screen.findByRole('button', { name: 'Los geht’s' }))
  for (let guard = 0; guard < 10 && !screen.queryByRole('heading', { name: 'Wiederholung geschafft!' }); guard++) {
    await onStep()
    await answerRight(user, played)
    await user.click(screen.getByRole('button', { name: 'Prüfen' }))
    expect(screen.getByRole('status')).toHaveTextContent('Richtig!')
    await user.click(screen.getByRole('button', { name: 'Weiter' }))
  }
}

const gradeOf = (hanzi: string) =>
  within(screen.getByRole('list', { name: 'Bewertung pro Wort' }))
    .getAllByRole('listitem')
    .find((row) => row.textContent!.includes(hanzi))!

beforeEach(() => localStorage.clear())

describe('Pinyin fading', () => {
  it('hides the Pinyin of an Item the Learner knows well; tapping reveals it, and it is graded Schwer', async () => {
    const backend = await learnerWhoKnowsNihao()
    const { user, played } = renderAt(backend, '/review')

    let matched = false
    await playReview(user, played, async () => {
      if (!screen.queryByRole('heading', { name: 'Finde die Paare' })) return
      matched = true
      const chars = screen.getByRole('group', { name: 'Zeichen' })
      expect(chars).toHaveTextContent('xièxie')
      expect(chars).not.toHaveTextContent('nǐ hǎo')

      await user.click(within(chars).getByRole('button', { name: 'Pinyin zu 你好 zeigen' }))

      expect(chars).toHaveTextContent('nǐ hǎo')
      expect(within(chars).queryByRole('button', { name: /Pinyin zu/ })).toBeNull()
      // Revealing does not pick the pair.
      expect(within(chars).queryAllByRole('button', { pressed: true })).toEqual([])
    })

    expect(matched).toBe(true)
    expect(gradeOf('你好')).toHaveTextContent('Schwer')
    expect(gradeOf('谢谢')).toHaveTextContent('Gut')
  }, 30_000)

  it('grades the Item Gut when its faded Pinyin is left hidden', async () => {
    const backend = await learnerWhoKnowsNihao()
    const { user, played } = renderAt(backend, '/review')

    await playReview(user, played)

    expect(gradeOf('你好')).toHaveTextContent('Gut')
  }, 30_000)

  it('shows every Pinyin when the Learner turned fading off', async () => {
    const backend = await learnerWhoKnowsNihao()
    await backend.saveSettings({ pinyinFading: false })
    const { user, played } = renderAt(backend, '/review')

    let matched = false
    await playReview(user, played, async () => {
      if (!screen.queryByRole('heading', { name: 'Finde die Paare' })) return
      matched = true
      expect(screen.getByRole('group', { name: 'Zeichen' })).toHaveTextContent('nǐ hǎo')
      expect(screen.queryByRole('button', { name: /Pinyin zu/ })).toBeNull()
    })
    expect(matched).toBe(true)
  }, 30_000)

  it('hides it on the learning card of a redone Lesson too, until tapped', async () => {
    const backend = await learnerWhoKnowsNihao()
    const { user } = renderAt(backend, '/lesson/hello-1')
    await user.click(await screen.findByRole('button', { name: 'Jetzt üben' }))
    while (!screen.queryByRole('button', { name: 'Pinyin zu 你好 zeigen' })) {
      expect(screen.queryByRole('button', { name: 'Prüfen' })).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Neue Phrase')
    expect(screen.queryByText('nǐ hǎo')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Pinyin zu 你好 zeigen' }))

    expect(screen.getByText('nǐ hǎo')).toBeInTheDocument()
  })

  it('hides it over the characters of the Item in Scene lines', async () => {
    const backend = await learnerWhoKnowsNihao()
    const { user } = renderAt(backend, '/lesson/hello-1')

    const line = await screen.findByRole('button', { name: /: 你好/ })
    expect(line).not.toHaveTextContent('nǐ')
    await user.click(within(line).getByRole('button', { name: 'Pinyin zu 你好 zeigen' }))

    expect(line).toHaveTextContent(/你\s*nǐ\s*好\s*hǎo/)
  })
})
