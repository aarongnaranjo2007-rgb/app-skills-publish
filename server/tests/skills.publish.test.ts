import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill } from './helpers/skills.ts'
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

const action = (verb: 'publish' | 'unpublish', cookie?: string, s = slug) => {
  const req = request(app).post(`/api/skills/${s}/${verb}`)
  return cookie ? req.set('Cookie', cookie) : req
}

describe('POST /api/skills/:slug/publish', () => {
  it('200: pasa a published, fija publishedAt y es visible para todos', async () => {
    const res = await action('publish', author.cookie)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('published')
    expect(new Date(res.body.publishedAt).getTime()).toBeLessThanOrEqual(Date.now())
    expect((await request(app).get(`/api/skills/${slug}`)).status).toBe(200)
  })

  it('es idempotente: publicar dos veces no cambia publishedAt', async () => {
    const first = await action('publish', author.cookie)
    const second = await action('publish', author.cookie)
    expect(second.status).toBe(200)
    expect(second.body.publishedAt).toBe(first.body.publishedAt)
  })

  it('422 si el contenido tiene menos de 20 caracteres', async () => {
    const { slug: corta } = await createSkill(app, author.cookie, { title: 'Corta', content: 'muy corto' })
    const res = await action('publish', author.cookie, corta)
    expect(res.status).toBe(422)
    expect(res.body.error).toMatch(/contenido/i)
  })

  it('401 sin sesión y 404 si es un borrador de otro', async () => {
    expect((await action('publish')).status).toBe(401)
    expect((await action('publish', other.cookie)).status).toBe(404)
  })
})

describe('POST /api/skills/:slug/unpublish', () => {
  it('200: vuelve a draft y deja de ser visible para otros', async () => {
    await action('publish', author.cookie)
    const res = await action('unpublish', author.cookie)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('draft')
    expect((await request(app).get(`/api/skills/${slug}`).set('Cookie', other.cookie)).status).toBe(404)
  })

  it('403 si otro intenta despublicar una Skill publicada', async () => {
    await action('publish', author.cookie)
    expect((await action('unpublish', other.cookie)).status).toBe(403)
  })
})
