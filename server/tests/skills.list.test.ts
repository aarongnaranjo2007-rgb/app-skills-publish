import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill, publishSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

// Datos compartidos por todo el archivo: no se limpian entre tests de este describe.
useTestDb({ cleanEachTest: false })
const app = testApp()

const list = (query: Record<string, string | number> = {}) => request(app).get('/api/skills').query(query)

beforeAll(async () => {
  const ada = await signUp(app, 'ada')
  const linus = await signUp(app, 'linus')
  await publishSkill(app, ada.cookie, { title: 'Revisor de PRs', tags: ['review', 'git'] })
  await publishSkill(app, ada.cookie, { title: 'Generador de tests', description: 'Escribe tests unitarios con Vitest.', tags: ['testing'] })
  await publishSkill(app, linus.cookie, { title: 'Kernel helper', description: 'Ayuda con parches del kernel (C++).', tags: ['cpp', 'git'] })
  await createSkill(app, linus.cookie, { title: 'Borrador secreto', tags: ['git'] })
  for (let i = 1; i <= 13; i++) {
    await publishSkill(app, linus.cookie, { title: `Relleno ${i}`, description: 'Skill de relleno para paginar.', tags: ['relleno'] })
  }
  await Skill.updateOne({ title: 'Kernel helper' }, { downloads: 500 })
  await Skill.updateOne({ title: 'Revisor de PRs' }, { downloads: 50 })
})

describe('GET /api/skills', () => {
  it('lista solo publicadas, 12 por página, sin content, con metadatos de paginación', async () => {
    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ page: 1, limit: 12, total: 16, totalPages: 2 })
    expect(res.body.items).toHaveLength(12)
    expect(res.body.items[0]).not.toHaveProperty('content')
    expect(res.body.items[0]).toHaveProperty('author.username')
    expect(res.body.items.map((s: { title: string }) => s.title)).not.toContain('Borrador secreto')
  })

  it('ordena por recientes por defecto y por descargas con sort=downloads', async () => {
    const recent = await list()
    expect(recent.body.items[0].title).toBe('Relleno 13')
    const popular = await list({ sort: 'downloads' })
    expect(popular.body.items.slice(0, 2).map((s: { title: string }) => s.title)).toEqual(['Kernel helper', 'Revisor de PRs'])
  })

  it('pagina con page y limit', async () => {
    const res = await list({ page: 2, limit: 12 })
    expect(res.body.items).toHaveLength(4)
    const all = await list({ limit: 50 })
    expect(all.body.items).toHaveLength(16)
  })

  it('q busca en título, descripción y etiquetas, sin distinguir mayúsculas', async () => {
    expect((await list({ q: 'revisor' })).body.items.map((s: { title: string }) => s.title)).toEqual(['Revisor de PRs'])
    expect((await list({ q: 'VITEST' })).body.total).toBe(1)
    expect((await list({ q: 'testing' })).body.total).toBe(1)
  })

  it('q se trata como texto literal, no como regex', async () => {
    expect((await list({ q: 'C++' })).body.total).toBe(1)
    expect((await list({ q: '.*' })).body.total).toBe(0)
  })

  it('filtra por etiqueta y por autor, y se combinan', async () => {
    expect((await list({ tag: 'git' })).body.total).toBe(2)
    expect((await list({ author: 'ada' })).body.total).toBe(2)
    expect((await list({ tag: 'git', author: 'linus' })).body.items.map((s: { title: string }) => s.title)).toEqual([
      'Kernel helper',
    ])
    expect((await list({ author: 'nadie' })).body).toMatchObject({ total: 0, items: [], totalPages: 0 })
  })

  it.each([
    ['page 0', { page: 0 }],
    ['limit 51', { limit: 51 }],
    ['sort desconocido', { sort: 'random' }],
    ['parámetro desconocido', { foo: 'bar' }],
    ['q demasiado larga', { q: 'x'.repeat(101) }],
  ])('400: %s', async (_caso, query) => {
    expect((await list(query)).status).toBe(400)
  })

  it('400 ante inyección de operadores en la query', async () => {
    expect((await request(app).get('/api/skills?q[$ne]=x')).status).toBe(400)
    expect((await request(app).get('/api/skills?tag[$gt]=')).status).toBe(400)
    expect((await request(app).get('/api/skills?author[$regex]=.*')).status).toBe(400)
  })
})
