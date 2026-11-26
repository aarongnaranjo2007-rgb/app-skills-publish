import type { IncomingMessage, ServerResponse } from 'node:http'
import app from '../server/src/app.ts'
import { connectDb } from '../server/src/db.ts'
import { loadEnv } from '../server/src/env.ts'

// Punto de entrada serverless en Vercel: /api/* se reescribe aquí (ver vercel.json).
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await connectDb(loadEnv().MONGODB_URI)
  return app(req, res)
}
