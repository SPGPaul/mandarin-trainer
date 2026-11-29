import type { DailyXp } from '../progress/rules.ts'
import type { CardState, ReviewEntry } from '../progress/scheduler.ts'

export interface Learner {
  id: string
  username: string
  /** Shown in the UI (e.g. on the Leaderboard); falls back to the username. */
  displayName: string
}

export type SignInResult = { ok: true; learner: Learner } | { ok: false; reason: 'invalid' | 'network' }

export interface XpEvent {
  amount: number
  reason: 'lesson' | 'lesson-redo' | 'review'
  lessonId?: string
  itemId?: string
  at: string
}

/**
 * One finished session's results, saved all at once: a Lesson (which it marks as completed) or a
 * review session of due Items. `id` makes saving the same batch twice harmless.
 */
export type SessionBatch = SessionResults & ({ kind: 'lesson'; lessonId: string } | { kind: 'review'; lessonId?: undefined })

interface SessionResults {
  id: string
  completedAt: string
  /** Only the cards this session changed. */
  cards: CardState[]
  reviews: ReviewEntry[]
  xp: XpEvent[]
}

/** What the server holds about the logged-in Learner. */
export interface Progress {
  cards: Record<string, CardState>
  /** Each finished Lesson once, in the order first finished. */
  completedLessons: string[]
  xp: XpEvent[]
}

/** The logged-in Learner's own settings. */
export interface Settings {
  /** Pinyin fades on Items the Learner knows well. On unless the Learner turned it off. */
  pinyinFading: boolean
}

export const DEFAULT_SETTINGS: Settings = { pinyinFading: true }

/**
 * What one Learner may see about another: XP per study day, nothing else. The Leaderboard derives
 * weekly XP, total XP and the Streak from it.
 */
export interface LeaderboardEntry {
  learnerId: string
  displayName: string
  dailyXp: DailyXp
}

/**
 * Everything the app needs from the server. One Supabase implementation for real use,
 * one in-memory fake for tests and the e2e build. Later tickets extend this interface.
 */
export interface Backend {
  currentLearner(): Promise<Learner | null>
  signIn(username: string, password: string): Promise<SignInResult>
  signOut(): Promise<void>
  /** The logged-in Learner's progress. Rejects when the server can't be reached. */
  loadProgress(): Promise<Progress>
  /** Applies the whole batch or nothing; rejects on failure. A batch already saved is ignored. */
  saveSession(batch: SessionBatch): Promise<void>
  /** The logged-in Learner's settings (the defaults until they change one). Rejects on failure. */
  loadSettings(): Promise<Settings>
  /** Stores the logged-in Learner's settings. Rejects on failure. */
  saveSettings(settings: Settings): Promise<void>
  /** Every Learner (the logged-in one included) with their XP per study day. Rejects on failure. */
  loadLeaderboard(): Promise<LeaderboardEntry[]>
}
