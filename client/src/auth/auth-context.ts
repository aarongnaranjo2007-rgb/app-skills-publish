import { createContext, useContext } from 'react'
import type { User } from '../api/types.ts'

export interface RegisterData {
  username: string
  email: string
  password: string
}

export interface AuthState {
  /** undefined mientras se comprueba la sesión; null si no hay sesión. */
  user: User | null | undefined
  login: (email: string, password: string) => Promise<User>
  register: (data: RegisterData) => Promise<User>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
