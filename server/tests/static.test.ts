import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, describe, expect, it } from 'vitest'
import { testApp } from './helpers/app.ts'

const dir = mkdtempSync(join(tmpdir(), 'client-dist-'))
mkdirSync(join(dir, 'assets'))
writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Skills Hub</title>')
writeFileSync(join(dir, 'assets', 'app.js'), 'console.log(1)')

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe('createApp({ clientDir })', () => {
  const app = testApp({ clientDir: dir })

  it('sirve index.html en /', async () => {
    const res = await request(app).get('/')
    expect(res.status).toBe(200)
    expect(res.text).toContain('Skills Hub')
  })

  it('sirve los assets estáticos', async () => {
    const res = await request(app).get('/assets/app.js')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/javascript/)
  })

  it('devuelve index.html en rutas del cliente (SPA fallback)', async () => {
    const res = await request(app).get('/skills/mi-skill')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/html/)
  })

  it('las rutas /api desconocidas siguen dando 404 JSON', async () => {
    const res = await request(app).get('/api/no-existe')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Not found' })
  })

  it('la API sigue funcionando', async () => {
    const res = await request(app).get('/api/health')
    expect(res.body).toEqual({ status: 'ok' })
  })
})

describe('rate limit de la web', () => {
  it('429 al superar el límite en estáticos y fallback SPA', async () => {
    const app = testApp({ clientDir: dir, webRateLimit: 2 })
    expect((await request(app).get('/')).status).toBe(200)
    expect((await request(app).get('/assets/app.js')).status).toBe(200)
    expect((await request(app).get('/skills/x')).status).toBe(429)
  })
})

describe('createApp() sin clientDir', () => {
  it('no sirve estáticos: / da 404', async () => {
    const res = await request(testApp()).get('/')
    expect(res.status).toBe(404)
  })
})
