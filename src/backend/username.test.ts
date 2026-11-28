import { describe, expect, it } from 'vitest'
import { authEmailFor, normaliseUsername, usernameFromAuthEmail } from './username.ts'

describe('username ↔ hidden auth identity', () => {
  it('maps a username to the hidden learners.invalid address', () => {
    expect(authEmailFor('paul')).toBe('paul@learners.invalid')
  })

  it('ignores case and surrounding spaces, so "  Paul " logs in as paul', () => {
    expect(authEmailFor('  Paul ')).toBe('paul@learners.invalid')
  })

  it('maps the hidden address back to the username', () => {
    expect(usernameFromAuthEmail('anna@learners.invalid')).toBe('anna')
  })

  it.each(['', '   ', 'paul@x.de', 'pa ul', 'pául'])('rejects %j as a username', (input) => {
    expect(normaliseUsername(input)).toBeNull()
  })

  it('accepts lowercase letters, digits, dot, dash and underscore', () => {
    expect(normaliseUsername('max_1.b-2')).toBe('max_1.b-2')
  })
})
