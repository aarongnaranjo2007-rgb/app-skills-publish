import { resolve } from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { authRouter } from './auth/auth.routes.ts'
import { createCsrfProtection, rejectCrossSite } from './http/csrf.ts'
import { errorHandler, requireJson } from './http/errors.ts'
import { skillsRouter } from './skills/skills.routes.ts'
import { usersRouter } from './users/users.routes.ts'

export interface AppConfig {
  /** Secreto para firmar los JWT de sesión. */
  jwtSecret: string
  /** Cookies con `Secure` (true en producción, HTTPS). */
  secureCookies: boolean
  /** Carpeta con el build del cliente (client/dist). Si se indica, la API también sirve la web (Docker). */
  clientDir?: string
  /** Peticiones a /api permitidas por IP cada 15 minutos (por defecto 1000). */
  apiRateLimit?: number
  /** Peticiones a la web (estáticos + fallback SPA) por IP cada 15 minutos (por defecto 3000). */
  webRateLimit?: number
  /** Token CSRF double-submit en las escrituras (por defecto true; solo se desactiva en tests de rutas). */
  csrf?: boolean
}

// No lee env ni conecta a la BD: recibe su configuración para poder testearse.
export function createApp({
  jwtSecret,
  secureCookies,
  clientDir,
  apiRateLimit = 1000,
  webRateLimit = 3000,
  csrf = true,
}: AppConfig) {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', 1) // detrás del proxy de Vercel / Docker: IP real para el rate limit
  app.use(helmet())
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: apiRateLimit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Demasiadas peticiones. Prueba de nuevo en unos minutos.' },
    }),
  )
  app.use('/api', rejectCrossSite, requireJson)
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  const { doubleCsrfProtection, tokenRoute } = createCsrfProtection({ jwtSecret, secureCookies })
  app.get('/api/csrf-token', tokenRoute)
  if (csrf) app.use('/api', doubleCsrfProtection)

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/auth', authRouter({ jwtSecret, secureCookies }))
  app.use('/api/skills', skillsRouter(jwtSecret))
  app.use('/api/users', usersRouter(jwtSecret))

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  if (clientDir) {
    // Estáticos y fallback leen del disco: también con límite (más generoso: una página pide varios assets).
    app.use(
      rateLimit({ windowMs: 15 * 60 * 1000, limit: webRateLimit, standardHeaders: 'draft-8', legacyHeaders: false }),
    )
    app.use(express.static(clientDir, { index: false, maxAge: '1y', immutable: true }))
    // SPA: cualquier GET que no sea un archivo ni /api devuelve index.html y el router de React decide.
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache')
      res.sendFile(resolve(clientDir, 'index.html'))
    })
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })
  app.use(errorHandler)

  return app
}
