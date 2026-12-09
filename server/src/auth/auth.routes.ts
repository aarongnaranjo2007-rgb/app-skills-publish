import { Router } from 'express'
import { toPublicUser, User } from '../users/user.model.ts'
import { registerSchema } from './auth.schemas.ts'
import { hashPassword } from './password.ts'
import { type SessionConfig, startSession } from './session.ts'

export function authRouter(cfg: SessionConfig) {
  const router = Router()

  router.post('/register', async (req, res) => {
    const { username, email, password } = registerSchema.parse(req.body)
    const user = await User.create({ username, email, passwordHash: await hashPassword(password) })
    await startSession(res, String(user._id), cfg)
    res.status(201).json(toPublicUser(user))
  })

  return router
}
