import type { IncomingMessage, ServerResponse } from 'node:http'
import { createApp } from '../server/src/app.ts'
import { connectDb } from '../server/src/db.ts'
import { loadEnv } from '../server/src/env.ts'

let app: ReturnType<typeof createApp> | undefined

// Punto de entrada serverless en Vercel: /api/* se reescribe aquí (ver vercel.json).
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const env = loadEnv()
  await connectDb(env.MONGODB_URI)
  app ??= createApp({ jwtSecret: env.JWT_SECRET, secureCookies: env.NODE_ENV === 'production' })
  return app(req, res)
}
