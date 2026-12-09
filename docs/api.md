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
