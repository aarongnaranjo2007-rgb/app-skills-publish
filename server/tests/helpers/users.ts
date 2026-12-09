import request from 'supertest'
import type { testApp } from './app.ts'

let n = 0

/** Registra un usuario nuevo y devuelve su cookie de sesión. */
export async function signUp(app: ReturnType<typeof testApp>, username = `user${++n}`) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username, email: `${username}@example.com`, password: 'password-segura' })
  return { id: res.body.id as string, username, cookie: res.headers['set-cookie'][0].split(';')[0] as string }
}
