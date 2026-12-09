import { createHmac } from 'node:crypto'
import type { RequestHandler } from 'express'
import { doubleCsrf } from 'csrf-csrf'
import { SESSION_COOKIE } from '../auth/session.ts'
import { HttpError } from './errors.ts'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Defensa 1 (sin estado): rechaza (403) las escrituras que un navegador manda desde otra web,
 * mirando Sec-Fetch-Site y Origin. Sin esas cabeceras (curl, servidor a servidor) se deja pasar:
 * de eso se encarga el token CSRF.
 */
export const rejectCrossSite: RequestHandler = (req, _res, next) => {
  if (SAFE.has(req.method)) return next()

  if (req.get('sec-fetch-site') === 'cross-site') {
    return next(new HttpError(403, 'Petición de otro origen'))
  }
  const origin = req.get('origin')
  if (origin && origin !== 'null') {
    let host: string
    try {
      host = new URL(origin).host
    } catch {
      return next(new HttpError(403, 'Origin no válido'))
    }
    // req.host respeta X-Forwarded-Host (trust proxy): el host que ve el navegador, no el del proxy.
    // Un formulario o fetch de otra web no puede fijar esa cabecera sin preflight CORS, que no concedemos.
    if (host !== req.host) return next(new HttpError(403, 'Petición de otro origen'))
  } else if (origin === 'null') {
    return next(new HttpError(403, 'Petición de otro origen'))
  }
  next()
}

export const CSRF_HEADER = 'x-csrf-token'

/**
 * Defensa 2: token double-submit firmado (csrf-csrf). El cliente pide `GET /api/csrf-token`, que fija
 * una cookie httpOnly y devuelve el token; en cada escritura lo reenvía en la cabecera X-CSRF-Token.
 * El token va ligado a la cookie de sesión: al iniciar o cerrar sesión hay que pedir otro.
 */
export function createCsrfProtection({ jwtSecret, secureCookies }: { jwtSecret: string; secureCookies: boolean }) {
  // Secreto propio derivado del de JWT: no reutiliza la misma clave para dos usos.
  const secret = createHmac('sha256', jwtSecret).update('csrf-token-v1').digest('hex')

  const { doubleCsrfProtection, generateCsrfToken } = doubleCsrf({
    getSecret: () => secret,
    getSessionIdentifier: (req) => req.cookies?.[SESSION_COOKIE] ?? '',
    // El prefijo __Host- exige HTTPS: solo en producción.
    cookieName: secureCookies ? '__Host-csrf' : 'csrf',
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' },
    getCsrfTokenFromRequest: (req) => req.get(CSRF_HEADER),
  })

  const tokenRoute: RequestHandler = (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json({ token: generateCsrfToken(req, res, { overwrite: true }) })
  }

  return { doubleCsrfProtection, tokenRoute }
}
