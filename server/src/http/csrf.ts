import type { RequestHandler } from 'express'
import { HttpError } from './errors.ts'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Rechaza (403) las escrituras que un navegador manda desde otra web. Complementa la cookie
 * SameSite=Lax y el 415 de requireJson. Sin estas cabeceras (curl, servidor a servidor) no hay
 * cookie de un navegador que robar, así que se deja pasar.
 */
export const csrfProtection: RequestHandler = (req, _res, next) => {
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
