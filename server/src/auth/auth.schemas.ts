import { z } from 'zod'

export const usernameSchema = z
  .string()
  .regex(/^[a-z0-9_-]{3,30}$/, 'De 3 a 30 caracteres: minúsculas, números, "_" o "-"')

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email('Email no válido'))

// bcrypt solo usa los primeros 72 bytes: más allá se ignorarían en silencio.
const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'Máximo 72 bytes')

export const registerSchema = z.strictObject({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(200),
})
