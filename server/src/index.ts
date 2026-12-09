import type { AddressInfo } from 'node:net'
import { createApp } from './app.ts'
import { connectDb } from './db.ts'
import { loadEnv } from './env.ts'

const env = loadEnv()
await connectDb(env.MONGODB_URI)
const server = createApp({
  jwtSecret: env.JWT_SECRET,
  secureCookies: env.NODE_ENV === 'production' && env.COOKIE_SECURE,
  clientDir: env.CLIENT_DIST,
}).listen(env.PORT, () => {
  // El puerto se lee del servidor ya abierto, no del entorno: nada de env acaba en los logs.
  const { port } = server.address() as AddressInfo
  console.log(`API en http://localhost:${port}`)
})
