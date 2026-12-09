import { describe, expect, it } from 'vitest'
import { slugify } from '../src/skills/slugify.ts'

describe('slugify', () => {
  it.each([
    ['Mi Skill', 'mi-skill'],
    ['  Revisión de código  ', 'revision-de-codigo'],
    ['Año 2026: ¡Ñandú & Café!', 'ano-2026-nandu-cafe'],
    ['a---b___c', 'a-b-c'],
    ['<script>alert(1)</script>', 'script-alert-1-script'],
    ['日本語', 'skill'],
    ['', 'skill'],
  ])('%j → %j', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('limita la longitud a 60 sin dejar guiones al final', () => {
    const slug = slugify('palabra '.repeat(20))
    expect(slug.length).toBeLessThanOrEqual(60)
    expect(slug).not.toMatch(/-$/)
  })
})
