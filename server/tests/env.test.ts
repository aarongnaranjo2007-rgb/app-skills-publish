import { describe, expect, it } from 'vitest'
import { loadEnv } from '../src/env.ts'

const valid = { MONGODB_URI: 'mongodb://localhost:27017/test', JWT_SECRET: 'x'.repeat(32) }

describe('loadEnv', () => {
  it('acepta una configuración válida y aplica valores por defecto', () => {
    expect(loadEnv(valid)).toMatchObject({ PORT: 3000, NODE_ENV: 'development' })
  })

  it('rechaza un JWT_SECRET corto', () => {
    expect(() => loadEnv({ ...valid, JWT_SECRET: 'corto' })).toThrow()
  })

  it('CLIENT_DIST es opcional y se respeta si viene', () => {
    expect(loadEnv(valid).CLIENT_DIST).toBeUndefined()
    expect(loadEnv({ ...valid, CLIENT_DIST: '/app/client/dist' }).CLIENT_DIST).toBe('/app/client/dist')
  })

  it('COOKIE_SECURE es true por defecto y acepta "false"', () => {
    expect(loadEnv(valid).COOKIE_SECURE).toBe(true)
    expect(loadEnv({ ...valid, COOKIE_SECURE: 'false' }).COOKIE_SECURE).toBe(false)
  })

  it('rechaza si falta MONGODB_URI', () => {
    expect(() => loadEnv({ JWT_SECRET: valid.JWT_SECRET })).toThrow()
  })
})
