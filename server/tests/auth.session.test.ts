import { SignJWT } from 'jose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { signSession } from '../src/auth/session.ts'
import { User } from '../src/users/user.model.ts'
import { TEST_SECRET, testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'

useTestDb()

const creds = { username: 'grace', email: 'grace@example.com', password: 'cobol-1959-navy' }

async function registered() {
  const app = testApp()
  const res = await request(app).post('/api/auth/register').send(creds)
  return { app, cookie: res.headers['set-cookie'][0].split(';')[0], id: res.body.id as string }
}

const login = (app: ReturnType<typeof testApp>, body: object) => request(app).post('/api/auth/login').send(body)

describe('POST /api/auth/login', () => {
  it('200 con datos públicos y cookie de sesión', async () => {
    const { app } = await registered()
    const res = await login(app, { email: 'GRACE@example.com', password: creds.password })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ id: expect.any(String), username: 'grace', email: 'grace@example.com' })
    expect(res.headers['set-cookie'][0]).toMatch(/^session=.+HttpOnly/i)
  })

  it('401 con el mismo mensaje para contraseña incorrecta y email inexistente', async () => {
    const { app } = await registered()
    const wrongPass = await login(app, { email: creds.email, password: 'otra-cosa-123' })
    const noUser = await login(app, { email: 'nadie@example.com', password: creds.password })

    expect(wrongPass.status).toBe(401)
    expect(noUser.status).toBe(401)
    expect(wrongPass.body.error).toBe(noUser.body.error)
    expect(wrongPass.headers['set-cookie']).toBeUndefined()
  })

  it('400 si el body es inválido', async () => {
    const { app } = await registered()
    expect((await login(app, { email: 'x' })).status).toBe(400)
    expect((await login(app, { email: { $ne: null }, password: { $ne: null } })).status).toBe(400)
  })

  it('429 tras 10 intentos fallidos desde la misma IP', async () => {
    const { app } = await registered()
    for (let i = 0; i < 10; i++) {
      expect((await login(app, { email: creds.email, password: 'mala-contraseña' })).status).toBe(401)
    }
    const blocked = await login(app, { email: creds.email, password: creds.password })
    expect(blocked.status).toBe(429)
    expect(blocked.body.error).toBeTypeOf('string')
  })

  it('los logins correctos no consumen el límite', async () => {
    const { app } = await registered()
    for (let i = 0; i < 12; i++) {
      expect((await login(app, { email: creds.email, password: creds.password })).status).toBe(200)
    }
  })
})

describe('GET /api/auth/me', () => {
  it('200 con mi usuario si la sesión es válida', async () => {
    const { app, cookie } = await registered()
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ username: 'grace', email: 'grace@example.com' })
    expect(res.body).not.toHaveProperty('passwordHash')
  })

  it('401 sin cookie', async () => {
    expect((await request(testApp()).get('/api/auth/me')).status).toBe(401)
  })

  it('401 con un token manipulado', async () => {
    const { app, cookie } = await registered()
    const tampered = cookie.slice(0, -3) + (cookie.endsWith('aaa') ? 'bbb' : 'aaa')
    expect((await request(app).get('/api/auth/me').set('Cookie', tampered)).status).toBe(401)
  })

  it('401 con un token firmado con otro secreto', async () => {
    const { app, id } = await registered()
    const forged = await signSession(id, 'otro-secreto'.padEnd(48, 'z'))
    expect((await request(app).get('/api/auth/me').set('Cookie', `session=${forged}`)).status).toBe(401)
  })

  it('401 con un token caducado', async () => {
    const { app, id } = await registered()
    const expired = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(id)
      .setIssuedAt(Math.floor(Date.now() / 1000) - 3600)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(TEST_SECRET))
    expect((await request(app).get('/api/auth/me').set('Cookie', `session=${expired}`)).status).toBe(401)
  })

  it('401 con alg "none"', async () => {
    const { app, id } = await registered()
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
    const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: id, exp: 9999999999 })}.`
    expect((await request(app).get('/api/auth/me').set('Cookie', `session=${none}`)).status).toBe(401)
  })

  it('401 si el usuario del token ya no existe', async () => {
    const { app, cookie } = await registered()
    await User.deleteMany({})
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401)
  })
})

describe('POST /api/auth/logout', () => {
  it('204 y borra la cookie', async () => {
    const { app, cookie } = await registered()
    const res = await request(app).post('/api/auth/logout').set('Cookie', cookie)
    expect(res.status).toBe(204)
    expect(res.headers['set-cookie'][0]).toMatch(/^session=;.*Expires=Thu, 01 Jan 1970/i)
  })
})
