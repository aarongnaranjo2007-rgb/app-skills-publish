import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App.tsx'
import { anonymous, mockApi } from '../test/mock-api.ts'

const emptyList = { 'GET /api/skills': { body: { items: [], page: 1, limit: 12, total: 0, totalPages: 0 } } }

function renderLogin(entry: string | { pathname: string; state: unknown } = '/login') {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <App />
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  it('valida en el cliente y no llama a la API si hay errores', async () => {
    const fetchMock = mockApi(anonymous)
    renderLogin()
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }))

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Introduce un email válido')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).toHaveBeenCalledTimes(1) // solo /auth/me
  })

  it('tras entrar vuelve a la página de la que venía y actualiza la cabecera', async () => {
    const fetchMock = mockApi({
      ...anonymous,
      'POST /api/auth/login': { body: { id: 'u1', username: 'ada', email: 'ada@example.com' } },
      'GET /api/users/me/skills': { body: { items: [], page: 1, limit: 12, total: 0, totalPages: 0 } },
    })
    renderLogin('/me')
    await userEvent.type(await screen.findByLabelText('Email'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta-123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Mis Skills' })).toBeInTheDocument()
    expect(screen.getByText('ada')).toBeInTheDocument()
    const body = JSON.parse(fetchMock.mock.calls.find(([u]) => u === '/api/auth/login')![1]!.body as string)
    expect(body).toEqual({ email: 'ada@example.com', password: 'secreta-123' })
  })

  it('muestra el error del servidor (401) como alerta', async () => {
    mockApi({ ...anonymous, 'POST /api/auth/login': { status: 401, body: { error: 'Email o contraseña incorrectos' } } })
    renderLogin()
    await userEvent.type(await screen.findByLabelText('Email'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos')
  })

  it('si ya hay sesión redirige al inicio', async () => {
    mockApi({ 'GET /api/auth/me': { body: { id: 'u1', username: 'ada', email: 'a@b.com' } }, ...emptyList })
    renderLogin()
    expect(await screen.findByRole('heading', { name: 'Skills Hub' })).toBeInTheDocument()
  })
})
