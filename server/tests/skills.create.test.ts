import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { validSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

useTestDb()
const app = testApp()


let cookie: string
let userId: string
beforeEach(async () => {
  ;({ cookie, id: userId } = await signUp(app))
})

const create = (body: object, c = cookie) => request(app).post('/api/skills').set('Cookie', c).send(body)

describe('POST /api/skills', () => {
  it('201: crea un borrador con autor, slug y etiquetas normalizadas', async () => {
    const res = await create(validSkill)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      id: expect.any(String),
      slug: 'revisor-de-prs',
      title: 'Revisor de PRs',
      status: 'draft',
      downloads: 0,
      tags: ['code-review', 'security'],
      author: { id: userId, username: expect.any(String) },
      publishedAt: null,
    })
    expect(res.body.content).toBe(validSkill.content)
  })

  it('genera slugs distintos para títulos repetidos', async () => {
    const a = await create(validSkill)
    const b = await create(validSkill)
    const c = await create(validSkill)
    expect([a.body.slug, b.body.slug, c.body.slug]).toEqual(['revisor-de-prs', 'revisor-de-prs-2', 'revisor-de-prs-3'])
  })

  it('las etiquetas son opcionales', async () => {
    const { tags: _t, ...sinTags } = validSkill
    const res = await create(sinTags)
    expect(res.status).toBe(201)
    expect(res.body.tags).toEqual([])
  })

  it('401 sin sesión', async () => {
    const res = await request(app).post('/api/skills').send(validSkill)
    expect(res.status).toBe(401)
    expect(await Skill.countDocuments()).toBe(0)
  })

  it.each([
    ['título corto', { title: 'ab' }],
    ['título largo', { title: 'x'.repeat(81) }],
    ['descripción corta', { description: 'corta' }],
    ['descripción larga', { description: 'x'.repeat(281) }],
    ['contenido de más de 50 000', { content: 'x'.repeat(50_001) }],
    ['más de 10 etiquetas', { tags: Array.from({ length: 11 }, (_, i) => `tag${i}`) }],
    ['etiqueta inválida', { tags: ['con espacios'] }],
    ['etiqueta de 1 carácter', { tags: ['a'] }],
    ['título no string', { title: 123 }],
  ])('400: %s', async (_caso, override) => {
    const res = await create({ ...validSkill, ...override })
    expect(res.status).toBe(400)
    expect(res.body.details).toBeInstanceOf(Array)
  })

  it.each([
    ['author', { author: '64b000000000000000000000' }],
    ['status', { status: 'published' }],
    ['downloads', { downloads: 9999 }],
    ['slug', { slug: 'mi-slug' }],
  ])('400: no se puede fijar %s desde el body', async (_campo, override) => {
    const res = await create({ ...validSkill, ...override })
    expect(res.status).toBe(400)
  })
})
