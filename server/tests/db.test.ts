import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connectDb, disconnectDb } from '../src/db.ts'

let mongo: MongoMemoryServer

beforeAll(async () => {
  mongo = await MongoMemoryServer.create()
})

afterAll(async () => {
  await disconnectDb()
  await mongo.stop()
})

describe('connectDb', () => {
  it('conecta y reutiliza la misma conexión', async () => {
    const first = connectDb(mongo.getUri())
    const second = connectDb(mongo.getUri())
    expect(second).toBe(first)
    await first
    expect(mongoose.connection.readyState).toBe(1)
  })
})
