// Whether the Learner has seen the one-time third-tone sandhi hint, kept per device.
// Storage can be missing or blocked (private mode); then the hint may show again, which is harmless.
const SEEN = 'hint.third-tone-sandhi'

/** True once the Learner has moved on from a step that showed the hint. */
export function sandhiHintSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) !== null
  } catch {
    return false
  }
}

/** Call when the Learner moves on from the step that showed the hint, so it never shows again. */
export function markSandhiHintSeen() {
  try {
    localStorage.setItem(SEEN, '1')
  } catch {
    // Storage blocked: the hint may come back.
  }
}
