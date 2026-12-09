import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { SkillSummary } from '../api/types.ts'
import App from '../App.tsx'
import { page, summary } from '../test/fixtures.ts'
import { loggedAs, mockApi } from '../test/mock-api.ts'

const renderMe = () =>
  render(
    <MemoryRouter initialEntries={['/me']}>
      <App />
    </MemoryRouter>,
  )

const row = (title: string) => screen.getByRole('link', { name: title }).closest('li')!

describe('MySkillsPage', () => {
  it('lista mis Skills con su estado, descargas y acciones', async () => {
    mockApi({
      ...loggedAs('ada'),
      'GET /api/users/me/skills': {
        body: page([
          summary({ slug: 'borrador', title: 'Mi borrador', status: 'draft', downloads: 0 }),
          summary({ slug: 'publicada', title: 'Mi publicada', status: 'published', downloads: 7 }),
        ]),
      },
    })
    renderMe()
    await screen.findByRole('link', { name: 'Mi borrador' })

    expect(within(row('Mi borrador')).getByText('Borrador')).toBeInTheDocument()
    expect(within(row('Mi borrador')).getByRole('button', { name: 'Publicar' })).toBeInTheDocument()
    expect(within(row('Mi publicada')).getByText('Publicada')).toBeInTheDocument()
    expect(within(row('Mi publicada')).getByText(/7 descargas/)).toBeInTheDocument()
    expect(within(row('Mi publicada')).getByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/skills/publicada/edit')
  })

  it('publicar actualiza la lista sin recargar la página', async () => {
    let items: SkillSummary[] = [summary({ slug: 'borrador', title: 'Mi borrador', status: 'draft' })]
    mockApi({
      ...loggedAs('ada'),
      'GET /api/users/me/skills': () => ({ body: page(items) }),
      'POST /api/skills/borrador/publish': () => {
        items = [{ ...items[0], status: 'published' }]
        return { body: items[0] }
      },
    })
    renderMe()
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('button', { name: 'Despublicar' })).toBeInTheDocument()
    expect(within(row('Mi borrador')).getByText('Publicada')).toBeInTheDocument()
  })

  it('borrar pide confirmación y quita la Skill de la lista', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    let items: SkillSummary[] = [summary({ slug: 'a', title: 'Skill A' }), summary({ slug: 'b', title: 'Skill B' })]
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'GET /api/users/me/skills': () => ({ body: page(items) }),
      'DELETE /api/skills/a': () => {
        items = items.filter((s) => s.slug !== 'a')
        return { status: 204 }
      },
    })
    renderMe()
    await screen.findByRole('link', { name: 'Skill A' })
    await userEvent.click(within(row('Skill A')).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(screen.queryByRole('link', { name: 'Skill A' })).not.toBeInTheDocument())
    expect(screen.getByRole('link', { name: 'Skill B' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/skills/a', expect.objectContaining({ method: 'DELETE' }))
  })

  it('muestra el error si no se puede publicar (422)', async () => {
    mockApi({
      ...loggedAs('ada'),
      'GET /api/users/me/skills': { body: page([summary({ slug: 'vacia', title: 'Vacía', status: 'draft' })]) },
      'POST /api/skills/vacia/publish': { status: 422, body: { error: 'No se puede publicar: contenido corto' } },
    })
    renderMe()
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede publicar')
  })

  it('estado vacío con enlace para crear la primera Skill', async () => {
    mockApi({ ...loggedAs('ada'), 'GET /api/users/me/skills': { body: page([]) } })
    renderMe()
    expect(await screen.findByRole('link', { name: 'Crear mi primera Skill' })).toHaveAttribute('href', '/new')
  })
})
