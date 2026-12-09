import { describe, expect, it } from 'vitest'
import { mockApi } from '../test/mock-api.ts'
import { ApiError, apiFetch, toQuery } from './client.ts'

describe('apiFetch', () => {
  it('envía la cookie (credentials: include) y el body como JSON', async () => {
    const fetchMock = mockApi({ 'POST /api/skills': { status: 201, body: { id: '1' } } })
    const data = await apiFetch<{ id: string }>('/skills', { method: 'POST', body: { title: 'x' } })

    expect(data).toEqual({ id: '1' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/skills')
    expect(init).toMatchObject({ method: 'POST', credentials: 'include', body: '{"title":"x"}' })
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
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

describe('toQuery', () => {
  it('omite vacíos y codifica valores', () => {
    expect(toQuery({ q: 'c++ & más', tag: '', page: 2, author: undefined })).toBe('?q=c%2B%2B+%26+m%C3%A1s&page=2')
    expect(toQuery({})).toBe('')
  })
})
