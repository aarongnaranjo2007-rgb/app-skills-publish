const MAX = 60

/** "Revisión de código!" → "revision-de-codigo". Si no queda nada útil, "skill". */
export function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') // los guiones ya vienen colapsados: basta con uno (regex lineal)
    .slice(0, MAX)
    .replace(/-$/, '')
  return slug || 'skill'
}
