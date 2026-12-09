---
title: Arquitectura
---

# Arquitectura

## Stack
| Capa | Tecnología |
|------|------------|
| Frontend (`client/`) | React + Vite + TypeScript · Sass con ITCSS + BEM |
| Backend (`server/`) | Node.js 24 (TypeScript nativo) + Express 5 · `helmet` |
| BD | MongoDB + Mongoose · validación con Zod |
| Auth | JWT en cookie `httpOnly` + bcrypt |
| Tests | Vitest + Supertest + mongodb-memory-server |

## Estructura
```
api/index.ts        → función serverless de Vercel (conecta BD y delega en la app)
server/src/app.ts   → createApp(): Express sin efectos (testeable)
server/src/index.ts → arranque local / Docker (lee env, conecta BD, escucha)
server/src/env.ts   → validación de variables de entorno con Zod
client/src          → SPA React; estilos en client/src/styles (ITCSS)
```

## Entornos
| Entorno | Rama | Dónde | BD |
|---------|------|-------|----|
| local | cualquiera | `npm run dev` o `docker compose up` | `skills_dev` |
| staging | `develop` y PR | Vercel Preview · imagen `ghcr.io/…:develop` | `skills_staging` |
| producción | `main` (tags `vX.Y.Z`) | Vercel Production · imagen `:latest` | `skills_prod` |

## CI/CD
| Workflow | Cuándo | Qué hace |
|----------|--------|----------|
| `ci.yml` (`lint-test-build`) | PR y push a `develop`/`main` | lint, tests, build (check obligatorio) |
| `docker.yml` | PR, push y tags | build de la imagen, smoke test con compose, push a GHCR |
| `pages.yml` | push a `develop`/`main` que toque `docs/` | publica esta documentación |
| `codeql.yml` | PR y semanal | análisis estático de seguridad |
| `release.yml` | tag `vX.Y.Z` | GitHub Release con notas generadas |
