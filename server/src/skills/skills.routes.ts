import { Router } from 'express'
import { optionalAuth, requireAuth } from '../auth/middleware.ts'
import { HttpError } from '../http/errors.ts'
import { User } from '../users/user.model.ts'
import { Skill, toSkillDto } from './skill.model.ts'
import { listQuerySchema, MIN_PUBLISH_CONTENT, skillInputSchema, skillUpdateSchema, slugParamSchema } from './skill.schemas.ts'
import { toSkillFile } from './skill-file.ts'
import { slugify } from './slugify.ts'

/** Devuelve `base`, o `base-2`, `base-3`… si ya existe. */
async function uniqueSlug(base: string): Promise<string> {
  const pattern = new RegExp(`^${base}(?:-([0-9]+))?$`) // base solo contiene [a-z0-9-]: no hace falta escapar
  const taken = await Skill.find({ slug: { $regex: pattern } }, { slug: 1 }).lean()
  if (taken.length === 0) return base
  const max = Math.max(...taken.map((s) => Number(pattern.exec(s.slug)?.[1] ?? 1)))
  return `${base}-${max + 1}`
}

/** Skill por slug, poblada con el autor. Un borrador solo lo ve su autor: para el resto, 404. */
export async function findVisibleSkill(params: unknown, userId?: string) {
  const { slug } = slugParamSchema.parse(params)
  const skill = await Skill.findOne({ slug: { $eq: slug } }).populate<{ author: { _id: unknown; username: string } }>(
    'author',
    'username',
  )
  const isAuthor = skill !== null && userId !== undefined && String(skill.author._id) === userId
  if (!skill || (skill.status !== 'published' && !isAuthor)) throw new HttpError(404, 'Skill no encontrada')
  return skill
}

/** Skill que el usuario puede modificar. Publicada de otro → 403; borrador de otro → 404 (como en el detalle). */
export async function loadOwnedSkill(params: unknown, userId: string) {
  const { slug } = slugParamSchema.parse(params)
  const skill = await Skill.findOne({ slug: { $eq: slug } })
  if (!skill) throw new HttpError(404, 'Skill no encontrada')
  if (String(skill.author) !== userId) {
    if (skill.status !== 'published') throw new HttpError(404, 'Skill no encontrada')
    throw new HttpError(403, 'Solo el autor puede modificar esta Skill')
  }
  return skill
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const SORTS = {
  recent: { publishedAt: -1, _id: -1 },
  downloads: { downloads: -1, publishedAt: -1, _id: -1 },
} as const

export function skillsRouter(jwtSecret: string) {
  const router = Router()

  router.get('/', async (req, res) => {
    const { q, tag, author, sort, page, limit } = listQuerySchema.parse(req.query)
    const empty = { items: [], page, limit, total: 0, totalPages: 0 }

    const filter: Record<string, unknown> = { status: 'published' }
    if (tag) filter.tags = { $eq: tag }
    if (author) {
      const user = await User.findOne({ username: { $eq: author } }, { _id: 1 }).lean()
      if (!user) return res.json(empty)
      filter.author = user._id
    }
    if (q) {
      // Texto literal: se escapa para que el usuario no pueda inyectar una regex (ni una lenta).
      const re = new RegExp(escapeRegExp(q), 'i')
      filter.$or = [{ title: re }, { description: re }, { tags: re }]
    }

    const [items, total] = await Promise.all([
      Skill.find(filter, { content: 0 })
        .sort(SORTS[sort])
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<{ author: { _id: unknown; username: string } }>('author', 'username')
        .lean(),
      Skill.countDocuments(filter),
    ])
    res.json({
      items: items.map((s) => toSkillDto(s, { withContent: false })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  })

  router.post('/', requireAuth(jwtSecret), async (req, res) => {
    const input = skillInputSchema.parse(req.body)
    const base = slugify(input.title)

    // Dos peticiones simultáneas pueden calcular el mismo slug: el índice único decide y se reintenta.
    for (let attempt = 0; ; attempt++) {
      try {
        const skill = await Skill.create({ ...input, slug: await uniqueSlug(base), author: req.user!.id })
        await skill.populate('author', 'username')
        return res.status(201).json(toSkillDto(skill))
      } catch (err) {
        if ((err as { code?: number }).code !== 11000 || attempt >= 3) throw err
      }
    }
  })

  router.get('/:slug', optionalAuth(jwtSecret), async (req, res) => {
    res.json(toSkillDto(await findVisibleSkill(req.params, req.user?.id)))
  })

  router.patch('/:slug', requireAuth(jwtSecret), async (req, res) => {
    const skill = await loadOwnedSkill(req.params, req.user!.id)
    skill.set(skillUpdateSchema.parse(req.body))
    await skill.save()
    await skill.populate('author', 'username')
    res.json(toSkillDto(skill))
  })

  router.delete('/:slug', requireAuth(jwtSecret), async (req, res) => {
    const skill = await loadOwnedSkill(req.params, req.user!.id)
    await skill.deleteOne()
    res.status(204).end()
  })

  router.get('/:slug/download', async (req, res) => {
    const { slug } = slugParamSchema.parse(req.params)
    // Solo publicadas; el $inc es atómico, así que descargas simultáneas no se pierden.
    const skill = await Skill.findOneAndUpdate(
      { slug: { $eq: slug }, status: 'published' },
      { $inc: { downloads: 1 } },
      { new: true, timestamps: false }, // contar una descarga no es editar la Skill (#41)
    ).populate<{ author: { username: string } }>('author', 'username')
    if (!skill) throw new HttpError(404, 'Skill no encontrada')

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${skill.slug}.md"`)
    res.send(
      toSkillFile({
        title: skill.title,
        description: skill.description,
        tags: skill.tags,
        author: skill.author.username,
        content: skill.content ?? '',
      }),
    )
  })

  router.post('/:slug/publish', requireAuth(jwtSecret), async (req, res) => {
    const skill = await loadOwnedSkill(req.params, req.user!.id)
    if ((skill.content ?? '').trim().length < MIN_PUBLISH_CONTENT) {
      throw new HttpError(422, `No se puede publicar: el contenido necesita al menos ${MIN_PUBLISH_CONTENT} caracteres`)
    }
    if (skill.status !== 'published') {
      skill.status = 'published'
      skill.publishedAt = new Date()
      await skill.save()
    }
    await skill.populate('author', 'username')
    res.json(toSkillDto(skill))
  })

  router.post('/:slug/unpublish', requireAuth(jwtSecret), async (req, res) => {
    const skill = await loadOwnedSkill(req.params, req.user!.id)
    if (skill.status !== 'draft') {
      skill.status = 'draft'
      await skill.save()
    }
    await skill.populate('author', 'username')
    res.json(toSkillDto(skill))
  })

  return router
}
