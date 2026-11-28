import { useAuth } from '../auth/AuthContext.tsx'

export function SettingsPage() {
  const { learner, signOut } = useAuth()
  return (
    <section>
      <h1 className="text-2xl font-bold">Profil</h1>
      <div className="mt-4 rounded-2xl border border-line bg-card p-4">
        <p className="text-sm text-mute">Angemeldet als</p>
        <p className="text-lg font-bold">{learner?.displayName}</p>
        <p className="text-sm text-mute">Benutzername: {learner?.username}</p>
      </div>
      <button onClick={() => void signOut()} className="mt-6 w-full rounded-xl border-2 border-line py-3 font-bold">
        Abmelden
      </button>
    </section>
  )
}
