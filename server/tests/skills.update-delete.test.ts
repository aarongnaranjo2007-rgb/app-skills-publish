import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill, validSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

useTestDb()
const app = testApp()

let author: Awaited<ReturnType<typeof signUp>>
let other: Awaited<ReturnType<typeof signUp>>
let slug: string
beforeEach(async () => {
  author = await signUp(app)
  other = await signUp(app)
  ;({ slug } = await createSkill(app, author.cookie))
})

const patch = (body: object, cookie?: string, s = slug) => {
  const req = request(app).patch(`/api/skills/${s}`).send(body)
  return cookie ? req.set('Cookie', cookie) : req
}
const del = (cookie?: string, s = slug) => {
  const req = request(app).delete(`/api/skills/${s}`)
  return cookie ? req.set('Cookie', cookie) : req
}

describe('PATCH /api/skills/:slug', () => {
  it('200: el autor actualiza campos parciales y updatedAt avanza', async () => {
    const before = await Skill.findOne({ slug }).lean()
    await new Promise((r) => setTimeout(r, 10))
    const res = await patch({ description: 'Una descripción nueva y suficientemente larga.' }, author.cookie)

    expect(res.status).toBe(200)
    expect(res.body.description).toBe('Una descripción nueva y suficientemente larga.')
    expect(res.body.title).toBe(validSkill.title)
    expect(res.body.tags).toEqual(['code-review', 'security'])
    expect(new Date(res.body.updatedAt).getTime()).toBeGreaterThan(before!.updatedAt.getTime())
  })

  it('cambiar el título no cambia el slug (las URLs no se rompen)', async () => {
    const res = await patch({ title: 'Otro título' }, author.cookie)
    expect(res.body).toMatchObject({ title: 'Otro título', slug })
  })

  it('normaliza y deduplica etiquetas también al editar', async () => {
    const res = await patch({ tags: ['A-B', 'a-b', 'nueva'] }, author.cookie)
    expect(res.body.tags).toEqual(['a-b', 'nueva'])
  })

  it('401 sin sesión', async () => {
    expect((await patch({ title: 'Hackeado' })).status).toBe(401)
  })

  it('403 si es una Skill publicada de otro', async () => {
    await Skill.updateOne({ slug }, { status: 'published' })
    expect((await patch({ title: 'Hackeado' }, other.cookie)).status).toBe(403)
    expect((await Skill.findOne({ slug }).lean())!.title).toBe(validSkill.title)
  })

  it('404 si es un borrador de otro (no se revela que existe)', async () => {
    expect((await patch({ title: 'Hackeado' }, other.cookie)).status).toBe(404)
  })

  it('404 si no existe', async () => {
    expect((await patch({ title: 'Lo que sea' }, author.cookie, 'no-existe')).status).toBe(404)
  })

  it.each([
    ['body vacío', {}],
    ['título corto', { title: 'ab' }],
    ['author', { author: '64b000000000000000000000' }],
    ['status', { status: 'published' }],
    ['downloads', { downloads: 1000 }],
    ['slug', { slug: 'otro' }],
  ])('400: %s', async (_caso, body) => {
    expect((await patch(body, author.cookie)).status).toBe(400)
  })
})

describe('DELETE /api/skills/:slug', () => {
  it('204 y después 404', async () => {
    expect((await del(author.cookie)).status).toBe(204)
    expect((await request(app).get(`/api/skills/${slug}`).set('Cookie', author.cookie)).status).toBe(404)
    expect(await Skill.countDocuments()).toBe(0)
  })

  it('401 sin sesión, 403/404 si no soy el autor', async () => {
    expect((await del()).status).toBe(401)
    expect((await del(other.cookie)).status).toBe(404)
    await Skill.updateOne({ slug }, { status: 'published' })
    expect((await del(other.cookie)).status).toBe(403)
    expect(await Skill.countDocuments()).toBe(1)
  })
})
