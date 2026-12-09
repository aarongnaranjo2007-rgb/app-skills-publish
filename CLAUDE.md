# CLAUDE.md: Reglas innegociables del proyecto

## Contexto
Plataforma web comunitaria donde los usuarios crean, editan, publican, filtran y descargan **Skills** para agentes de IA (Markdown + metadatos). Proyecto de 2º DAW.

## Stack
Monorepo con npm workspaces y Node >= 24 (ejecuta TypeScript de forma nativa, sin paso de compilación).

| Capa | Tecnología |
|------|------------|
| Frontend (`client/`) | React + Vite + TypeScript · Sass (`sass-embedded`) con **ITCSS + BEM** |
| Backend (`server/`) | Node.js + Express + TypeScript · `helmet` |
| BD | MongoDB (Atlas en staging y producción) + **Mongoose** · validación con **Zod** |
| Auth | JWT propio + `bcrypt` (OAuth de GitHub: mejora futura) |
| Tests | Vitest + Supertest + `mongodb-memory-server` |
| Lint | `oxlint` |
| Despliegue | Vercel: estáticos de `client/dist` y API serverless en `api/index.ts` → `server/src/app.ts` |

**Entornos:** `local` (server/.env o `docker compose`) · **staging** = Vercel *Preview* (`develop` y cada PR, BD `skills_staging`) · **producción** = Vercel *Production* (`main`, BD `skills_prod`). Las variables se configuran por entorno en Vercel.

**Comandos** (desde la raíz): `npm run lint` · `npm test` · `npm run build` · por workspace: `npm run <script> -w server` / `-w client` · dev: `npm run dev -w server` + `npm run dev -w client` (Vite redirige `/api` a `:3000`).

### Convenciones backend
- Imports relativos con extensión `.ts` explícita (`./app.ts`). Solo sintaxis TS borrable (sin `enum`, sin `namespace`).
- Toda entrada (body, params, query, env) se valida con un esquema **Zod** antes de tocar Mongoose.
- `app.ts` no conecta a la BD ni lee env (así es testeable); la conexión se hace en `index.ts` (local) y `api/index.ts` (Vercel).
- Los tests de integración usan `mongodb-memory-server`; nunca una BD real.

### Convenciones CSS (ITCSS + BEM)
- Capas en `client/src/styles/` en este orden: `01-settings` → `02-tools` → `03-generic` → `04-elements` → `05-objects` → `06-components` → `07-utilities`. Se importan solo desde `main.scss` con `@use`.
- Prefijos: `o-` objetos, `c-` componentes, `u-` utilidades. BEM: `.c-bloque__elemento--modificador`.
- Settings y tools no generan CSS. Sin IDs ni anidación más allá de `&__` y `&--`. `!important` solo en utilities.
- Valores con las custom properties de `01-settings/_tokens.scss`; nada de colores o espaciados sueltos.

## Flujo Git (GitFlow simplificado)
- **`main` = producción.** Solo recibe la PR de release desde `develop` (o un `hotfix/*`) al lanzar una versión, etiquetada `vX.Y.Z`. Prohibido el push directo.
- **`develop` = integración.** Rama base de todo el trabajo; protegida (PR + check `lint-test-build`, sin push directo). Todo entra por Pull Request con la plantilla completa y *squash merge*.
- Ramas: `feature/<id-issue>-nombre-corto`, `fix/<id-issue>-nombre-corto` o `chore/<id-issue>-nombre-corto`, creadas desde `develop` actualizado.
- Commits atómicos con **Conventional Commits**: `feat:`, `fix:`, `test:`, `chore:`, `ci:` (más `docs:` y `refactor:`). Un cambio lógico por commit.
- La PR enlaza su Issue (`Closes #<id>`) y pasa `pr-self-review` antes de abrirse.

## Definition of Done
Una tarea **no** está terminada hasta que:
1. El linter está en verde.
2. Los tests unitarios y de integración pasan (incluidos los nuevos).
3. El build termina sin errores.
4. La PR tiene la plantilla completa, el CI (`lint-test-build`) en verde y el *preview* de Vercel (staging) funciona.

## Seguridad por defecto
- Validación estricta de **todo** input en el servidor (esquema + tipos + longitudes). El cliente valida solo por UX.
- El Markdown de las Skills se **sanitiza contra XSS** antes de renderizar (lista blanca de etiquetas, sin `<script>`, `on*`, `javascript:`).
- Consultas a BD siempre parametrizadas u ORM. Nunca concatenar SQL.
- **Cero secretos hardcodeados.** Configuración por variables de entorno; `.env*` siempre en `.gitignore`; solo se versiona `.env.example` sin valores reales.
- Autorización comprobada en servidor: solo el autor edita o borra su Skill.

## Ahorro estricto de tokens
- **Prohibido leer** `node_modules/`, `dist/`, `build/`, `.next/`, `coverage/` y archivos lock (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, etc.).
- Búsqueda quirúrgica primero (`grep`/`glob`); abrir solo los rangos de líneas necesarios.
- Respuestas directas. No repetir código que no ha cambiado; mostrar solo el diff relevante.
- Ejecutar primero solo los tests afectados; la suite completa al final, antes de la PR.

## Delegación
Usa la skill `smart-router` para elegir el subagente:

| Subagente   | Modelo | Uso |
|-------------|--------|-----|
| `explorer`  | haiku  | Búsquedas, boilerplate, docs, ajustes menores |
| `developer` | sonnet | Implementación acotada a un Issue |
| `qa-tester` | sonnet | Tests unitarios, integración, E2E, edge cases |
| `devops`    | sonnet | CI/CD, Docker, entorno, despliegue |
| `architect` | opus   | Arquitectura, modelo de datos, API, desglose en Issues |
| `debugger`  | opus   | Causa raíz y auditoría de seguridad |

Skills del proyecto: `smart-router`, `spec-to-issues`, `tdd-cycle`, `root-cause-analyzer`, `pr-self-review`.
