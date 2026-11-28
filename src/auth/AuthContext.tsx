import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Backend, Learner, SignInResult } from '../backend/types.ts'

interface AuthState {
  status: 'loading' | 'ready'
  learner: Learner | null
  signIn(username: string, password: string): Promise<SignInResult>
  signOut(): Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [learner, setLearner] = useState<Learner | null>(null)

  useEffect(() => {
    let active = true
    backend.currentLearner().then((l) => {
      if (!active) return
      setLearner(l)
      setStatus('ready')
    })
    return () => {
      active = false
    }
  }, [backend])

  const signIn = useCallback(
    async (username: string, password: string) => {
      const result = await backend.signIn(username, password)
      if (result.ok) setLearner(result.learner)
      return result
    },
    [backend],
  )

  const signOut = useCallback(async () => {
    await backend.signOut()
    setLearner(null)
  }, [backend])

  return <AuthContext.Provider value={{ status, learner, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
