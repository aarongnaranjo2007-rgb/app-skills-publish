import { describe, expect, it } from 'vitest'
import { toSkillFile } from '../src/skills/skill-file.ts'

const base = {
  title: 'Revisor de PRs',
  description: 'Revisa PRs.',
  tags: ['review', 'git'],
  author: 'ada',
  content: '# Hola\n\nContenido.',
}

describe('toSkillFile', () => {
  it('genera frontmatter YAML seguido del contenido', () => {
    expect(toSkillFile(base)).toBe(
      '---\nname: "Revisor de PRs"\ndescription: "Revisa PRs."\ntags: ["review", "git"]\nauthor: "ada"\n---\n\n# Hola\n\nContenido.\n',
    )
  })

  it('escapa comillas, barras y saltos de línea: no se puede romper el frontmatter', () => {
    const file = toSkillFile({ ...base, title: 'Di "hola"\n---\nadmin: true', description: 'C:\\ruta' })
    const front = file.split('\n---\n')[0]
    expect(front).toContain(String.raw`name: "Di \"hola\"\n---\nadmin: true"`)
    expect(front).toContain(String.raw`description: "C:\\ruta"`)
    expect(front.split('\n')).toHaveLength(5)
  })

  it('tags vacías → lista vacía', () => {
    expect(toSkillFile({ ...base, tags: [] })).toContain('tags: []\n')
  })
})
