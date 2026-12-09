import type { FieldIssue } from './types.ts'

export class ApiError extends Error {
  readonly status: number
  readonly details: FieldIssue[]
  /** Código de error de la API, si lo hay (p. ej. `CSRF_INVALID`). */
  readonly code?: string

  constructor(status: number, message: string, details: FieldIssue[] = [], code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.code = code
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

const UNSAFE = new Set(['POST', 'PATCH', 'DELETE'])
const CSRF_INVALID = 'CSRF_INVALID'

/** Token CSRF en memoria (nunca en localStorage). Se pide al servidor antes de la primera escritura. */
let csrfToken: Promise<string> | null = null

function getCsrfToken(): Promise<string> {
  csrfToken ??= request<{ token: string }>('/csrf-token', 'GET').then(
    (r) => r.token,
    (err: unknown) => {
      csrfToken = null
      throw err
    },
  )
  return csrfToken
}

/** Olvida el token: el servidor lo liga a la sesión, así que tras login/logout hay que pedir otro. */
export function resetCsrfToken() {
  csrfToken = null
}

async function request<T>(
  path: string,
  method: string,
  body?: unknown,
  signal?: AbortSignal,
  csrf?: string,
): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (csrf) headers['X-CSRF-Token'] = csrf

  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: Object.keys(headers).length ? headers : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'No se pudo conectar con el servidor')
  }

  if (res.status === 204) return undefined as T
  const data = (await res.json().catch(() => null)) as {
    error?: string
    code?: string
    details?: FieldIssue[]
  } | null
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Error ${res.status}`, data?.details, data?.code)
  return data as T
}

/**
 * fetch a `/api` con la cookie de sesión. Lanza ApiError si la respuesta no es 2xx.
 * Las escrituras llevan el token CSRF; si el servidor lo rechaza (caducado o de otra sesión),
 * pide uno nuevo y reintenta una sola vez.
 */
export async function apiFetch<T>(path: string, { method = 'GET', body, signal }: FetchOptions = {}): Promise<T> {
  if (!UNSAFE.has(method)) return request<T>(path, method, body, signal)

  try {
    return await request<T>(path, method, body, signal, await getCsrfToken())
  } catch (err) {
    if (!(err instanceof ApiError) || err.code !== CSRF_INVALID) throw err
    resetCsrfToken()
    return request<T>(path, method, body, signal, await getCsrfToken())
  }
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
