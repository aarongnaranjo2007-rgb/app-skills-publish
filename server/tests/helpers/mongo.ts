import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { afterAll, afterEach, beforeAll } from 'vitest'

/** Arranca un MongoDB en memoria para el archivo de tests y limpia las colecciones entre tests. */
export function useTestDb({ cleanEachTest = true } = {}) {
  let mongo: MongoMemoryServer

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create()
    await mongoose.connect(mongo.getUri())
    await mongoose.connection.syncIndexes()
  })

  afterEach(async () => {
    if (!cleanEachTest) return
    const { collections } = mongoose.connection
    await Promise.all(Object.values(collections).map((c) => c.deleteMany({})))
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await mongo?.stop()
  })
}
