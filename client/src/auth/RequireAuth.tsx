import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Spinner } from '../components/Spinner.tsx'
import { useAuth } from './auth-context.ts'

/** Protege una ruta: sin sesión redirige a /login recordando de dónde venía. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user === undefined) return <Spinner />
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}
