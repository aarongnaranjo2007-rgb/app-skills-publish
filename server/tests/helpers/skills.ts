import request from 'supertest'
import type { testApp } from './app.ts'

export const validSkill = {
  title: 'Revisor de PRs',
  description: 'Revisa pull requests buscando bugs y fallos de seguridad.',
  content: '# Revisor\n\nEres un revisor de código **estricto**.',
  tags: ['Code-Review', 'security', 'security'],
}

/** Crea una Skill (borrador) con la sesión dada y devuelve el body de la respuesta. */
export async function createSkill(app: ReturnType<typeof testApp>, cookie: string, override: object = {}) {
  const res = await request(app).post('/api/skills').set('Cookie', cookie).send({ ...validSkill, ...override })
  if (res.status !== 201) throw new Error(`createSkill: ${res.status} ${JSON.stringify(res.body)}`)
  return res.body
}

/** Crea y publica una Skill. */
export async function publishSkill(app: ReturnType<typeof testApp>, cookie: string, override: object = {}) {
  const skill = await createSkill(app, cookie, override)
  const res = await request(app).post(`/api/skills/${skill.slug}/publish`).set('Cookie', cookie)
  if (res.status !== 200) throw new Error(`publishSkill: ${res.status} ${JSON.stringify(res.body)}`)
  return res.body
}
