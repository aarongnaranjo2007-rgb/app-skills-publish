import bcrypt from 'bcryptjs'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { User } from '../src/users/user.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'

useTestDb()
const app = testApp()

const valid = { username: 'ada_lovelace', email: 'Ada@Example.com', password: 'correct horse battery' }
const register = (body: unknown) => request(app).post('/api/auth/register').send(body as object)

describe('POST /api/auth/register', () => {
  it('crea el usuario: 201 con datos públicos y cookie de sesión httpOnly', async () => {
    const res = await register(valid)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id: expect.any(String), username: 'ada_lovelace', email: 'ada@example.com' })
    expect(res.body).not.toHaveProperty('passwordHash')

    const cookie = res.headers['set-cookie']?.[0] ?? ''
    expect(cookie).toMatch(/^session=[\w-]+\.[\w-]+\.[\w-]+;/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
  })

  it('guarda la contraseña con bcrypt, nunca en claro', async () => {
    await register(valid)
    const user = await User.findOne({ username: 'ada_lovelace' }).select('+passwordHash').lean()

    expect(user?.passwordHash).toMatch(/^\$2[aby]\$12\$/)
    expect(user?.passwordHash).not.toContain(valid.password)
    expect(await bcrypt.compare(valid.password, user!.passwordHash)).toBe(true)
  })

  it('normaliza el email a minúsculas', async () => {
    await register(valid)
    expect(await User.countDocuments({ email: 'ada@example.com' })).toBe(1)
  })

  it('409 si el email ya existe (sin distinguir mayúsculas)', async () => {
    await register(valid)
    const res = await register({ ...valid, username: 'otra', email: 'ADA@example.com' })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/email/i)
  })

  it('409 si el username ya existe', async () => {
    await register(valid)
    const res = await register({ ...valid, email: 'otra@example.com' })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/usuario/i)
  })

  it.each([
    ['email mal formado', { ...valid, email: 'no-es-email' }],
    ['contraseña corta', { ...valid, password: '1234567' }],
    ['contraseña de más de 72 bytes', { ...valid, password: 'ñ'.repeat(40) }],
    ['username con mayúsculas', { ...valid, username: 'Ada' }],
    ['username corto', { ...valid, username: 'ab' }],
    ['username con espacios', { ...valid, username: 'ada lovelace' }],
    ['campo desconocido', { ...valid, role: 'admin' }],
    ['falta la contraseña', { username: valid.username, email: valid.email }],
    ['tipos incorrectos', { ...valid, password: 12345678 }],
  ])('400 con details: %s', async (_caso, body) => {
    const res = await register(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toBeTypeOf('string')
    expect(Array.isArray(res.body.details)).toBe(true)
    expect(await User.countDocuments()).toBe(0)
  })

  it('400 si el JSON está mal formado', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"username":')
    expect(res.status).toBe(400)
  })

  it('415 si el body no es JSON (defensa CSRF con formularios)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .type('form')
      .send('username=ada_lovelace&email=a@b.com&password=12345678')
    expect(res.status).toBe(415)
  })

  it('rechaza inyección de operadores NoSQL', async () => {
    const res = await register({ ...valid, email: { $gt: '' } })
    expect(res.status).toBe(400)
  })
})
