import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import manifest from '../../audio/manifest.json'
import { App } from '../App.tsx'
import type { AudioPlayer } from '../audio/player.ts'
import { createFakeBackend } from '../backend/fake.ts'

const LESSON = 'food-drink-1'

/** Stands in for the browser's audio: records which clip files were played. */
function fakePlayer() {
  const played: string[] = []
  const player: AudioPlayer = { play: (file) => void played.push(file) }
  return { played, player }
}

async function openLesson(lessonId = LESSON) {
  const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
  await backend.signIn('paul', 'pw')
  const audio = fakePlayer()
  const view = render(
    <MemoryRouter initialEntries={[`/lesson/${lessonId}`]}>
      <App backend={backend} audio={audio.player} />
    </MemoryRouter>,
  )
  if (lessonId === LESSON) await screen.findByRole('heading', { name: 'Im Restaurant bestellen' })
  else await screen.findByRole('progressbar')
  return { user: userEvent.setup(), played: audio.played, unmount: view.unmount }
}

beforeEach(() => localStorage.clear())

describe('playing a Lesson', () => {
  it('opens with the Scene: tapping a line plays it and reveals its German', async () => {
    const { user, played } = await openLesson()

    const line = screen.getByRole('button', { name: /辣吗？/ })
    expect(line).not.toHaveTextContent('Scharf?')
    await user.click(line)

    expect(played).toEqual([manifest.lines[LESSON][2]])
    expect(line).toHaveTextContent('Scharf?')
  })

  it('highlights new Items in the Scene; tapping one opens its teaching card with Pinyin above the characters', async () => {
    const { user, played } = await openLesson()

    await user.click(screen.getByRole('button', { name: '不辣 (neu)' }))

    const card = screen.getByRole('dialog', { name: '不辣' })
    expect(within(card).getByText('bú là')).toBeInTheDocument()
    expect(within(card).getByText('nicht scharf')).toBeInTheDocument()
    expect(played).toEqual([manifest.items.bula])
    await user.click(within(card).getByRole('button', { name: 'Anhören' }))
    expect(played).toEqual([manifest.items.bula, manifest.items.bula])
  })

  it('plays every Exercise kind and the Role-play with Check and feedback, to an end screen with XP and a grade per Item', async () => {
    const { user, played } = await openLesson()
    await user.click(screen.getByRole('button', { name: 'Jetzt üben' }))

    const seen = new Set<string>()
    for (let guard = 0; guard < 80 && !screen.queryByRole('heading', { name: 'Lektion geschafft!' }); guard++) {
      if (await learnCard(user)) continue
      const heading = screen.getByRole('heading', { level: 2 }).textContent!
      seen.add(heading)
      if (heading === 'Welcher Ton?') {
        await user.click(screen.getByRole('button', { name: 'Anhören' }))
        expect(Object.values(manifest.syllables)).toContain(played.at(-1))
      }
      await answerSomehow(user, heading)
      await user.click(screen.getByRole('button', { name: 'Prüfen' }))
      expect(screen.getByRole('status')).toHaveTextContent(/Richtig!|Nicht ganz\./)
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }

    expect(seen).toEqual(
      new Set(['Was hörst du?', 'Welcher Ton?', 'Übersetze ins Chinesische', 'Was bedeutet das?', 'Finde die Paare', 'Rollenspiel: Was sagst du?']),
    )
    expect(screen.getByText(/^\+1[05] XP$/)).toBeInTheDocument()
    const grades = screen.getByRole('list', { name: 'Bewertung pro Wort' })
    for (const hanzi of ['水', '茶', '我要', '这个', '不辣', '买单']) expect(grades).toHaveTextContent(hanzi)
    expect(within(grades).getAllByText(/^(Nochmal|Schwer|Gut)$/).length).toBeGreaterThanOrEqual(6)
  }, 30_000)

  it('lets the Learner quit midway, back to Home', async () => {
    const { user } = await openLesson()
    await user.click(screen.getByRole('link', { name: 'Lektion beenden' }))
    expect(await screen.findByRole('heading', { name: 'Lernen' })).toBeInTheDocument()
  })
})

describe('learning before practice', () => {
  it('shows every new Item as a card after the Scene, playing it on the way in, before the first Exercise', async () => {
    const { user, played } = await openLesson()
    await user.click(screen.getByRole('button', { name: 'Jetzt üben' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Neues Wort' })).toBeInTheDocument()
    expect(screen.getByText('水')).toBeInTheDocument()
    expect(screen.getByText('shuǐ')).toBeInTheDocument()
    expect(screen.getByText('Wasser')).toBeInTheDocument()
    expect(played).toEqual([manifest.items.shui])
    expect(screen.queryByRole('button', { name: 'Prüfen' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Anhören' }))
    expect(played).toEqual([manifest.items.shui, manifest.items.shui])
    await user.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(screen.getByText('Tee')).toBeInTheDocument()
    expect(played.at(-1)).toBe(manifest.items.cha)

    // Past 茶 and the other four cards (我要 这个 不辣 买单) to the first Exercise.
    for (let i = 0; i < 5; i++) await user.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(screen.getByRole('button', { name: 'Prüfen' })).toBeInTheDocument()
  })

  it('opens a tone Lesson with the four tones, each described, its syllables to hear by tone', async () => {
    const { user, played } = await openLesson('pinyin-1')

    expect(screen.getByRole('heading', { level: 2, name: 'Die vier Töne' })).toBeInTheDocument()
    for (const tone of ['1. Ton', '2. Ton', '3. Ton', '4. Ton']) expect(screen.getByRole('heading', { level: 3, name: new RegExp(tone) })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'mǎ' }))
    expect(played).toEqual([manifest.syllables.ma3])
    await user.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Welcher Ton?' })).toBeInTheDocument()
  })

  it('lets a tone Lesson compare similar sounds before drilling them', async () => {
    const { user, played } = await openLesson('pinyin-2')
    await user.click(screen.getByRole('button', { name: 'Weiter' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Ähnliche Laute' })).toBeInTheDocument()
    const set = screen.getAllByRole('group')[0]
    await user.click(within(set).getByRole('button', { name: 'zī' }))
    expect(played).toEqual([manifest.syllables.zi1])
  })
})

describe('a Unit 0 tone Lesson', () => {
  it('has no Scene: tone and sound drills on syllables heard alone, in their own clips, to the end screen', async () => {
    const { user, played } = await openLesson('pinyin-2')
    expect(screen.queryByRole('button', { name: 'Jetzt üben' })).not.toBeInTheDocument()

    const seen = new Set<string>()
    for (let guard = 0; guard < 40 && !screen.queryByRole('heading', { name: 'Lektion geschafft!' }); guard++) {
      if (await learnCard(user)) continue
      const heading = screen.getByRole('heading', { level: 2 }).textContent!
      seen.add(heading)
      await user.click(screen.getByRole('button', { name: 'Anhören' }))
      expect(Object.values(manifest.syllables)).toContain(played.at(-1))
      await answerSomehow(user, heading)
      await user.click(screen.getByRole('button', { name: 'Prüfen' }))
      expect(screen.getByRole('status')).toHaveTextContent(/Richtig!|Nicht ganz\./)
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }

    expect(seen).toEqual(new Set(['Welcher Ton?', 'Welche Silbe hörst du?']))
    expect(screen.getByText(/^\+1[05] XP$/)).toBeInTheDocument()
    // No Item was practised, so there is nothing to grade.
    expect(screen.queryByRole('list', { name: 'Bewertung pro Wort' })).not.toBeInTheDocument()
  }, 30_000)
})

describe('the third-tone sandhi hint', () => {
  const HINT = { name: 'Zwei dritte Töne' }

  it('shows once, the first time two third tones meet, and never again', async () => {
    const { user, unmount } = await openLesson('pinyin-4')

    let shown = 0
    for (let guard = 0; guard < 40 && !screen.queryByRole('heading', { name: 'Lektion geschafft!' }); guard++) {
      const hint = screen.queryByRole('note', HINT)
      if (hint) {
        shown++
        expect(hint).toHaveTextContent(/可以|洗手间/)
        expect(hint).toHaveTextContent(/zweiter Ton/)
      }
      if (await learnCard(user)) continue
      await answerSomehow(user, screen.getByRole('heading', { level: 2 }).textContent!)
      await user.click(screen.getByRole('button', { name: 'Prüfen' }))
      await user.click(screen.getByRole('button', { name: 'Weiter' }))
    }
    expect(shown).toBe(1)
    unmount()

    // 你好 in Unit 1's first Scene: already explained.
    await openLesson('hello-1')
    expect(screen.queryByRole('note', HINT)).not.toBeInTheDocument()
  }, 30_000)

  it('shows in the Scene where it first comes up (你好)', async () => {
    await openLesson('hello-1')
    expect(screen.getByRole('note', HINT)).toHaveTextContent('你好')
  })
})

type User = ReturnType<typeof userEvent.setup>

/** On a card to learn from (no Check), moves on and says so. */
async function learnCard(user: User): Promise<boolean> {
  if (screen.queryByRole('button', { name: 'Prüfen' })) return false
  await user.click(screen.getByRole('button', { name: 'Weiter' }))
  return true
}

/** Gives some answer (not necessarily the right one), so Check can be pressed. */
async function answerSomehow(user: User, heading: string) {
  if (heading === 'Finde die Paare') {
    // Tap each character, then German cells until the pair disappears.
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
