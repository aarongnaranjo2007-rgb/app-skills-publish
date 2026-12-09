import { resolve } from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { authRouter } from './auth/auth.routes.ts'
import { errorHandler, requireJson } from './http/errors.ts'
import { skillsRouter } from './skills/skills.routes.ts'

export interface AppConfig {
  /** Secreto para firmar los JWT de sesión. */
  jwtSecret: string
  /** Cookies con `Secure` (true en producción, HTTPS). */
  secureCookies: boolean
  /** Carpeta con el build del cliente (client/dist). Si se indica, la API también sirve la web (Docker). */
  clientDir?: string
}

// No lee env ni conecta a la BD: recibe su configuración para poder testearse.
export function createApp({ jwtSecret, secureCookies, clientDir }: AppConfig) {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', 1) // detrás del proxy de Vercel / Docker: IP real para el rate limit
  app.use(helmet())
  app.use('/api', requireJson)
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/auth', authRouter({ jwtSecret, secureCookies }))
  app.use('/api/skills', skillsRouter(jwtSecret))

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  if (clientDir) {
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
