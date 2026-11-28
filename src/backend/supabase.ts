import { createClient, type User } from '@supabase/supabase-js'
import type { Backend, Learner } from './types.ts'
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
  }
}
