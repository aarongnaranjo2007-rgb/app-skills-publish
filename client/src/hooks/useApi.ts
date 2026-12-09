import { useEffect, useState } from 'react'
import { ApiError, apiFetch } from '../api/client.ts'

export type ApiState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: undefined; error: ApiError }

const LOADING = { status: 'loading' } as const

/** GET a la API que se repite cuando cambia `path` (o `reloadKey`); cancela la petición anterior. `null` = no pedir. */
export function useApi<T>(path: string | null, reloadKey = 0): ApiState<T> {
  const key = path === null ? null : `${path}#${reloadKey}`
  // El resultado se guarda con la clave que lo pidió: si la clave cambia, se considera "cargando" sin setState extra.
  const [result, setResult] = useState<{ key: string; state: ApiState<T> }>()

  useEffect(() => {
    if (path === null || key === null) return
    const ctrl = new AbortController()
    apiFetch<T>(path, { signal: ctrl.signal })
      .then((data) => setResult({ key, state: { status: 'success', data } }))
      .catch((err: unknown) => {
        if (err instanceof ApiError) setResult({ key, state: { status: 'error', error: err } })
      })
    return () => ctrl.abort()
  }, [path, key])

  return result && result.key === key ? result.state : LOADING
}
