import { z } from 'zod'
import { usernameSchema } from '../auth/auth.schemas.ts'

export const MAX_CONTENT = 50_000
/** Una Skill vacía se puede guardar como borrador, pero no publicar. */
export const MIN_PUBLISH_CONTENT = 20

const tagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,29}$/, 'Etiqueta de 2 a 30 caracteres: letras, números o "-"')

const tagsSchema = z
  .array(tagSchema)
  .max(10)
  .transform((tags) => [...new Set(tags)])

const skillFields = {
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(280),
  content: z.string().max(MAX_CONTENT),
  tags: tagsSchema,
}

export const skillInputSchema = z.strictObject({ ...skillFields, tags: tagsSchema.default([]) })

/** Para PATCH: todos los campos opcionales (sin valores por defecto), pero al menos uno. */
export const skillUpdateSchema = z
  .strictObject(skillFields)
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'No hay nada que actualizar')

export type SkillInput = z.infer<typeof skillInputSchema>

export const slugParamSchema = z.strictObject({
  slug: z
    .string()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug no válido'),
})

export const listQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  tag: tagSchema.optional(),
  author: usernameSchema.optional(),
  sort: z.enum(['recent', 'downloads']).default('recent'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})
