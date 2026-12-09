import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App.tsx'
import { anonymous, loggedAs, mockApi } from './test/mock-api.ts'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

describe('App', () => {
  it('sin sesión la cabecera ofrece entrar y registrarse', async () => {
    mockApi({ ...anonymous, 'GET /api/skills': { body: { items: [], page: 1, limit: 12, total: 0, totalPages: 0 } } })
    renderAt('/')
    expect(await screen.findByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Registrarse' })).toHaveAttribute('href', '/register')
    expect(screen.queryByRole('link', { name: 'Mis Skills' })).not.toBeInTheDocument()
  })

  it('con sesión muestra el usuario, los enlaces privados y permite salir', async () => {
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'POST /api/auth/logout': { status: 204 },
      'GET /api/skills': { body: { items: [], page: 1, limit: 12, total: 0, totalPages: 0 } },
    })
    renderAt('/')
    expect(await screen.findByText('ada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nueva Skill' })).toHaveAttribute('href', '/new')
    expect(screen.getByRole('link', { name: 'Mis Skills' })).toHaveAttribute('href', '/me')

    await userEvent.click(screen.getByRole('button', { name: 'Salir' }))
    expect(await screen.findByRole('link', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ method: 'POST' }))
  })

  it.each(['/new', '/me', '/skills/mi-skill/edit'])('la ruta privada %s redirige a /login sin sesión', async (path) => {
    mockApi(anonymous)
    renderAt(path)
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('una ruta desconocida muestra la página 404', async () => {
    mockApi(anonymous)
    renderAt('/no/existe')
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })
})
