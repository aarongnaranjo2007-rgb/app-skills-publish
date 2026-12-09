import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from '../http/errors.ts'
import { toPublicUser, User } from '../users/user.model.ts'
import { loginSchema, registerSchema } from './auth.schemas.ts'
import { requireAuth } from './middleware.ts'
import { hashPassword, verifyPassword } from './password.ts'
import { endSession, type SessionConfig, startSession } from './session.ts'

// Hash de una contraseña aleatoria: si el email no existe se compara igualmente, para
// que el tiempo de respuesta no revele qué emails están registrados.
const DUMMY_HASH = '$2b$12$.IzQnomQnk7XHmZvVolJoOw2lmKC97cOMK80CAcvsNbGpKKs9bPt6'

export function authRouter(cfg: SessionConfig) {
  const router = Router()

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Prueba de nuevo en unos minutos.' },
  })

  router.post('/register', async (req, res) => {
    const { username, email, password } = registerSchema.parse(req.body)
    const user = await User.create({ username, email, passwordHash: await hashPassword(password) })
    await startSession(res, String(user._id), cfg)
    res.status(201).json(toPublicUser(user))
  })

  router.post('/login', loginLimiter, async (req, res) => {
    const { email, password } = loginSchema.parse(req.body)
    const user = await User.findOne({ email: { $eq: email } }).select('+passwordHash').lean()
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
    if (!user || !ok) throw new HttpError(401, 'Email o contraseña incorrectos')
    await startSession(res, String(user._id), cfg)
    res.json(toPublicUser(user))
  })

  router.post('/logout', (_req, res) => {
    endSession(res, cfg)
    res.status(204).end()
  })

  router.get('/me', requireAuth(cfg.jwtSecret), (req, res) => {
    res.json(req.user)
  })

  return router
}
