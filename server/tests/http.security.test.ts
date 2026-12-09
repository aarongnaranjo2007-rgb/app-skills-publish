import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { TEST_SECRET, testApp } from './helpers/app.ts'

describe('protección CSRF (Sec-Fetch-Site / Origin)', () => {
  const app = testApp()

  it('403 en escrituras desde otra web (Sec-Fetch-Site: cross-site)', async () => {
    const res = await request(app).post('/api/auth/logout').set('Sec-Fetch-Site', 'cross-site')
    expect(res.status).toBe(403)
  })

  it('403 en escrituras con un Origin distinto del host', async () => {
    const res = await request(app).post('/api/auth/logout').set('Origin', 'https://evil.example')
    expect(res.status).toBe(403)
  })

  it('permite escrituras del mismo origen', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Host', 'skills.example')
      .set('Origin', 'https://skills.example')
      .set('Sec-Fetch-Site', 'same-origin')
    expect(res.status).toBe(204)
  })

  it('permite clientes sin cabeceras de navegador (curl, tests)', async () => {
    expect((await request(app).post('/api/auth/logout')).status).toBe(204)
  })

  it('no afecta a las lecturas cross-site', async () => {
    const res = await request(app).get('/api/health').set('Sec-Fetch-Site', 'cross-site')
    expect(res.status).toBe(200)
  })
})

describe('rate limit general de /api', () => {
  it('429 al superar el límite configurado', async () => {
    const app = createApp({ jwtSecret: TEST_SECRET, secureCookies: false, apiRateLimit: 3 })
    for (let i = 0; i < 3; i++) expect((await request(app).get('/api/health')).status).toBe(200)
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(429)
    expect(res.body.error).toBeTypeOf('string')
  })
})

describe('CSRF detrás de un proxy', () => {
  it('acepta el Origin si coincide con X-Forwarded-Host (proxy de Vite, Vercel, Docker)', async () => {
    const res = await request(testApp())
      .post('/api/auth/logout')
      .set('Host', 'localhost:3000')
      .set('X-Forwarded-Host', 'localhost:5173')
      .set('Origin', 'http://localhost:5173')
      .set('Sec-Fetch-Site', 'same-origin')
    expect(res.status).toBe(204)
  })

  it('sigue rechazando un Origin ajeno aunque haya X-Forwarded-Host', async () => {
    const res = await request(testApp())
      .post('/api/auth/logout')
      .set('X-Forwarded-Host', 'localhost:5173')
      .set('Origin', 'https://evil.example')
    expect(res.status).toBe(403)
  })
})
