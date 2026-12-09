import { resolve } from 'node:path'
import express from 'express'
import helmet from 'helmet'

export interface AppOptions {
  /** Carpeta con el build del cliente (client/dist). Si se indica, la API también sirve la web (Docker). */
  clientDir?: string
}

export function createApp({ clientDir }: AppOptions = {}) {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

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

  return app
}

export default createApp()
