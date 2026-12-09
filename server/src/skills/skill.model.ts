import { model, Schema, type Types } from 'mongoose'

export const SKILL_STATUS = ['draft', 'published'] as const
export type SkillStatus = (typeof SKILL_STATUS)[number]

const skillSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    content: { type: String, default: '' },
    tags: { type: [String], default: [], index: true },
    status: { type: String, enum: SKILL_STATUS, default: 'draft', index: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    downloads: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

skillSchema.index({ title: 'text', description: 'text', tags: 'text' }, { weights: { title: 5, tags: 3, description: 1 } })

export const Skill = model('Skill', skillSchema)

interface SkillLike {
  _id: unknown
  slug: string
  title: string
  description: string
  content?: string | null
  tags: string[]
  status: string
  downloads: number
  author: Types.ObjectId | { _id: unknown; username: string }
  publishedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

/** Forma pública de una Skill. `author` debe venir poblado con `username`. */
export function toSkillDto(s: SkillLike, { withContent = true } = {}) {
  const author = s.author as { _id: unknown; username: string }
  return {
    id: String(s._id),
    slug: s.slug,
    title: s.title,
    description: s.description,
    ...(withContent ? { content: s.content ?? '' } : {}),
    tags: s.tags,
    status: s.status as SkillStatus,
    downloads: s.downloads,
    author: { id: String(author._id), username: author.username },
    publishedAt: s.publishedAt ?? null,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  }
}
