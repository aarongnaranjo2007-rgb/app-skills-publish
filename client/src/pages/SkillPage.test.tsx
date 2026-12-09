import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../App.tsx'
import { fullSkill, page } from '../test/fixtures.ts'
import { anonymous, loggedAs, mockApi } from '../test/mock-api.ts'

const renderSkill = (slug = 'revisor') =>
  render(
    <MemoryRouter initialEntries={[`/skills/${slug}`]}>
      <App />
    </MemoryRouter>,
  )

const malicious = fullSkill({
  slug: 'revisor',
  title: 'Revisor de PRs',
  author: { id: 'u-ada', username: 'ada' },
  content: '# Hola\n\n<img src=x onerror="alert(1)">\n\n<script>alert(2)</script>\n\n[pulsa](javascript:alert(3))',
})

describe('SkillPage', () => {
  it('muestra la Skill con el Markdown sanitizado', async () => {
    mockApi({ ...anonymous, 'GET /api/skills/revisor': { body: malicious } })
    const { container } = renderSkill()

    expect(await screen.findByRole('heading', { level: 1, name: 'Revisor de PRs' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Hola' })).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
    expect(screen.getByText('pulsa').closest('a')?.getAttribute('href') ?? '').not.toMatch(/javascript/i)
  })

  it('el botón Descargar apunta al endpoint de descarga', async () => {
    mockApi({ ...anonymous, 'GET /api/skills/revisor': { body: malicious } })
    renderSkill()
    expect(await screen.findByRole('link', { name: /Descargar/ })).toHaveAttribute('href', '/api/skills/revisor/download')
  })

  it('un visitante no ve las acciones de autor', async () => {
    mockApi({ ...loggedAs('otro'), 'GET /api/skills/revisor': { body: malicious } })
    renderSkill()
    await screen.findByRole('heading', { level: 1, name: 'Revisor de PRs' })
    expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument()
  })

  it('el autor puede despublicar y la página se actualiza', async () => {
    let status: 'published' | 'draft' = 'published'
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'GET /api/skills/revisor': () => ({ body: { ...malicious, status } }),
      'POST /api/skills/revisor/unpublish': () => {
        status = 'draft'
        return { body: { ...malicious, status } }
      },
    })
    renderSkill()
    expect(await screen.findByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/skills/revisor/edit')

    await userEvent.click(screen.getByRole('button', { name: 'Despublicar' }))
    expect(await screen.findByRole('button', { name: 'Publicar' })).toBeInTheDocument()
    expect(screen.getByText('Borrador')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Descargar/ })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/skills/revisor/unpublish', expect.objectContaining({ method: 'POST' }))
  })

  it('muestra el error al publicar (422)', async () => {
    mockApi({
      ...loggedAs('ada'),
      'GET /api/skills/revisor': { body: { ...malicious, status: 'draft' } },
      'POST /api/skills/revisor/publish': { status: 422, body: { error: 'No se puede publicar: contenido corto' } },
    })
    renderSkill()
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede publicar')
  })

  it('borrar pide confirmación y lleva a Mis Skills', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'GET /api/skills/revisor': { body: malicious },
      'DELETE /api/skills/revisor': { status: 204 },
      'GET /api/users/me/skills': { body: page([]) },
    })
    renderSkill()
    const del = await screen.findByRole('button', { name: 'Borrar' })

    await userEvent.click(del)
    expect(fetchMock).not.toHaveBeenCalledWith('/api/skills/revisor', expect.objectContaining({ method: 'DELETE' }))

    await userEvent.click(del)
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/skills/revisor', expect.objectContaining({ method: 'DELETE' })),
    )
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(await screen.findByRole('heading', { name: 'Mis Skills' })).toBeInTheDocument()
  })

  it('404 → mensaje de Skill no encontrada', async () => {
    mockApi({ ...anonymous, 'GET /api/skills/no-existe': { status: 404, body: { error: 'Skill no encontrada' } } })
    renderSkill('no-existe')
    expect(await screen.findByRole('heading', { name: 'Skill no encontrada' })).toBeInTheDocument()
  })
})
