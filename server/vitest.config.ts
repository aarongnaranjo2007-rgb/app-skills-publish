import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // La primera ejecución descarga el binario de mongod (mongodb-memory-server): puede tardar.
    hookTimeout: 120_000,
    // bcrypt de coste 12 (~300 ms por hash) en tests que hacen muchos logins.
    testTimeout: 30_000,
  },
})
