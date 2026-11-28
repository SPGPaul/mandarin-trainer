import type { Backend, Learner } from './types.ts'
import { normaliseUsername } from './username.ts'

export interface FakeUser {
  username: string
  password: string
  displayName: string
}

interface FakeOptions {
  /** Simulate an unreachable server. */
  offline?: boolean
  /** Persist the session in this storage (the e2e build uses localStorage so reloads keep you logged in). */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

const SESSION_KEY = 'fake-backend-session'

/** In-memory backend for tests and the e2e build. Never used in production builds. */
export function createFakeBackend(users: FakeUser[], options: FakeOptions = {}): Backend {
  const learners = new Map<string, { password: string; learner: Learner }>(
    users.map((u) => [u.username, { password: u.password, learner: { id: `fake-${u.username}`, username: u.username, displayName: u.displayName } }]),
  )
  let session: string | null = options.storage?.getItem(SESSION_KEY) ?? null

  return {
    async currentLearner() {
      return session ? (learners.get(session)?.learner ?? null) : null
    },
    async signIn(username, password) {
      if (options.offline) return { ok: false, reason: 'network' }
      const u = normaliseUsername(username)
      const entry = u ? learners.get(u) : undefined
      if (!u || !entry || entry.password !== password) return { ok: false, reason: 'invalid' }
      session = u
      options.storage?.setItem(SESSION_KEY, u)
      return { ok: true, learner: entry.learner }
    },
    async signOut() {
      session = null
      options.storage?.removeItem(SESSION_KEY)
    },
  }
}
