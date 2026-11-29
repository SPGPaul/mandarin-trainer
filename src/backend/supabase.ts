import { createClient, type User } from '@supabase/supabase-js'
import type { CardState } from '../progress/scheduler.ts'
import { DEFAULT_SETTINGS, type Backend, type Learner, type LeaderboardEntry, type XpEvent } from './types.ts'
import { authEmailFor, normaliseUsername, usernameFromAuthEmail } from './username.ts'

function toLearner(user: User): Learner {
  const username = usernameFromAuthEmail(user.email ?? '')
  const meta = user.user_metadata ?? {}
  const displayName = (meta.display_name ?? meta.full_name ?? meta.name ?? username) as string
  return { id: user.id, username, displayName }
}

export function createSupabaseBackend(url: string, publishableKey: string): Backend {
  // persistSession (default) keeps the Learner logged in across app restarts via localStorage.
  const client = createClient(url, publishableKey)

  return {
    async currentLearner() {
      const { data } = await client.auth.getSession()
      return data.session ? toLearner(data.session.user) : null
    },
    async signIn(username, password) {
      if (!normaliseUsername(username)) return { ok: false, reason: 'invalid' }
      try {
        const { data, error } = await client.auth.signInWithPassword({ email: authEmailFor(username), password })
        if (error) return { ok: false, reason: error.status && error.status < 500 ? 'invalid' : 'network' }
        return { ok: true, learner: toLearner(data.user) }
      } catch {
        return { ok: false, reason: 'network' }
      }
    },
    async signOut() {
      await client.auth.signOut()
    },
    // Row-level security returns only the logged-in Learner's rows.
    async loadProgress() {
      const [cards, completions, xp] = await Promise.all([
        client.from('card_states').select('*'),
        client.from('lesson_completions').select('lesson_id, completed_at').order('completed_at'),
        client.from('xp_events').select('amount, reason, lesson_id, item_id, at').order('at'),
      ])
      const error = cards.error ?? completions.error ?? xp.error
      if (error) throw error
      return {
        cards: Object.fromEntries((cards.data ?? []).map((r) => [r.item, toCard(r)])),
        completedLessons: [...new Set((completions.data ?? []).map((r) => r.lesson_id as string))],
        xp: (xp.data ?? []).map(toXp),
      }
    },
    async saveSession(batch) {
      const { error } = await client.rpc('save_session', { batch })
      if (error) throw error
    },
    // One row per Learner in learner_settings (supabase/migrations/20261129200000_learner_settings.sql);
    // none yet means the defaults.
    async loadSettings() {
      const { data, error } = await client.from('learner_settings').select('pinyin_fading').maybeSingle()
      if (error) throw error
      return data ? { pinyinFading: data.pinyin_fading as boolean } : { ...DEFAULT_SETTINGS }
    },
    async saveSettings(settings) {
      const { data } = await client.auth.getSession()
      if (!data.session) throw new Error('not logged in')
      const { error } = await client
        .from('learner_settings')
        .upsert({ learner_id: data.session.user.id, pinyin_fading: settings.pinyinFading, updated_at: new Date().toISOString() })
      if (error) throw error
    },
    // leaderboard() returns one row per Learner and study day (and one row with day null for a
    // Learner without XP); see supabase/migrations/20261129181500_leaderboard.sql.
    async loadLeaderboard() {
      const { data, error } = await client.rpc('leaderboard')
      if (error) throw error
      const byLearner = new Map<string, LeaderboardEntry>()
      for (const r of (data ?? []) as Row[]) {
        const entry: LeaderboardEntry = byLearner.get(r.learner_id) ?? { learnerId: r.learner_id, displayName: r.display_name, dailyXp: {} }
        if (r.day) entry.dailyXp[r.day] = r.xp
        byLearner.set(r.learner_id, entry)
      }
      return [...byLearner.values()]
    },
  }
}

type Row = Record<string, any>

function toCard(r: Row): CardState {
  return {
    item: r.item,
    due: new Date(r.due).toISOString(),
    stability: r.stability,
    difficulty: r.difficulty,
    scheduledDays: r.scheduled_days,
    learningSteps: r.learning_steps,
    reps: r.reps,
    lapses: r.lapses,
    state: r.state,
    ...(r.last_review ? { lastReview: new Date(r.last_review).toISOString() } : {}),
  }
}

function toXp(r: Row): XpEvent {
  return {
    amount: r.amount,
    reason: r.reason,
    ...(r.lesson_id ? { lessonId: r.lesson_id } : {}),
    ...(r.item_id ? { itemId: r.item_id } : {}),
    at: new Date(r.at).toISOString(),
  }
}
