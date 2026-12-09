import { vi } from 'vitest'

export interface MockResponse {
  status?: number
  body?: unknown
}
type Handler = MockResponse | ((init: RequestInit & { url: string }) => MockResponse)

/**
 * Sustituye fetch por un falso que responde según "MÉTODO /ruta" (sin la query).
 * `GET /api/csrf-token` responde un token por defecto. Lo demás no definido responde 404. Devuelve el mock para inspeccionar las llamadas.
 */
export function mockApi(routes: Record<string, Handler>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input)
    const key = `${init.method ?? 'GET'} ${url.split('?')[0]}`
    const handler = routes[key] ?? (key === 'GET /api/csrf-token' ? { body: { token: 'test-csrf' } } : undefined)
    const { status = 200, body } = typeof handler === 'function' ? handler({ ...init, url }) : (handler ?? { status: 404, body: { error: 'Not found' } })
    return new Response(status === 204 ? null : JSON.stringify(body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const anonymous = { 'GET /api/auth/me': { status: 401, body: { error: 'Necesitas iniciar sesión' } } }
export const loggedAs = (username = 'ada') => ({
  'GET /api/auth/me': { body: { id: `u-${username}`, username, email: `${username}@example.com` } },
})
