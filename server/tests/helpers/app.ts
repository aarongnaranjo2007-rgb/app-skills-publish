import { createApp } from '../../src/app.ts'

export const TEST_SECRET = 'test-secret-'.padEnd(48, 'x')

/**
 * App para tests. El token CSRF está desactivado por defecto para que los tests de cada ruta no
 * tengan que gestionarlo; se prueba con `csrf: true` en http.csrf-token.test.ts.
 */
export const testApp = (opts: { clientDir?: string; webRateLimit?: number; csrf?: boolean } = {}) =>
  createApp({ jwtSecret: TEST_SECRET, secureCookies: false, csrf: false, ...opts })
