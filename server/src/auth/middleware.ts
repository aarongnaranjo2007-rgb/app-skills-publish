import type { RequestHandler } from 'express'
import { HttpError } from '../http/errors.ts'
import { type PublicUser, toPublicUser, User } from '../users/user.model.ts'
import { SESSION_COOKIE, verifySession } from './session.ts'

declare global {
  // oxlint-disable-next-line typescript/no-namespace -- única forma de ampliar Express.Request
  namespace Express {
    interface Request {
      user?: PublicUser
    }
  }
}

async function userFromCookie(token: unknown, secret: string): Promise<PublicUser | null> {
  if (typeof token !== 'string' || token === '') return null
  const userId = await verifySession(token, secret)
  if (!userId || !/^[a-f\d]{24}$/i.test(userId)) return null
  const user = await User.findById(userId).lean()
  return user ? toPublicUser(user) : null
}

/** Pone `req.user` si hay una sesión válida; si no, sigue como visitante. */
export const optionalAuth =
  (secret: string): RequestHandler =>
  async (req, _res, next) => {
    req.user = (await userFromCookie(req.cookies?.[SESSION_COOKIE], secret)) ?? undefined
    next()
  }

/** Exige una sesión válida: 401 si no la hay. */
export const requireAuth =
  (secret: string): RequestHandler =>
  async (req, _res, next) => {
    const user = await userFromCookie(req.cookies?.[SESSION_COOKIE], secret)
    if (!user) return next(new HttpError(401, 'Necesitas iniciar sesión'))
    req.user = user
    next()
  }
