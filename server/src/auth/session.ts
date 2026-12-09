import type { CookieOptions, Response } from 'express'
import { jwtVerify, SignJWT } from 'jose'

export const SESSION_COOKIE = 'session'
const MAX_AGE_S = 7 * 24 * 60 * 60

export interface SessionConfig {
  jwtSecret: string
  secureCookies: boolean
}

const key = (secret: string) => new TextEncoder().encode(secret)

export function signSession(userId: string, secret: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(key(secret))
}

/** Devuelve el id de usuario o null si el token no es válido, ha caducado o usa otro algoritmo. */
export async function verifySession(token: string, secret: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ['HS256'] })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

const cookieOptions = (secure: boolean): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure,
  path: '/',
})

export async function startSession(res: Response, userId: string, cfg: SessionConfig) {
  const token = await signSession(userId, cfg.jwtSecret)
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(cfg.secureCookies), maxAge: MAX_AGE_S * 1000 })
}

export function endSession(res: Response, cfg: SessionConfig) {
  res.clearCookie(SESSION_COOKIE, cookieOptions(cfg.secureCookies))
}
