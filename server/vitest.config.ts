import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // La primera ejecución descarga el binario de mongod (mongodb-memory-server): puede tardar.
    hookTimeout: 120_000,
  },
})
