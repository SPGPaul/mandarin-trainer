import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from '../App.tsx'
import { createFakeBackend } from '../backend/fake.ts'
import type { Backend } from '../backend/types.ts'

const USERS = [{ username: 'paul', password: 'geheim-123', displayName: 'Paul' }]

function renderApp(backend: Backend, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} />
    </MemoryRouter>,
  )
}

async function logIn(username: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Benutzername'), username)
  await user.type(screen.getByLabelText('Passwort'), password)
  await user.click(screen.getByRole('button', { name: 'Anmelden' }))
  return user
}

describe('username login', () => {
  it('asks a logged-out Learner to log in, whatever page they open', async () => {
    renderApp(createFakeBackend(USERS), '/leaderboard')
    expect(await screen.findByRole('heading', { name: 'Anmelden' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Hauptnavigation' })).not.toBeInTheDocument()
  })

  it('shows an error for a wrong password and stays on the login screen', async () => {
    renderApp(createFakeBackend(USERS))
    await logIn('paul', 'falsch')
    expect(await screen.findByRole('alert')).toHaveTextContent('Benutzername oder Passwort stimmt nicht')
    expect(screen.getByRole('heading', { name: 'Anmelden' })).toBeInTheDocument()
  })

  it('logs in with username and password and never shows an email address', async () => {
    renderApp(createFakeBackend(USERS))
    await logIn('Paul', 'geheim-123')
    expect(await screen.findByRole('heading', { name: 'Lernen' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/@|learners\.invalid/)
  })

  it('goes straight to the app when a session already exists (e.g. after a restart)', async () => {
    const backend = createFakeBackend(USERS)
    await backend.signIn('paul', 'geheim-123')
    renderApp(backend)
    expect(await screen.findByRole('heading', { name: 'Lernen' })).toBeInTheDocument()
  })

  it('shows who is logged in on the profile page and logs out from there', async () => {
    const backend = createFakeBackend(USERS)
    await backend.signIn('paul', 'geheim-123')
    renderApp(backend, '/settings')
    expect(await screen.findByText('Paul')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Abmelden' }))
    expect(await screen.findByRole('heading', { name: 'Anmelden' })).toBeInTheDocument()
    expect(await backend.currentLearner()).toBeNull()
  })

  it('explains that only the username is needed when an email address is typed', async () => {
    renderApp(createFakeBackend(USERS))
    await logIn('paul@learners.invalid', 'geheim-123')
    expect(await screen.findByRole('alert')).toHaveTextContent('nur den Benutzernamen')
  })

  it('tells the Learner when the server cannot be reached', async () => {
    const backend = createFakeBackend(USERS, { offline: true })
    renderApp(backend)
    await logIn('paul', 'geheim-123')
    expect(await screen.findByRole('alert')).toHaveTextContent('Keine Verbindung')
  })
})
