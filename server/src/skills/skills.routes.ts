import { Router } from 'express'
import { requireAuth } from '../auth/middleware.ts'
import { Skill, toSkillDto } from './skill.model.ts'
import { skillInputSchema } from './skill.schemas.ts'
import { slugify } from './slugify.ts'

/** Devuelve `base`, o `base-2`, `base-3`… si ya existe. */
async function uniqueSlug(base: string): Promise<string> {
  const pattern = new RegExp(`^${base}(?:-([0-9]+))?$`) // base solo contiene [a-z0-9-]: no hace falta escapar
  const taken = await Skill.find({ slug: { $regex: pattern } }, { slug: 1 }).lean()
  if (taken.length === 0) return base
  const max = Math.max(...taken.map((s) => Number(pattern.exec(s.slug)?.[1] ?? 1)))
  return `${base}-${max + 1}`
}

export function skillsRouter(jwtSecret: string) {
  const router = Router()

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

  return router
}
