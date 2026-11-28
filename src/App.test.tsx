import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App.tsx'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  it('shows the lesson path on Home', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Lernen' })).toBeInTheDocument()
  })

  it.each([
    ['/review', 'Wiederholen'],
    ['/leaderboard', 'Rangliste'],
    ['/settings', 'Profil'],
    ['/lesson/u4-l1', 'Lektion'],
  ])('routes %s to its page', (path, heading) => {
    renderAt(path)
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
  })

  it('has a bottom navigation to every main page', () => {
    renderAt('/')
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    for (const label of ['Lernen', 'Wiederholen', 'Rangliste', 'Profil']) {
      expect(nav).toHaveTextContent(label)
    }
  })
})
