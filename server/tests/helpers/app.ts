import { createApp } from '../../src/app.ts'

export const TEST_SECRET = 'test-secret-'.padEnd(48, 'x')

export const testApp = (opts: { clientDir?: string; webRateLimit?: number } = {}) =>
  createApp({ jwtSecret: TEST_SECRET, secureCookies: false, ...opts })
