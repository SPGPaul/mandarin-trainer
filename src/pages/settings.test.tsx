import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App.tsx'
import type { AudioPlayer } from '../audio/player.ts'
import { createFakeBackend } from '../backend/fake.ts'
import type { Backend } from '../backend/types.ts'

const silent: AudioPlayer = { play: () => {} }
const USERS = [
  { username: 'paul', password: 'pw', displayName: 'Paul' },
  { username: 'anna', password: 'pw', displayName: 'Anna' },
]

function renderSettings(backend: Backend) {
  const view = render(
    <MemoryRouter initialEntries={['/settings']}>
      <App backend={backend} audio={silent} />
    </MemoryRouter>,
  )
  return { user: userEvent.setup(), unmount: view.unmount }
}

/** The switch once the settings have loaded (until then it is disabled and shows the defaults). */
async function fadingSwitch() {
  const toggle = await screen.findByRole('switch', { name: 'Pinyin automatisch ausblenden' })
  await waitFor(() => expect(toggle).toBeEnabled())
  return toggle
}

beforeEach(() => localStorage.clear())

describe('the Pinyin fading switch in Settings', () => {
  it('is on for a new Learner, and stays off for that Learner once turned off', async () => {
    const backend = createFakeBackend(USERS)
    await backend.signIn('paul', 'pw')
    const first = renderSettings(backend)
    expect(await fadingSwitch()).toBeChecked()

    await first.user.click(await fadingSwitch())
    expect(await fadingSwitch()).not.toBeChecked()
    await waitFor(async () => expect(await backend.loadSettings()).toEqual({ pinyinFading: false }))
    first.unmount()

    renderSettings(backend)
    expect(await fadingSwitch()).not.toBeChecked()
  })

  it('is saved per Learner: another Learner still has fading on', async () => {
    const backend = createFakeBackend(USERS)
    await backend.signIn('paul', 'pw')
    const paul = renderSettings(backend)
    await paul.user.click(await fadingSwitch())
    await waitFor(async () => expect(await backend.loadSettings()).toEqual({ pinyinFading: false }))
    paul.unmount()

    await backend.signOut()
    await backend.signIn('anna', 'pw')
    renderSettings(backend)
    expect(await fadingSwitch()).toBeChecked()
  })

  it('retries a save that fails', async () => {
    const backend = createFakeBackend(USERS, { failingSettingsSaves: 1 })
    await backend.signIn('paul', 'pw')
    const { user } = renderSettings(backend)

    await user.click(await fadingSwitch())

    expect(await fadingSwitch()).not.toBeChecked()
    await waitFor(async () => expect(await backend.loadSettings()).toEqual({ pinyinFading: false }), { timeout: 3000 })
  })
})
