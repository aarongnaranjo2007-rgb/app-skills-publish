# Skills Hub

Plataforma web comunitaria para crear, editar, publicar, filtrar y descargar *Skills* para agentes de IA. Proyecto de 2º DAW.

Stack, reglas y convenciones: [CLAUDE.md](CLAUDE.md) · Documentación: https://aarongnaranjo2007-rgb.github.io/app-skills-publish/

## Arranque local
```bash
npm ci
cp server/.env.example server/.env   # rellena MONGODB_URI y JWT_SECRET
npm run dev -w server                 # API en http://localhost:3000
npm run dev -w client                 # Web en http://localhost:5173
```

## Arranque con Docker
```bash
cp server/.env.example server/.env   # rellena JWT_SECRET (MONGODB_URI lo fija compose)
docker compose up --build            # app + MongoDB en http://localhost:3000
```
La imagen se publica en GHCR: `ghcr.io/aarongnaranjo2007-rgb/app-skills-publish:develop` (rama `develop`), `:latest` y `:X.Y.Z` (releases de `main`).

## Flujo de trabajo
- `main`: producción (solo releases etiquetadas `vX.Y.Z`).
- `develop`: integración; todas las PR van aquí.
- Ramas `feature/<issue>-…`, `fix/<issue>-…` y `chore/<issue>-…` desde `develop`. Backlog: [docs/backlog.md](docs/backlog.md).

## Calidad
```bash
npm run lint && npm test && npm run build
```

## Despliegue (Vercel + MongoDB Atlas)
1. En Atlas crea un cluster M0 y dos bases de datos: `skills_staging` y `skills_prod`. En *Network Access* permite `0.0.0.0/0` (Vercel no tiene IP fija).
2. En Vercel: **Add New Project** → importa este repo → *Root Directory* = raíz (usa `vercel.json`).
3. *Settings → Environment Variables*:
   - **Production**: `MONGODB_URI` (→ `skills_prod`), `JWT_SECRET`, `NODE_ENV=production`
   - **Preview** (staging): `MONGODB_URI` (→ `skills_staging`), otro `JWT_SECRET`, `NODE_ENV=production`
4. Cada PR genera un despliegue de staging; cada merge a `main`, el de producción. Comprueba `/api/health`.
