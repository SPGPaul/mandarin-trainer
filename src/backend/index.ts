import { createFakeBackend } from './fake.ts'
import { createSupabaseBackend } from './supabase.ts'
import type { Backend } from './types.ts'

/** The e2e build sets VITE_BACKEND=fake so browser tests never touch the real Supabase project. */
export function createDefaultBackend(): Backend {
  if (import.meta.env.VITE_BACKEND === 'fake') {
    return createFakeBackend([{ username: 'paul', password: 'geheim-123', displayName: 'Paul' }], { storage: window.localStorage })
  }
  return createSupabaseBackend(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
}
