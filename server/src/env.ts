import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().startsWith('mongodb'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  // Ruta al build del cliente: si está, la API sirve también la web (imagen Docker).
  CLIENT_DIST: z.string().min(1).optional(),
  // En producción las cookies son Secure (solo HTTPS). Poner a false solo para servir por HTTP fuera de localhost.
  COOKIE_SECURE: z.stringbool().default(true),
})

export type Env = z.infer<typeof envSchema>

// Falla al arrancar si falta o es inválida alguna variable: mejor que fallar en mitad de una petición.
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source)
}
