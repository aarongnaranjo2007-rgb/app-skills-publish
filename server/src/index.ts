import { createApp } from './app.ts'
import { connectDb } from './db.ts'
import { loadEnv } from './env.ts'

const env = loadEnv()
await connectDb(env.MONGODB_URI)
createApp({ clientDir: env.CLIENT_DIST }).listen(env.PORT, () => {
  console.log(`API en http://localhost:${env.PORT}`)
})
