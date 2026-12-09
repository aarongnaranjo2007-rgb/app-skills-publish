import type { FieldIssue } from './types.ts'

export class ApiError extends Error {
  readonly status: number
  readonly details: FieldIssue[]

  constructor(status: number, message: string, details: FieldIssue[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }

  /** Errores de validación agrupados por campo: `{ email: 'Email no válido' }`. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {}
    for (const issue of this.details) {
      const field = String(issue.path[0] ?? '')
      if (field && !(field in out)) out[field] = issue.message
    }
    return out
  }
}

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/** fetch a `/api` con la cookie de sesión. Lanza ApiError si la respuesta no es 2xx. */
export async function apiFetch<T>(path: string, { method = 'GET', body, signal }: FetchOptions = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'No se pudo conectar con el servidor')
  }

  if (res.status === 204) return undefined as T
  const data = (await res.json().catch(() => null)) as { error?: string; details?: FieldIssue[] } | null
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Error ${res.status}`, data?.details)
  return data as T
}

/** Construye `?a=1&b=2` omitiendo valores vacíos. */
export function toQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}
