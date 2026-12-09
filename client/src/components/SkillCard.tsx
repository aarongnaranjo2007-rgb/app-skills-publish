import { Link } from 'react-router'
import type { SkillSummary } from '../api/types.ts'
import { formatDate, formatDownloads } from './format.ts'
import { TagList } from './TagList.tsx'

export function SkillCard({ skill, onTag }: { skill: SkillSummary; onTag?: (tag: string) => void }) {
  return (
    <article className="c-skill-card">
      <h2 className="c-skill-card__title">
        <Link to={`/skills/${skill.slug}`} className="c-skill-card__link">
          {skill.title}
        </Link>
      </h2>
      <p className="c-skill-card__description">{skill.description}</p>
      <TagList tags={skill.tags} onSelect={onTag} />
      <p className="c-skill-card__meta">
        por <strong>{skill.author.username}</strong> · {formatDownloads(skill.downloads)}
        {skill.publishedAt && <> · {formatDate(skill.publishedAt)}</>}
      </p>
    </article>
  )
}
