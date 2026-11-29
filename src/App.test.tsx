import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App.tsx'
import { createFakeBackend } from './backend/fake.ts'

async function renderAt(path: string) {
  const backend = createFakeBackend([{ username: 'paul', password: 'pw', displayName: 'Paul' }])
  await backend.signIn('paul', 'pw')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  it('shows the lesson path on Home', async () => {
    await renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Lernen' })).toBeInTheDocument()
  })

  it('opens only the first Lesson of the path for a new Learner; later ones are locked', async () => {
    await renderAt('/')
    // The path starts with Unit 0 Pinyin & tones.
    const first = await screen.findByRole('link', { name: /Die vier Töne/ })
    expect(first).toHaveAttribute('href', '/lesson/pinyin-1')
    expect(first).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('link', { name: /Hallo und danke/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Im Restaurant bestellen/ })).not.toBeInTheDocument()
    expect(screen.getByText('Im Restaurant bestellen').closest('li')).toHaveAttribute('aria-disabled', 'true')
  })

  it.each([
    ['/review', 'Wiederholen'],
    ['/leaderboard', 'Rangliste'],
    ['/settings', 'Profil'],
    ['/lesson/u4-l1', 'Lektion'],
  ])('routes %s to its page', async (path, heading) => {
    await renderAt(path)
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
  })

  it('has a bottom navigation to every main page', async () => {
    await renderAt('/')
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    for (const label of ['Lernen', 'Wiederholen', 'Rangliste', 'Profil']) {
      expect(nav).toHaveTextContent(label)
    }
  })
})
