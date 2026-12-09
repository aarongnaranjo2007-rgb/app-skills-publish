export interface User {
  id: string
  username: string
  email: string
}

export type SkillStatus = 'draft' | 'published'

export interface SkillSummary {
  id: string
  slug: string
  title: string
  description: string
  tags: string[]
  status: SkillStatus
  downloads: number
  author: { id: string; username: string }
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Skill extends SkillSummary {
  content: string
}

export interface Page<T> {
  items: T[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface SkillInput {
  title: string
  description: string
  content: string
  tags: string[]
}

/** Issue de validación tal como lo devuelve Zod en `details`. */
export interface FieldIssue {
  path: (string | number)[]
  message: string
}
