import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App.tsx'
import { page, summary } from '../test/fixtures.ts'
import { anonymous, mockApi } from '../test/mock-api.ts'

const renderHome = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

const listCalls = (fetchMock: ReturnType<typeof mockApi>) =>
  fetchMock.mock.calls.map(([u]) => String(u)).filter((u) => u.startsWith('/api/skills'))

describe('HomePage (Explorar)', () => {
  it('muestra tarjetas con título enlazado, descripción, etiquetas, autor y descargas', async () => {
    mockApi({
      ...anonymous,
      'GET /api/skills': {
        body: page([summary({ slug: 'revisor', title: 'Revisor de PRs', tags: ['review', 'git'], downloads: 42 })]),
      },
    })
    renderHome()
    const card = (await screen.findByRole('heading', { name: 'Revisor de PRs' })).closest('article')!
    expect(within(card).getByRole('link', { name: 'Revisor de PRs' })).toHaveAttribute('href', '/skills/revisor')
    expect(within(card).getByText('Una descripción de prueba.')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: '#review' })).toBeInTheDocument()
    expect(within(card).getByText(/ada/)).toBeInTheDocument()
    expect(within(card).getByText(/42 descargas/)).toBeInTheDocument()
  })

  it('la búsqueda espera 300 ms y se refleja en la petición (y en la URL)', async () => {
    const fetchMock = mockApi({ ...anonymous, 'GET /api/skills': { body: page([]) } })
    renderHome()
    await screen.findByText(/No hay Skills que coincidan/)

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar Skills' }), 'revisor')
    await waitFor(() => expect(listCalls(fetchMock)).toContain('/api/skills?q=revisor&sort=recent&page=1'))
    // con debounce no se lanza una petición por tecla
    expect(listCalls(fetchMock).filter((u) => u.includes('q=r'))).toHaveLength(1)
  })

  it('lee los filtros de la URL y pagina', async () => {
    const fetchMock = mockApi({
      ...anonymous,
      'GET /api/skills': { body: page([summary()], { page: 2, total: 30, totalPages: 3 }) },
    })
    renderHome('/?tag=git&sort=downloads&page=2')
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument()
    expect(listCalls(fetchMock)).toContain('/api/skills?tag=git&sort=downloads&page=2')
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('downloads')

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(listCalls(fetchMock)).toContain('/api/skills?tag=git&sort=downloads&page=3'))
  })

  it('clic en una etiqueta filtra por ella y se puede quitar el filtro', async () => {
    const fetchMock = mockApi({ ...anonymous, 'GET /api/skills': { body: page([summary({ tags: ['testing'] })]) } })
    renderHome()
    await userEvent.click(await screen.findByRole('button', { name: '#testing' }))
    await waitFor(() => expect(listCalls(fetchMock)).toContain('/api/skills?tag=testing&sort=recent&page=1'))

    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtro testing' }))
    await waitFor(() => expect(listCalls(fetchMock).at(-1)).toBe('/api/skills?sort=recent&page=1'))
  })

  it('estado vacío y estado de error', async () => {
    mockApi({ ...anonymous, 'GET /api/skills': { status: 500, body: { error: 'Error interno' } } })
    renderHome()
    expect(await screen.findByRole('alert')).toHaveTextContent('Error interno')
  })
})
