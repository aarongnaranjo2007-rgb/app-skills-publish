---
title: API REST
---

# API REST

Base: `/api`. Todas las respuestas son JSON salvo la descarga (`text/markdown`).

## Errores
```json
{ "error": "Mensaje legible", "details": [ /* issues de Zod, solo en 400 */ ] }
```
| Código | Cuándo |
|--------|--------|
| 400 | Validación fallida (body, params o query) |
| 401 | Sin sesión o token inválido |
| 403 | Autenticado pero no eres el autor |
| 404 | No existe (o es un borrador ajeno) |
| 409 | Duplicado (email, username) |
| 422 | Transición no permitida (publicar vacía) |
| 429 | Demasiados intentos |

## Endpoints

| Método | Ruta | Auth | Descripción | Estado |
|--------|------|------|-------------|--------|
| GET | `/api/health` | — | Comprobación de vida | ✅ |
| POST | `/api/auth/register` | — | Registro `{ username, email, password }` → 201 `{ id, username, email }` + cookie `session` | ✅ |

## Sesión
- Cookie `session` con un JWT HS256 (7 días): `HttpOnly`, `SameSite=Lax` y `Secure` en producción. No se expone a JavaScript.
- Las peticiones `POST`/`PUT`/`PATCH` con cuerpo deben ser `application/json` (si no → 415). Junto con `SameSite`, impide CSRF desde formularios de otras webs.

## Validación
| Campo | Regla |
|-------|-------|
| `username` | 3-30 caracteres `[a-z0-9_-]` |
| `email` | email válido, máx. 254; se guarda en minúsculas |
| `password` | mín. 8 caracteres, máx. 72 bytes (límite de bcrypt) |

Los campos desconocidos se rechazan (400).
