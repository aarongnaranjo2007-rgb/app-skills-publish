import type { SkillStatus } from '../api/types.ts'

export function StatusBadge({ status }: { status: SkillStatus }) {
  return (
    <span className={`c-badge c-badge--${status}`}>{status === 'published' ? 'Publicada' : 'Borrador'}</span>
  )
}
