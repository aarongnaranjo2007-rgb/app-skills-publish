import type { Page, Skill, SkillSummary } from '../api/types.ts'

let n = 0
export function summary(over: Partial<SkillSummary> = {}): SkillSummary {
  n++
  return {
    id: `s${n}`,
    slug: `skill-${n}`,
    title: `Skill ${n}`,
    description: 'Una descripción de prueba.',
    tags: ['git'],
    status: 'published',
    downloads: 0,
    author: { id: 'u-ada', username: 'ada' },
    publishedAt: '2026-12-01T10:00:00.000Z',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...over,
  }
}

export const fullSkill = (over: Partial<Skill> = {}): Skill => ({ ...summary(), content: '# Hola\n\nContenido.', ...over })

export const page = <T,>(items: T[], over: Partial<Page<T>> = {}): Page<T> => ({
  items,
  page: 1,
  limit: 12,
  total: items.length,
  totalPages: items.length ? 1 : 0,
  ...over,
})
