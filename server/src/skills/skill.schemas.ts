import { z } from 'zod'

export const MAX_CONTENT = 50_000

const tagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,29}$/, 'Etiqueta de 2 a 30 caracteres: letras, números o "-"')

export const skillInputSchema = z.strictObject({
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(280),
  content: z.string().max(MAX_CONTENT),
  tags: z
    .array(tagSchema)
    .max(10)
    .default([])
    .transform((tags) => [...new Set(tags)]),
})

export type SkillInput = z.infer<typeof skillInputSchema>

export const slugParamSchema = z.strictObject({
  slug: z
    .string()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug no válido'),
})
