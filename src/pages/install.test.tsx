import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App.tsx'
import type { AudioPlayer } from '../audio/player.ts'
import { createFakeBackend } from '../backend/fake.ts'

const silent: AudioPlayer = { play: () => {} }
const USERS = [{ username: 'paul', password: 'pw', displayName: 'Paul' }]

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'

/** Pretends to be a device: its user agent, touch points, and whether the app runs from the Home Screen. */
function device(userAgent: string, { touchPoints = 5, installed = false } = {}) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  // jsdom has neither, so they are defined here and removed after each test.
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touchPoints, configurable: true })
  Object.defineProperty(navigator, 'standalone', { value: installed, configurable: true })
}

async function renderAt(path: string) {
  const backend = createFakeBackend(USERS)
  await backend.signIn('paul', 'pw')
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App backend={backend} audio={silent} />
    </MemoryRouter>,
  )
  return { user: userEvent.setup(), unmount: view.unmount }
}

const guide = () => screen.queryByRole('region', { name: 'App installieren' })

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'standalone')
  Reflect.deleteProperty(navigator, 'maxTouchPoints')
})

describe('the Add to Home Screen guide', () => {
  it('shows on Home in iPhone Safari with the steps, and stays away once dismissed', async () => {
    device(IPHONE)
    const first = await renderAt('/')
    await screen.findByRole('heading', { name: 'Lernen' })

    expect(guide()).toHaveTextContent('Teilen')
    expect(guide()).toHaveTextContent('Zum Home-Bildschirm')
    await first.user.click(screen.getByRole('button', { name: 'Später' }))
    expect(guide()).toBeNull()
    first.unmount()

    await renderAt('/')
    await screen.findByRole('heading', { name: 'Lernen' })
    expect(guide()).toBeNull()
  })

  it('stays available in Settings after it was dismissed on Home', async () => {
    device(IPHONE)
    const home = await renderAt('/')
    await home.user.click(await screen.findByRole('button', { name: 'Später' }))
    home.unmount()

    await renderAt('/settings')
    await screen.findByRole('heading', { name: 'Profil' })
    expect(guide()).toHaveTextContent('Zum Home-Bildschirm')
    expect(screen.queryByRole('button', { name: 'Später' })).toBeNull()
  })

  it('shows on an iPad, which calls itself a Mac', async () => {
    device(IPAD)
    await renderAt('/')
    await screen.findByRole('heading', { name: 'Lernen' })
    expect(guide()).not.toBeNull()
  })

  it('does not show once the app runs from the Home Screen', async () => {
    device(IPHONE, { installed: true })
    await renderAt('/')
    await screen.findByRole('heading', { name: 'Lernen' })
    expect(guide()).toBeNull()
  })

  it('does not show on Android or a desktop Mac, which install their own way', async () => {
    device(ANDROID)
    const android = await renderAt('/')
    await screen.findByRole('heading', { name: 'Lernen' })
    expect(guide()).toBeNull()
    android.unmount()

    device(IPAD, { touchPoints: 0 })
    await renderAt('/settings')
    await screen.findByRole('heading', { name: 'Profil' })
    expect(guide()).toBeNull()
  })
})
