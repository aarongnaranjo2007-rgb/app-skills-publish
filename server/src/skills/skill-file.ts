export interface SkillFileInput {
  title: string
  description: string
  tags: string[]
  author: string
  content: string
}

// JSON.stringify produce escalares YAML entre comillas dobles válidos: escapa comillas, barras y
// saltos de línea, así un título malicioso no puede cerrar el frontmatter ni inyectar claves.
const q = (value: string) => JSON.stringify(value)

/** Archivo .md descargable: frontmatter YAML con los metadatos y después el Markdown. */
export function toSkillFile({ title, description, tags, author, content }: SkillFileInput): string {
  return [
    '---',
    `name: ${q(title)}`,
    `description: ${q(description)}`,
    `tags: [${tags.map(q).join(', ')}]`,
    `author: ${q(author)}`,
    '---',
    '',
    content.endsWith('\n') ? content : `${content}\n`,
  ].join('\n')
}
