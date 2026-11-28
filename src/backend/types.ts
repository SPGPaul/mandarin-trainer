export interface Learner {
  id: string
  username: string
  /** Shown in the UI (e.g. on the Leaderboard); falls back to the username. */
  displayName: string
}

export type SignInResult = { ok: true; learner: Learner } | { ok: false; reason: 'invalid' | 'network' }

/**
 * Everything the app needs from the server. One Supabase implementation for real use,
 * one in-memory fake for tests and the e2e build. Later tickets extend this interface.
 */
export interface Backend {
  currentLearner(): Promise<Learner | null>
  signIn(username: string, password: string): Promise<SignInResult>
  signOut(): Promise<void>
}
