/** Learners only ever see a username; Supabase Auth needs an email, so we derive a hidden one. */
const DOMAIN = 'learners.invalid'
const VALID = /^[a-z0-9._-]+$/

export function normaliseUsername(input: string): string | null {
  const u = input.trim().toLowerCase()
  return u && VALID.test(u) ? u : null
}

export function authEmailFor(username: string): string {
  const u = normaliseUsername(username)
  if (!u) throw new Error(`Invalid username: ${JSON.stringify(username)}`)
  return `${u}@${DOMAIN}`
}

export function usernameFromAuthEmail(email: string): string {
  return email.split('@')[0]
}
