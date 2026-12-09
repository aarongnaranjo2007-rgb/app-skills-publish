import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Rechaza con 415 los POST/PUT/PATCH con body que no sea JSON: un formulario de otra web no puede falsificar la petición (CSRF). */
export const requireJson: RequestHandler = (req, _res, next) => {
  const hasBody = Number(req.headers['content-length'] ?? 0) > 0 || req.headers['transfer-encoding'] !== undefined
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && hasBody && !req.is('application/json')) {
    return next(new HttpError(415, 'El cuerpo debe ser JSON'))
  }
  next()
}

const DUPLICATE_MESSAGES: Record<string, string> = {
  email: 'Ese email ya está registrado',
  username: 'Ese nombre de usuario ya está en uso',
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Datos inválidos', details: err.issues })
  }
  if (err?.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({ error: 'Token CSRF inválido o caducado', code: 'CSRF_INVALID' })
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message })
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue ?? err.keyPattern ?? {})[0] ?? ''
    return res.status(409).json({ error: DUPLICATE_MESSAGES[field] ?? 'Recurso duplicado' })
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON mal formado' })
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Cuerpo demasiado grande' })
  }
  console.error(err)
  res.status(500).json({ error: 'Error interno' })
}
