import { NavLink, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthContext.tsx'
import type { Backend } from './backend/types.ts'
import { HomePage } from './pages/HomePage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { ReviewPage } from './pages/ReviewPage.tsx'
import { LeaderboardPage } from './pages/LeaderboardPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'

const NAV = [
  { to: '/', label: 'Lernen', icon: '🏠' },
  { to: '/review', label: 'Wiederholen', icon: '🔁' },
  { to: '/leaderboard', label: 'Rangliste', icon: '🏆' },
  { to: '/settings', label: 'Profil', icon: '⚙️' },
]

export function App({ backend }: { backend: Backend }) {
  return (
    <AuthProvider backend={backend}>
      <Gate />
    </AuthProvider>
  )
}

/** Every page needs a logged-in Learner; otherwise the login screen shows, whatever the URL. */
function Gate() {
  const { status, learner } = useAuth()
  if (status === 'loading') return <div className="min-h-dvh bg-bg" aria-busy="true" />
  if (!learner) return <LoginPage />
  return <Shell />
}

function Shell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg text-ink">
      <main className="flex-1 px-4 pt-4 pb-24">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/lesson/:lessonId" element={<LessonPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
      <nav aria-label="Hauptnavigation" className="fixed inset-x-0 bottom-0 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-md justify-around">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center px-3 py-2 text-xs ${isActive ? 'font-bold text-accent' : 'text-mute'}`
                }
              >
                <span aria-hidden className="text-xl">{item.icon}</span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
