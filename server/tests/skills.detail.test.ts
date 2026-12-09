import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

useTestDb()
const app = testApp()

let author: Awaited<ReturnType<typeof signUp>>
let other: Awaited<ReturnType<typeof signUp>>
beforeEach(async () => {
  author = await signUp(app)
  other = await signUp(app)
})

const get = (slug: string, cookie?: string) => {
  const req = request(app).get(`/api/skills/${slug}`)
  return cookie ? req.set('Cookie', cookie) : req
}

describe('GET /api/skills/:slug', () => {
  it('200 con una Skill publicada, para cualquiera', async () => {
    const { slug } = await createSkill(app, author.cookie)
    await Skill.updateOne({ slug }, { status: 'published', publishedAt: new Date() })

    const res = await get(slug)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ slug, status: 'published', author: { username: author.username } })
    expect(res.body.content).toContain('# Revisor')
  })

  it('200 con un borrador si lo pide su autor', async () => {
    const { slug } = await createSkill(app, author.cookie)
    const res = await get(slug, author.cookie)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('draft')
  })

  it('404 con un borrador ajeno o sin sesión (no se revela que existe)', async () => {
    const { slug } = await createSkill(app, author.cookie)
    expect((await get(slug, other.cookie)).status).toBe(404)
    expect((await get(slug)).status).toBe(404)
  })

  it('404 si no existe', async () => {
    expect((await get('no-existe')).status).toBe(404)
  })

  it.each(['Mayusculas', 'con_guion_bajo', 'a--b', '-empieza', 'x'.repeat(81)])('400 con slug inválido: %s', async (slug) => {
    expect((await get(slug)).status).toBe(400)
  })

  it('una cookie inválida se trata como visitante (no 401)', async () => {
    const { slug } = await createSkill(app, author.cookie)
    await Skill.updateOne({ slug }, { status: 'published' })
    expect((await get(slug, 'session=basura')).status).toBe(200)
  })
})
