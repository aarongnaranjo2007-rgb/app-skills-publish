import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App.tsx'
import { fullSkill } from '../test/fixtures.ts'
import { loggedAs, mockApi } from '../test/mock-api.ts'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

const created = fullSkill({ slug: 'mi-skill', title: 'Mi skill', status: 'draft', author: { id: 'u-ada', username: 'ada' } })

async function fillNew() {
  await userEvent.type(await screen.findByLabelText('Título'), 'Mi skill')
  await userEvent.type(screen.getByLabelText('Descripción'), 'Una descripción suficientemente larga.')
  await userEvent.type(screen.getByLabelText('Etiquetas'), 'Git{Enter}testing,')
  await userEvent.type(screen.getByLabelText('Contenido (Markdown)'), '# Hola{Enter}{Enter}Contenido de la skill.')
}

const bodyOf = (fetchMock: ReturnType<typeof mockApi>, url: string, method: string) =>
  JSON.parse(fetchMock.mock.calls.find(([u, i]) => u === url && i?.method === method)![1]!.body as string)

describe('EditorPage: nueva Skill', () => {
  it('valida en el cliente sin llamar a la API', async () => {
    const fetchMock = mockApi(loggedAs('ada'))
    renderAt('/new')
    await userEvent.type(await screen.findByLabelText('Título'), 'ab')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(/Entre 3 y 80/)
    expect(screen.getByLabelText('Descripción')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock.mock.calls.filter(([, i]) => i?.method === 'POST')).toHaveLength(0)
  })

  it('muestra la vista previa sanitizada en vivo', async () => {
    mockApi(loggedAs('ada'))
    const { container } = renderAt('/new')
    await userEvent.type(await screen.findByLabelText('Contenido (Markdown)'), '# Vista{Enter}<img src=x onerror=alert(1)>')
    const preview = screen.getByRole('region', { name: 'Vista previa' })
    expect(preview.querySelector('h1')).toHaveTextContent('Vista')
    expect(container.querySelector('[onerror]')).toBeNull()
  })

  it('guarda como borrador (POST) con etiquetas normalizadas y abre la Skill', async () => {
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'POST /api/skills': { status: 201, body: created },
      'GET /api/skills/mi-skill': { body: created },
    })
    renderAt('/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Mi skill' })).toBeInTheDocument()
    expect(bodyOf(fetchMock, '/api/skills', 'POST')).toEqual({
      title: 'Mi skill',
      description: 'Una descripción suficientemente larga.',
      tags: ['git', 'testing'],
      content: '# Hola\n\nContenido de la skill.',
    })
  })

  it('"Guardar y publicar" crea y después publica', async () => {
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'POST /api/skills': { status: 201, body: created },
      'POST /api/skills/mi-skill/publish': { body: { ...created, status: 'published' } },
      'GET /api/skills/mi-skill': { body: { ...created, status: 'published' } },
    })
    renderAt('/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y publicar' }))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/skills/mi-skill/publish', expect.objectContaining({ method: 'POST' })),
    )
    expect(await screen.findByRole('link', { name: /Descargar/ })).toBeInTheDocument()
  })

  it('reparte los errores 400 del servidor por campo', async () => {
    mockApi({
      ...loggedAs('ada'),
      'POST /api/skills': {
        status: 400,
        body: { error: 'Datos inválidos', details: [{ path: ['title'], message: 'Título reservado' }] },
      },
    })
    renderAt('/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    expect(await screen.findByText('Título reservado')).toBeInTheDocument()
  })
})

describe('TagInput', () => {
  it('normaliza, ignora duplicados, rechaza inválidas y permite quitar', async () => {
    mockApi(loggedAs('ada'))
    renderAt('/new')
    const input = await screen.findByLabelText('Etiquetas')
    await userEvent.type(input, 'React{Enter}react{Enter}con espacios{Enter}')

    expect(screen.getAllByRole('button', { name: /Quitar etiqueta/ })).toHaveLength(1)
    expect(input).toHaveAccessibleDescription(/2 a 30 caracteres/)

    await userEvent.click(screen.getByRole('button', { name: 'Quitar etiqueta react' }))
    expect(screen.queryByRole('button', { name: /Quitar etiqueta/ })).not.toBeInTheDocument()
  })

  it('pegar "a,b,c," añade todas (regresión: solo quedaba la última)', async () => {
    mockApi(loggedAs('ada'))
    renderAt('/new')
    await userEvent.click(await screen.findByLabelText('Etiquetas'))
    await userEvent.paste('sql,bases-de-datos,Postgres,')
    expect(screen.getAllByRole('button', { name: /Quitar etiqueta/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Quitar etiqueta sql',
      'Quitar etiqueta bases-de-datos',
      'Quitar etiqueta postgres',
    ])
  })

  it('no admite más de 10 etiquetas', async () => {
    mockApi(loggedAs('ada'))
    renderAt('/new')
    const input = await screen.findByLabelText('Etiquetas')
    for (let i = 0; i < 11; i++) await userEvent.type(input, `tag${i}{Enter}`)
    expect(screen.getAllByRole('button', { name: /Quitar etiqueta/ })).toHaveLength(10)
    expect(input).toBeDisabled()
  })
})

describe('EditorPage: editar', () => {
  it('carga los valores y guarda con PATCH', async () => {
    const skill = { ...created, description: 'Descripción original larga.', tags: ['git'], content: 'Original' }
    const fetchMock = mockApi({
      ...loggedAs('ada'),
      'GET /api/skills/mi-skill': { body: skill },
      'PATCH /api/skills/mi-skill': { body: { ...skill, title: 'Nuevo título' } },
    })
    renderAt('/skills/mi-skill/edit')
    const title = await screen.findByLabelText('Título')
    expect(title).toHaveValue('Mi skill')
    expect(screen.getByLabelText('Contenido (Markdown)')).toHaveValue('Original')

    await userEvent.clear(title)
    await userEvent.type(title, 'Nuevo título')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(bodyOf(fetchMock, '/api/skills/mi-skill', 'PATCH')).toMatchObject({ title: 'Nuevo título', tags: ['git'] }))
  })

  it('una Skill ajena muestra un aviso y redirige al detalle', async () => {
    mockApi({
      ...loggedAs('otro'),
      'GET /api/skills/mi-skill': { body: { ...created, status: 'published' } },
    })
    renderAt('/skills/mi-skill/edit')
    expect(await screen.findByText('Solo el autor puede editar esta Skill')).toHaveAttribute('role', 'status')
    expect(screen.getByRole('heading', { level: 1, name: 'Mi skill' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument()
  })
})
