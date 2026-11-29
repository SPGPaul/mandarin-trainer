import { useAuth } from '../auth/AuthContext.tsx'
import { useProgress } from '../progress/ProgressContext.tsx'
import { InstallGuide } from './InstallGuide.tsx'

export function SettingsPage() {
  const { learner, signOut } = useAuth()
  const { settings, settingsLoaded, changeSettings } = useProgress()
  return (
    <section>
      <h1 className="text-2xl font-bold">Profil</h1>
      <div className="mt-4 rounded-2xl border border-line bg-card p-4">
        <p className="text-sm text-mute">Angemeldet als</p>
        <p className="text-lg font-bold">{learner?.displayName}</p>
        <p className="text-sm text-mute">Benutzername: {learner?.username}</p>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
        <div className="flex-1">
          <p id="fading-label" className="font-bold">
            Pinyin automatisch ausblenden
          </p>
          <p className="text-sm text-mute">Bei Wörtern, die du gut kannst. Tippe auf die Zeichen, um es zu sehen; das zählt als Hilfe.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.pinyinFading}
          aria-labelledby="fading-label"
          disabled={!settingsLoaded}
          onClick={() => void changeSettings({ pinyinFading: !settings.pinyinFading })}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-40 ${settings.pinyinFading ? 'bg-accent' : 'bg-line'}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-card transition-[left] ${settings.pinyinFading ? 'left-7' : 'left-1'}`} />
        </button>
      </div>
      <InstallGuide />
      <button onClick={() => void signOut()} className="mt-6 w-full rounded-xl border-2 border-line py-3 font-bold">
        Abmelden
      </button>
    </section>
  )
}
