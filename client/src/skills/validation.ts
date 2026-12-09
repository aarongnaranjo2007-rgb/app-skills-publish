import type { SkillInput } from '../api/types.ts'

// Mismas reglas que server/src/skills/skill.schemas.ts. En el cliente solo sirven para la UX.
export const LIMITS = { title: [3, 80], description: [10, 280], content: 50_000, tags: 10 } as const
export const MIN_PUBLISH_CONTENT = 20

const TAG = /^[a-z0-9][a-z0-9-]{1,29}$/
export const TAG_HINT = 'De 2 a 30 caracteres: letras, números o "-"'

export const normalizeTag = (raw: string) => raw.trim().toLowerCase()
export const isValidTag = (tag: string) => TAG.test(tag)

export type SkillErrors = Partial<Record<keyof SkillInput, string>>

export function validateSkill(input: SkillInput): SkillErrors {
  const errors: SkillErrors = {}
  const title = input.title.trim().length
  const description = input.description.trim().length
  if (title < LIMITS.title[0] || title > LIMITS.title[1]) errors.title = 'Entre 3 y 80 caracteres'
  if (description < LIMITS.description[0] || description > LIMITS.description[1]) {
    errors.description = 'Entre 10 y 280 caracteres'
  }
  if (input.content.length > LIMITS.content) errors.content = 'Máximo 50 000 caracteres'
  if (input.tags.length > LIMITS.tags) errors.tags = 'Máximo 10 etiquetas'
  return errors
}
