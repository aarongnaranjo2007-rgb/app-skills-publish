import { createApp } from './app.ts'
import { connectDb } from './db.ts'
import { loadEnv } from './env.ts'

const env = loadEnv()
await connectDb(env.MONGODB_URI)
createApp({
  jwtSecret: env.JWT_SECRET,
  secureCookies: env.NODE_ENV === 'production' && env.COOKIE_SECURE,
  clientDir: env.CLIENT_DIST,
}).listen(env.PORT, () => {
  console.log(`API en http://localhost:${env.PORT}`)
})
