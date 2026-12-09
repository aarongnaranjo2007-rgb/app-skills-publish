import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App.tsx'
import { anonymous, mockApi } from '../test/mock-api.ts'

const emptyList = { 'GET /api/skills': { body: { items: [], page: 1, limit: 12, total: 0, totalPages: 0 } } }

const renderRegister = () =>
  render(
    <MemoryRouter initialEntries={['/register']}>
      <App />
    </MemoryRouter>,
  )

async function fill(username: string, email: string, password: string) {
  await userEvent.type(await screen.findByLabelText('Nombre de usuario'), username)
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

describe('RegisterPage', () => {
  it('valida las mismas reglas que el servidor', async () => {
    mockApi(anonymous)
    renderRegister()
    await fill('Ada Lovelace', 'no-email', '123')
    expect(screen.getByLabelText('Nombre de usuario')).toHaveAccessibleDescription(/minúsculas/)
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Introduce un email válido')
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(/Mínimo 8 caracteres/)
  })

  it('crea la cuenta, inicia sesión y va al inicio', async () => {
    mockApi({
      ...anonymous,
      ...emptyList,
      'POST /api/auth/register': { status: 201, body: { id: 'u1', username: 'ada', email: 'ada@example.com' } },
    })
    renderRegister()
    await fill('ada', 'ada@example.com', 'password-segura')
    expect(await screen.findByRole('heading', { name: 'Skills Hub' })).toBeInTheDocument()
    expect(screen.getByText('ada')).toBeInTheDocument()
  })

  it('409: muestra el error junto al campo correspondiente', async () => {
    mockApi({ ...anonymous, 'POST /api/auth/register': { status: 409, body: { error: 'Ese email ya está registrado' } } })
    renderRegister()
    await fill('ada', 'ada@example.com', 'password-segura')
    expect(await screen.findByText('Ese email ya está registrado')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Ese email ya está registrado')
  })

  it('400: reparte los details de Zod por campo', async () => {
    mockApi({
      ...anonymous,
      'POST /api/auth/register': {
        status: 400,
        body: { error: 'Datos inválidos', details: [{ path: ['username'], message: 'Nombre reservado' }] },
      },
    })
    renderRegister()
    await fill('admin', 'ada@example.com', 'password-segura')
    expect(await screen.findByText('Nombre reservado')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre de usuario')).toHaveAttribute('aria-invalid', 'true')
  })
})
