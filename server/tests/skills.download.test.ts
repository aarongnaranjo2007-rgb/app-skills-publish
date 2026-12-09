import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { Skill } from '../src/skills/skill.model.ts'
import { testApp } from './helpers/app.ts'
import { useTestDb } from './helpers/mongo.ts'
import { createSkill, publishSkill } from './helpers/skills.ts'
import { signUp } from './helpers/users.ts'

useTestDb()
const app = testApp()

let author: Awaited<ReturnType<typeof signUp>>
beforeEach(async () => {
  author = await signUp(app)
})

const download = (slug: string, cookie?: string) => {
  const req = request(app).get(`/api/skills/${slug}/download`).buffer(true).parse((res, cb) => {
    let data = ''
    res.on('data', (c: Buffer) => (data += c.toString('utf8')))
    res.on('end', () => cb(null, data))
  })
  return cookie ? req.set('Cookie', cookie) : req
}

describe('GET /api/skills/:slug/download', () => {
  it('200 con el .md como adjunto, frontmatter y cabeceras seguras', async () => {
    const { slug } = await publishSkill(app, author.cookie)
    const res = await download(slug)

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toBe('text/markdown; charset=utf-8')
    expect(res.headers['content-disposition']).toBe(`attachment; filename="${slug}.md"`)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.body).toMatch(/^---\nname: "Revisor de PRs"\n/)
    expect(res.body).toContain(`author: "${author.username}"`)
    expect(res.body).toContain('# Revisor')
  })

  it('cada descarga incrementa downloads', async () => {
    const { slug } = await publishSkill(app, author.cookie)
    await Promise.all([download(slug), download(slug), download(slug)])
    expect((await Skill.findOne({ slug }).lean())!.downloads).toBe(3)
  })

  it('descargar no cambia updatedAt (regresión #41)', async () => {
    const { slug } = await publishSkill(app, author.cookie)
    const before = (await Skill.findOne({ slug }).lean())!.updatedAt
    await new Promise((r) => setTimeout(r, 20))
    await download(slug)
    const after = await Skill.findOne({ slug }).lean()
    expect(after!.downloads).toBe(1)
    expect(after!.updatedAt.getTime()).toBe(before.getTime())
  })

  it('404 con un borrador, incluso para su autor', async () => {
    const { slug } = await createSkill(app, author.cookie)
    expect((await download(slug, author.cookie)).status).toBe(404)
    expect((await Skill.findOne({ slug }).lean())!.downloads).toBe(0)
  })

  it('404 si no existe y 400 con slug inválido', async () => {
    expect((await download('no-existe')).status).toBe(404)
    expect((await download('NO_VALIDO')).status).toBe(400)
  })
})
