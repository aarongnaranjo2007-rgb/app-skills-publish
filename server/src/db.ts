import mongoose from 'mongoose'

let connecting: Promise<typeof mongoose> | null = null

// Reutiliza la conexión entre invocaciones serverless de Vercel.
export function connectDb(uri: string): Promise<typeof mongoose> {
  connecting ??= mongoose.connect(uri).catch((err) => {
    connecting = null
    throw err
  })
  return connecting
}

export async function disconnectDb(): Promise<void> {
  connecting = null
  await mongoose.disconnect()
}
