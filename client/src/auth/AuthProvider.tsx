import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, apiFetch, resetCsrfToken } from '../api/client.ts'
import type { User } from '../api/types.ts'
import { AuthContext, type AuthState, type RegisterData } from './auth-context.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    const ctrl = new AbortController()
    apiFetch<User>('/auth/me', { signal: ctrl.signal })
      .then(setUser)
      .catch((err: unknown) => {
        if (err instanceof ApiError) setUser(null)
      })
    return () => ctrl.abort()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const u = await apiFetch<User>('/auth/login', { method: 'POST', body: { email, password } })
    resetCsrfToken() // el token va ligado a la sesión: la siguiente escritura pide otro
    setUser(u)
    return u
  }, [])

  const register = useCallback(async (data: RegisterData) => {
    const u = await apiFetch<User>('/auth/register', { method: 'POST', body: data })
    resetCsrfToken()
    setUser(u)
    return u
  }, [])

  const logout = useCallback(async () => {
    await apiFetch('/auth/logout', { method: 'POST' })
    resetCsrfToken()
    setUser(null)
  }, [])

  const value = useMemo<AuthState>(() => ({ user, login, register, logout }), [user, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
