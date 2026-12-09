import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill, publishSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

useTestDb()
const app = testApp()

const mine = (cookie?: string, query: Record<string, number | string> = {}) => {
  const req = request(app).get('/api/users/me/skills').query(query)
  return cookie ? req.set('Cookie', cookie) : req
}

describe('GET /api/users/me/skills', () => {
  it('devuelve mis Skills (borradores y publicadas) por updatedAt descendente, sin las de otros', async () => {
    const me = await signUp(app)
    const other = await signUp(app)
    const a = await createSkill(app, me.cookie, { title: 'Primera' })
    await publishSkill(app, me.cookie, { title: 'Segunda' })
    await publishSkill(app, other.cookie, { title: 'Ajena' })
    await new Promise((r) => setTimeout(r, 10))
    await request(app).patch(`/api/skills/${a.slug}`).set('Cookie', me.cookie).send({ title: 'Primera editada' })

    const res = await mine(me.cookie)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ page: 1, total: 2, totalPages: 1 })
    expect(res.body.items.map((s: { title: string; status: string }) => [s.title, s.status])).toEqual([
      ['Primera editada', 'draft'],
      ['Segunda', 'published'],
    ])
    expect(res.body.items[0]).not.toHaveProperty('content')
  })

  it('pagina', async () => {
    const me = await signUp(app)
    await Promise.all(Array.from({ length: 5 }, (_, i) => createSkill(app, me.cookie, { title: `Skill ${i}` })))
    const res = await mine(me.cookie, { page: 2, limit: 2 })
    expect(res.body).toMatchObject({ page: 2, limit: 2, total: 5, totalPages: 3 })
    expect(res.body.items).toHaveLength(2)
    expect(await Skill.countDocuments()).toBe(5)
  })

  it('401 sin sesión y 400 con query inválida', async () => {
    const me = await signUp(app)
    expect((await mine()).status).toBe(401)
    expect((await mine(me.cookie, { limit: 100 })).status).toBe(400)
    expect((await mine(me.cookie, { author: 'otro' })).status).toBe(400)
  })
})
