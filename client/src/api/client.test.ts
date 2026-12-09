import { describe, expect, it } from 'vitest'
import { mockApi } from '../test/mock-api.ts'
import { ApiError, apiFetch, toQuery } from './client.ts'

describe('apiFetch', () => {
  it('envía la cookie (credentials: include) y el body como JSON', async () => {
    const fetchMock = mockApi({ 'POST /api/skills': { status: 201, body: { id: '1' } } })
    const data = await apiFetch<{ id: string }>('/skills', { method: 'POST', body: { title: 'x' } })

    expect(data).toEqual({ id: '1' })
    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toBe('/api/skills')
    expect(init).toMatchObject({ method: 'POST', credentials: 'include', body: '{"title":"x"}' })
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json', 'X-CSRF-Token': 'test-csrf' })
  })

  it('los GET no llevan Content-Type ni body', async () => {
    const fetchMock = mockApi({ 'GET /api/health': { body: { status: 'ok' } } })
    await apiFetch('/health')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET', headers: undefined, body: undefined })
  })

  it('204 devuelve undefined', async () => {
    mockApi({ 'POST /api/auth/logout': { status: 204 } })
    await expect(apiFetch('/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })

  it('convierte las respuestas de error en ApiError con status, mensaje y errores por campo', async () => {
    mockApi({
      'POST /api/auth/register': {
        status: 400,
        body: {
          error: 'Datos inválidos',
          details: [
            { path: ['email'], message: 'Email no válido' },
            { path: ['email'], message: 'Otro' },
            { path: ['password'], message: 'Mínimo 8 caracteres' },
          ],
        },
      },
    })
    const err = await apiFetch('/auth/register', { method: 'POST', body: {} }).catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 400, message: 'Datos inválidos' })
    expect((err as ApiError).fieldErrors()).toEqual({ email: 'Email no válido', password: 'Mínimo 8 caracteres' })
  })

  it('un fallo de red se convierte en ApiError con status 0', async () => {
    const { vi } = await import('vitest')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(apiFetch('/health')).rejects.toMatchObject({ status: 0 })
  })
})

describe('token CSRF', () => {
  const urls = (fetchMock: ReturnType<typeof mockApi>) =>
    fetchMock.mock.calls.map(([u, init]) => `${init?.method ?? 'GET'} ${String(u)}`)

  it('pide el token una vez y lo reutiliza en las siguientes escrituras', async () => {
    const fetchMock = mockApi({ 'POST /api/skills': { status: 201, body: {} }, 'DELETE /api/skills/a': { status: 204 } })
    await apiFetch('/skills', { method: 'POST', body: {} })
    await apiFetch('/skills/a', { method: 'DELETE' })

    expect(urls(fetchMock)).toEqual(['GET /api/csrf-token', 'POST /api/skills', 'DELETE /api/skills/a'])
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual({ 'X-CSRF-Token': 'test-csrf' })
  })

  it('las lecturas no piden token', async () => {
    const fetchMock = mockApi({ 'GET /api/skills': { body: {} } })
    await apiFetch('/skills')
    expect(urls(fetchMock)).toEqual(['GET /api/skills'])
  })

  it('si el servidor responde CSRF_INVALID, pide otro token y reintenta una vez', async () => {
    let n = 0
    const fetchMock = mockApi({
      'GET /api/csrf-token': () => ({ body: { token: `t${++n}` } }),
      'POST /api/skills': ({ headers }) =>
        (headers as Record<string, string>)['X-CSRF-Token'] === 't2'
          ? { status: 201, body: { ok: true } }
          : { status: 403, body: { error: 'Token CSRF inválido', code: 'CSRF_INVALID' } },
    })
    await expect(apiFetch('/skills', { method: 'POST', body: {} })).resolves.toEqual({ ok: true })
    expect(urls(fetchMock)).toEqual(['GET /api/csrf-token', 'POST /api/skills', 'GET /api/csrf-token', 'POST /api/skills'])
  })

  it('no reintenta en bucle: un segundo CSRF_INVALID se propaga', async () => {
    const fetchMock = mockApi({
      'POST /api/skills': { status: 403, body: { error: 'Token CSRF inválido', code: 'CSRF_INVALID' } },
    })
    await expect(apiFetch('/skills', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 403, code: 'CSRF_INVALID' })
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('un 403 normal (no CSRF) no se reintenta', async () => {
    const fetchMock = mockApi({ 'DELETE /api/skills/a': { status: 403, body: { error: 'No eres el autor' } } })
    await expect(apiFetch('/skills/a', { method: 'DELETE' })).rejects.toMatchObject({ status: 403 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('toQuery', () => {
  it('omite vacíos y codifica valores', () => {
    expect(toQuery({ q: 'c++ & más', tag: '', page: 2, author: undefined })).toBe('?q=c%2B%2B+%26+m%C3%A1s&page=2')
    expect(toQuery({})).toBe('')
  })
})
