import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../auth/middleware.ts'
import { Skill, toSkillDto } from '../skills/skill.model.ts'

const pageQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})

export function usersRouter(jwtSecret: string) {
  const router = Router()

  router.get('/me/skills', requireAuth(jwtSecret), async (req, res) => {
    const { page, limit } = pageQuerySchema.parse(req.query)
    const filter = { author: req.user!.id }
    const [items, total] = await Promise.all([
      Skill.find(filter, { content: 0 })
        .sort({ updatedAt: -1, _id: -1 })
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

  return router
}
