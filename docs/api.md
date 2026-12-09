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
| 403 | Autenticado pero no eres el autor; petición de otro origen; token CSRF ausente o inválido (`code: "CSRF_INVALID"`) |
| 404 | No existe (o es un borrador ajeno) |
| 409 | Duplicado (email, username) |
| 422 | Transición no permitida (publicar vacía) |
| 429 | Demasiados intentos |

## Endpoints

| Método | Ruta | Auth | Descripción | Estado |
|--------|------|------|-------------|--------|
| GET | `/api/health` | — | Comprobación de vida | ✅ |
| GET | `/api/csrf-token` | — | `{ token }` + cookie `csrf` (`__Host-csrf` en producción). El token se envía en `X-CSRF-Token` en cada escritura | ✅ |
| POST | `/api/auth/register` | — | Registro `{ username, email, password }` → 201 `{ id, username, email }` + cookie `session` | ✅ |
| POST | `/api/auth/login` | — | `{ email, password }` → 200 con el usuario + cookie. 401 genérico; 429 tras 10 fallos en 15 min por IP | ✅ |
| POST | `/api/auth/logout` | — | Borra la cookie → 204 | ✅ |
| GET | `/api/auth/me` | ✔ | Usuario de la sesión → 200; 401 sin sesión válida | ✅ |
| GET | `/api/skills` | — | Listado de publicadas: `?q=&tag=&author=&sort=recent\|downloads&page=&limit=` → `{ items, page, limit, total, totalPages }` (items sin `content`; `limit` ≤ 50, 12 por defecto) | ✅ |
| POST | `/api/skills` | ✔ | Crea un borrador `{ title, description, content, tags? }` → 201 con la Skill | ✅ |
| GET | `/api/skills/:slug` | opcional | Detalle con `content`. Los borradores solo los ve su autor (resto → 404) | ✅ |
| PATCH | `/api/skills/:slug` | autor | Actualización parcial (al menos un campo). El slug no cambia aunque cambie el título | ✅ |
| DELETE | `/api/skills/:slug` | autor | Borra → 204. Publicada de otro → 403; borrador de otro → 404 | ✅ |
| GET | `/api/skills/:slug/download` | — | Descarga `<slug>.md` (`text/markdown`, adjunto) con frontmatter `name/description/tags/author`; incrementa `downloads`. Solo publicadas | ✅ |
| POST | `/api/skills/:slug/publish` | autor | Publica (idempotente, fija `publishedAt`). Contenido de menos de 20 caracteres → 422 | ✅ |
| POST | `/api/skills/:slug/unpublish` | autor | Vuelve a borrador | ✅ |
| GET | `/api/users/me/skills` | ✔ | Mis Skills (borradores y publicadas) por `updatedAt` desc., `?page=&limit=` | ✅ |

## Sesión
- Cookie `session` con un JWT HS256 (7 días): `HttpOnly`, `SameSite=Lax` y `Secure` en producción. No se expone a JavaScript.
- Las peticiones `POST`/`PUT`/`PATCH` con cuerpo deben ser `application/json` (si no → 415). Junto con `SameSite`, impide CSRF desde formularios de otras webs.
- Las escrituras con `Sec-Fetch-Site: cross-site` o con un `Origin` distinto del host se rechazan con 403.
- **Token CSRF double-submit** (`POST`/`PATCH`/`DELETE`): el cliente pide `GET /api/csrf-token`, que fija una cookie `HttpOnly` firmada con HMAC y devuelve el token, y lo reenvía en la cabecera `X-CSRF-Token`. Sin token, con uno que no corresponde a la cookie o de otra sesión → 403 `{ "code": "CSRF_INVALID" }`. El token va ligado a la cookie `session`, así que tras login, registro o logout hay que pedir otro (el cliente lo hace solo y reintenta una vez si recibe `CSRF_INVALID`).
- Rate limit general: 1000 peticiones a `/api` por IP cada 15 min (429).

## Validación
| Campo | Regla |
|-------|-------|
| `username` | 3-30 caracteres `[a-z0-9_-]` |
| `email` | email válido, máx. 254; se guarda en minúsculas |
| `password` | mín. 8 caracteres, máx. 72 bytes (límite de bcrypt) |

Los campos desconocidos se rechazan (400).

## Skill
```json
{
  "id": "…", "slug": "revisor-de-prs", "title": "Revisor de PRs",
  "description": "…", "content": "# Markdown…", "tags": ["code-review"],
  "status": "draft", "downloads": 0,
  "author": { "id": "…", "username": "ada" },
  "publishedAt": null, "createdAt": "…", "updatedAt": "…"
}
```
| Campo | Regla |
|-------|-------|
| `title` | 3-80 caracteres; de él se deriva el `slug` (único: `mi-skill`, `mi-skill-2`…) |
| `description` | 10-280 caracteres |
| `content` | Markdown, máx. 50 000 caracteres (se sanitiza al renderizar, no al guardar) |
| `tags` | 0-10 etiquetas de 2-30 caracteres `[a-z0-9-]`, en minúsculas y sin duplicados |

`slug`, `author`, `status`, `downloads` y `publishedAt` los fija el servidor (enviarlos → 400).
