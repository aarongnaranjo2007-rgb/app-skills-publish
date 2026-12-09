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
| POST | `/api/auth/login` | — | `{ email, password }` → 200 con el usuario + cookie. 401 genérico; 429 tras 10 fallos en 15 min por IP | ✅ |
| POST | `/api/auth/logout` | — | Borra la cookie → 204 | ✅ |
| GET | `/api/auth/me` | ✔ | Usuario de la sesión → 200; 401 sin sesión válida | ✅ |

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
