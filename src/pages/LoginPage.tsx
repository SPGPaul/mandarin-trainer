import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext.tsx'

const MESSAGES = {
  email: 'Bitte nur den Benutzernamen eingeben, ohne @ und ohne E-Mail-Adresse.',
  invalid: 'Benutzername oder Passwort stimmt nicht.',
  network: 'Keine Verbindung zum Server. Bitte später noch einmal versuchen.',
}

export function LoginPage() {
  const { signIn } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (username.includes('@')) return setError(MESSAGES.email)
    setBusy(true)
    const result = await signIn(username, password)
    if (!result.ok) setError(MESSAGES[result.reason])
    setBusy(false)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <div className="mb-8 text-center">
        <div aria-hidden className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-3xl text-white">旅</div>
        <h1 className="text-2xl font-bold">Anmelden</h1>
        <p className="text-mute">旅途 Lǚtú · Mandarin für unsere Reise</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm text-mute">
          Benutzername
          <input
            className="rounded-xl border border-line bg-card px-3 py-3 text-base text-ink"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-mute">
          Passwort
          <input
            type="password"
            className="rounded-xl border border-line bg-card px-3 py-3 text-base text-ink"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="mt-2 rounded-xl bg-accent py-3 font-bold text-white disabled:opacity-50">
          Anmelden
        </button>
      </form>
    </div>
  )
}
