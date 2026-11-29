import { dailyXp } from '../progress/rules.ts'
import { DEFAULT_SETTINGS, type Backend, type Learner, type Progress, type SessionBatch, type Settings, type XpEvent } from './types.ts'
import { normaliseUsername } from './username.ts'

export interface FakeUser {
  username: string
  password: string
  displayName: string
}

interface FakeOptions {
  /** Simulate an unreachable server. */
  offline?: boolean
  /** Fail this many progress loads (like a server refusing access), then load normally. */
  failingLoads?: number
  /** Fail this many saves before they reach the server, then save normally. */
  failingSaves?: number
  /** Fail this many settings saves, then save normally. */
  failingSettingsSaves?: number
  /** Persist the session and progress in this storage (the e2e build uses localStorage so reloads keep them). */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  /** XP events each Learner (by username) already has, e.g. for the Leaderboard. */
  xp?: Record<string, XpEvent[]>
}

const SESSION_KEY = 'fake-backend-session'
const progressKey = (username: string) => `fake-backend-progress:${username}`

/** One Learner's rows, as the database tables would hold them. */
interface Rows {
  sessions: string[]
  cards: Progress['cards']
  reviews: SessionBatch['reviews']
  xp: Progress['xp']
  completions: { session: string; lessonId: string; completedAt: string }[]
  settings?: Settings
}

const emptyRows = (): Rows => ({ sessions: [], cards: {}, reviews: [], xp: [], completions: [] })

/** In-memory backend for tests and the e2e build. Never used in production builds. */
export function createFakeBackend(users: FakeUser[], options: FakeOptions = {}): Backend {
  const learners = new Map<string, { password: string; learner: Learner }>(
    users.map((u) => [u.username, { password: u.password, learner: { id: `fake-${u.username}`, username: u.username, displayName: u.displayName } }]),
  )
  let session: string | null = options.storage?.getItem(SESSION_KEY) ?? null
  let failingSaves = options.failingSaves ?? 0
  let failingLoads = options.failingLoads ?? 0
  let failingSettingsSaves = options.failingSettingsSaves ?? 0
  const rows = new Map<string, Rows>()

  function rowsOf(username: string): Rows {
    if (!rows.has(username)) {
      const stored = options.storage?.getItem(progressKey(username))
      rows.set(username, stored ? (JSON.parse(stored) as Rows) : { ...emptyRows(), xp: structuredClone(options.xp?.[username] ?? []) })
    }
    return rows.get(username)!
  }

  function requireSession(): string {
    if (!session) throw new Error('not logged in')
    return session
  }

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
    async loadProgress() {
      if (options.offline) throw new Error('network')
      if (failingLoads > 0) {
        failingLoads--
        throw new Error('permission denied')
      }
      const r = rowsOf(requireSession())
      return structuredClone({
        cards: r.cards,
        completedLessons: [...new Set(r.completions.map((c) => c.lessonId))],
        xp: r.xp,
      })
    },
    async saveSession(batch) {
      if (options.offline) throw new Error('network')
      if (failingSaves > 0) {
        failingSaves--
        throw new Error('network')
      }
      const username = requireSession()
      const current = rowsOf(username)
      if (current.sessions.includes(batch.id)) return
      // Build the new rows apart and swap them in at once, like the database transaction.
      const next = structuredClone(current)
      next.sessions.push(batch.id)
      for (const card of batch.cards) next.cards[card.item] = card
      next.reviews.push(...batch.reviews)
      next.xp.push(...batch.xp)
      if (batch.kind === 'lesson') next.completions.push({ session: batch.id, lessonId: batch.lessonId, completedAt: batch.completedAt })
      rows.set(username, next)
      options.storage?.setItem(progressKey(username), JSON.stringify(next))
    },
    async loadSettings() {
      if (options.offline) throw new Error('network')
      return { ...DEFAULT_SETTINGS, ...rowsOf(requireSession()).settings }
    },
    async saveSettings(settings) {
      if (options.offline) throw new Error('network')
      if (failingSettingsSaves > 0) {
        failingSettingsSaves--
        throw new Error('network')
      }
      const username = requireSession()
      const r = rowsOf(username)
      r.settings = { ...settings }
      options.storage?.setItem(progressKey(username), JSON.stringify(r))
    },
    async loadLeaderboard() {
      if (options.offline) throw new Error('network')
      requireSession()
      return [...learners].map(([username, { learner }]) => ({
        learnerId: learner.id,
        displayName: learner.displayName,
        dailyXp: dailyXp(rowsOf(username).xp),
      }))
    },
  }
}
