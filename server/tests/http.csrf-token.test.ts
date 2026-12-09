import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { validSkill } from './helpers/skills.ts'

useTestDb()

/** Navegador mínimo: guarda cookies entre peticiones (supertest.agent). */
const browser = () => request.agent(testApp({ csrf: true }))

async function getToken(agent: ReturnType<typeof browser>) {
  const res = await agent.get('/api/csrf-token')
  expect(res.status).toBe(200)
  return res.body.token as string
}

const user = { username: 'csrf_user', email: 'csrf@example.com', password: 'password-segura' }

describe('token CSRF double-submit', () => {
  it('GET /api/csrf-token devuelve un token y fija una cookie httpOnly SameSite=Lax', async () => {
    const res = await request(testApp({ csrf: true })).get('/api/csrf-token')
    expect(res.body.token).toMatch(/\S{20,}/)
    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? [])
    const cookie = cookies.find((c) => c.startsWith('csrf='))
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
  })

  it('403 CSRF_INVALID en escrituras sin token', async () => {
    const res = await browser().post('/api/auth/register').send(user)
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ code: 'CSRF_INVALID' })
  })

  it('403 si el token de la cabecera no corresponde a la cookie', async () => {
    const agent = browser()
    await getToken(agent)
    const res = await agent.post('/api/auth/register').set('X-CSRF-Token', 'inventado').send(user)
    expect(res.status).toBe(403)
  })

  it('403 si se envía el token sin su cookie (otro navegador)', async () => {
    const token = await getToken(browser())
    const res = await browser().post('/api/auth/register').set('X-CSRF-Token', token).send(user)
    expect(res.status).toBe(403)
  })

  it('acepta escrituras con cookie + cabecera válidas', async () => {
    const agent = browser()
    const token = await getToken(agent)
    const res = await agent.post('/api/auth/register').set('X-CSRF-Token', token).send(user)
    expect(res.status).toBe(201)
  })

  it('el token va ligado a la sesión: tras iniciar sesión hay que pedir otro', async () => {
    const agent = browser()
    const anonToken = await getToken(agent)
    await agent.post('/api/auth/register').set('X-CSRF-Token', anonToken).send(user)

    const stale = await agent.post('/api/skills').set('X-CSRF-Token', anonToken).send(validSkill)
    expect(stale.status).toBe(403)

    const fresh = await getToken(agent)
    const ok = await agent.post('/api/skills').set('X-CSRF-Token', fresh).send(validSkill)
    expect(ok.status).toBe(201)
  })

  it('no afecta a las lecturas', async () => {
    expect((await browser().get('/api/health')).status).toBe(200)
    expect((await browser().get('/api/skills')).status).toBe(200)
  })
})
