---
title: Backlog
---

# Backlog: Skills Hub

Desglose generado con la skill `spec-to-issues`. Los números `#N` son los que tendrán los Issues si se crean en este orden (el repo aún no tiene ninguno).

## Actores
- **Visitante**: explora, busca, lee y descarga Skills publicadas.
- **Usuario registrado**: lo anterior, más iniciar sesión y crear Skills.
- **Autor**: usuario dueño de una Skill; la edita, publica, despublica y borra.
- *(Admin: fuera del MVP.)*

## Decisiones de diseño
- **User**: `username` (3-30, `[a-z0-9_-]`, único), `email` (único, en minúsculas), `passwordHash` (bcrypt, coste 12), `createdAt`.
- **Skill**: `title` (3-80), `slug` (único, derivado del título), `description` (10-280), `content` (Markdown, máx. 50 000 caracteres), `tags` (0-10, cada uno 2-30, en minúsculas), `status` (`draft` | `published`), `author` (ref User), `downloads` (número), `publishedAt`, `createdAt` y `updatedAt`.
- **Sesión**: JWT firmado con `JWT_SECRET` (7 días), en una **cookie `httpOnly`** (`SameSite=Lax`, `Secure` en producción), nunca en `localStorage`. Contra CSRF: SameSite y exigir `Content-Type: application/json` en las peticiones que cambian datos.
- **Errores**: formato único `{ error: string, details?: ZodIssue[] }`. 400 validación · 401 sin sesión · 403 no eres el autor · 404 no existe (los borradores ajenos también dan 404) · 409 duplicado.
- **Markdown**: se guarda tal cual y se **sanitiza al renderizar** (`marked` + `DOMPurify` con lista blanca). La descarga sirve el `.md` como `text/markdown` con `Content-Disposition: attachment`, así que el navegador nunca lo ejecuta.

## Orden y MVP

```
#1 chore audit
#2 register ─► #3 login/me ─► #4 crear skill ─► #5 detalle ─► #6 editar/borrar ─► #7 publicar
                                                                 ├─► #8 listado/filtros
                                                                 ├─► #9 descarga
                                                                 └─► #10 mis skills
#11 base frontend ─► #12 login/registro ─► #13 explorar ─► #14 detalle ─► #15 editor ─► #16 panel mis skills
```
Infraestructura (se hace primero): #17 develop + CI ─► #18 Docker ─► #19 GitHub Pages ─► #20 seguridad de la cadena (Dependabot, CodeQL, release)

**MVP (P1):** de #2 a #9, de #11 a #15, #17 y #18. **P2:** #1, #10, #16, #19 y #20. **P3 (mejoras futuras):** OAuth de GitHub, valoraciones, admin y moderación.

---

### #1 Actualizar mongodb-memory-server a v12
**Labels:** chore · ci · P2
**Rama:** `fix/1-audit-mongodb-memory-server`

**Historia:** Como equipo, quiero que `npm audit` no tenga vulnerabilidades críticas para que el CI y las dependencias sean seguras.

**Criterios de aceptación**
- [ ] Dado el repo actualizado, cuando ejecuto `npm audit --audit-level=critical`, entonces sale con código 0.
- [ ] Los tests existentes (`health`, `env`, `db`) siguen en verde.
- [ ] El CI añade el paso `npm audit --audit-level=critical`.

**Subtareas**
- [ ] Subir `mongodb-memory-server` a `^12` y revisar los cambios incompatibles
- [ ] Añadir el paso de audit al workflow

**Depende de:** ninguna

---

### #2 Registrar usuarios
**Labels:** feature · backend · db · P1
**Rama:** `feature/2-auth-register`

**Historia:** Como visitante, quiero crear una cuenta con usuario, email y contraseña para poder publicar Skills.

**Criterios de aceptación**
- [ ] Dado un body válido, cuando hago `POST /api/auth/register`, entonces recibo 201 con `{ id, username, email }`, sin `passwordHash`, y una cookie de sesión `httpOnly`.
- [ ] Caso de error: email o username repetido → 409; email mal formado, contraseña de menos de 8 o más de 72 caracteres, o username inválido → 400 con `details`.
- [ ] Seguridad: la contraseña se guarda con bcrypt (nunca en claro); los campos desconocidos del body se rechazan (`z.strictObject`); el email se normaliza a minúsculas.

**Subtareas**
- [ ] Tests de integración con Supertest y mongodb-memory-server (rojo primero)
- [ ] Modelo `User`, esquema Zod `registerSchema`, ruta y handler de errores común
- [ ] Middleware de errores (Zod a 400, duplicado de Mongo a 409)

**Depende de:** ninguna

---

### #3 Iniciar y cerrar sesión, y consultar el usuario actual
**Labels:** feature · backend · P1
**Rama:** `feature/3-auth-login`

**Historia:** Como usuario registrado, quiero iniciar sesión y que la app me reconozca para gestionar mis Skills.

**Criterios de aceptación**
- [ ] Dadas unas credenciales correctas, cuando hago `POST /api/auth/login`, entonces recibo 200 y la cookie con el JWT.
- [ ] Dada una sesión válida, cuando hago `GET /api/auth/me`, entonces recibo mis datos públicos; sin cookie, o con un token caducado o manipulado → 401.
- [ ] `POST /api/auth/logout` borra la cookie (204).
- [ ] Caso de error: email inexistente o contraseña incorrecta → 401 con el **mismo mensaje** en ambos casos (no se revela qué usuarios existen).
- [ ] Seguridad: límite de 10 intentos de login cada 15 minutos por IP → 429; el JWT solo acepta el algoritmo HS256.

**Subtareas**
- [ ] Tests: login correcto o incorrecto, token caducado, token manipulado, rate limit
- [ ] Middleware `requireAuth` (pone `req.user`) y `optionalAuth`
- [ ] Añadir `jsonwebtoken`, `cookie-parser` y `express-rate-limit`

**Depende de:** #2

---

### #4 Crear una Skill como borrador
**Labels:** feature · backend · db · P1
**Rama:** `feature/4-skill-create`

**Historia:** Como usuario registrado, quiero crear una Skill (título, descripción, etiquetas y Markdown) para empezar a redactarla sin hacerla pública todavía.

**Criterios de aceptación**
- [ ] Dada una sesión y un body válido, cuando hago `POST /api/skills`, entonces recibo 201 con la Skill en `status: "draft"`, mi usuario como `author` y un `slug` generado.
- [ ] Dos Skills con el mismo título generan slugs distintos (`mi-skill`, `mi-skill-2`).
- [ ] Caso de error: sin sesión → 401; título, descripción o etiquetas fuera de rango, o contenido de más de 50 000 caracteres → 400.
- [ ] Seguridad: `author`, `status`, `downloads` y `slug` **no** se aceptan desde el body (los fija el servidor).

**Subtareas**
- [ ] Tests unitarios de `slugify` y tests de integración de la ruta
- [ ] Modelo `Skill` con índices (`slug` único; texto en `title`, `description` y `tags`)
- [ ] Esquema Zod `skillInputSchema`

**Depende de:** #3

---

### #5 Ver el detalle de una Skill
**Labels:** feature · backend · P1
**Rama:** `feature/5-skill-detail`

**Historia:** Como visitante, quiero ver una Skill publicada por su slug para leerla antes de descargarla.

**Criterios de aceptación**
- [ ] Dada una Skill publicada, cuando hago `GET /api/skills/:slug`, entonces recibo 200 con los datos y el autor (`username`).
- [ ] Dado un borrador, si lo pide su autor → 200; si lo pide otro usuario o un visitante → 404.
- [ ] Caso de error: un slug con formato inválido → 400; uno inexistente → 404.

**Subtareas**
- [ ] Tests de integración: publicado, borrador propio, borrador ajeno, inexistente
- [ ] Ruta con `optionalAuth`

**Depende de:** #4

---

### #6 Editar y borrar mis Skills
**Labels:** feature · backend · P1
**Rama:** `feature/6-skill-update-delete`

**Historia:** Como autor, quiero editar o borrar mis Skills para mantenerlas al día.

**Criterios de aceptación**
- [ ] Dado que soy el autor, cuando hago `PATCH /api/skills/:slug` con campos parciales válidos, entonces recibo 200 con los cambios y `updatedAt` actualizado.
- [ ] Dado que soy el autor, cuando hago `DELETE /api/skills/:slug`, entonces recibo 204 y luego el `GET` da 404.
- [ ] Caso de error: no soy el autor → 403; sin sesión → 401; un body inválido o vacío → 400.
- [ ] Seguridad: la autorización se comprueba en el servidor comparando `author` con `req.user.id`; `author` y `downloads` no se pueden modificar.

**Subtareas**
- [ ] Tests: el autor edita o borra; otro usuario recibe 403
- [ ] Middleware o helper `loadOwnedSkill`

**Depende de:** #5

---

### #7 Publicar y despublicar una Skill
**Labels:** feature · backend · P1
**Rama:** `feature/7-skill-publish`

**Historia:** Como autor, quiero publicar un borrador (o retirarlo) para decidir cuándo lo ve la comunidad.

**Criterios de aceptación**
- [ ] `POST /api/skills/:slug/publish` pasa la Skill a `published` y fija `publishedAt` (200); `POST /api/skills/:slug/unpublish` la devuelve a `draft`.
- [ ] Publicar una Skill que ya está publicada es idempotente (200, `publishedAt` no cambia).
- [ ] Caso de error: no soy el autor → 403; contenido de menos de 20 caracteres → 422 ("no se puede publicar vacía").

**Subtareas**
- [ ] Tests de las transiciones de estado
- [ ] Rutas que reutilizan `loadOwnedSkill`

**Depende de:** #6

---

### #8 Listar, buscar y filtrar Skills publicadas
**Labels:** feature · backend · db · P1
**Rama:** `feature/8-skill-list`

**Historia:** Como visitante, quiero buscar Skills por texto, etiqueta o autor y ordenarlas para encontrar la que necesito.

**Criterios de aceptación**
- [ ] `GET /api/skills?q=&tag=&author=&sort=recent|downloads&page=&limit=` devuelve solo Skills `published`, con `{ items, page, total, totalPages }`.
- [ ] `q` busca en título, descripción y etiquetas; `tag` y `author` filtran de forma exacta; `limit` vale 12 por defecto y como máximo 50.
- [ ] Los items no incluyen `content`, para que la respuesta sea ligera.
- [ ] Caso de error: `page` menor que 1, `limit` mayor que 50 o un `sort` desconocido → 400.
- [ ] Seguridad: los query params se validan con Zod; `q` se escapa (nunca se pasa como regex del usuario ni como objeto, lo que evita la inyección NoSQL de operadores).

**Subtareas**
- [ ] Tests: filtros combinados, paginación, que los borradores no aparezcan, intentos de inyección (`?q[$ne]=`)
- [ ] Esquema `listQuerySchema` y consulta

**Depende de:** #7

---

### #9 Descargar una Skill como .md
**Labels:** feature · backend · P1
**Rama:** `feature/9-skill-download`

**Historia:** Como visitante, quiero descargar una Skill como archivo Markdown para usarla en mi agente.

**Criterios de aceptación**
- [ ] `GET /api/skills/:slug/download` responde 200, `Content-Type: text/markdown; charset=utf-8` y `Content-Disposition: attachment; filename="<slug>.md"`.
- [ ] El archivo lleva un frontmatter YAML (`name`, `description`, `tags`, `author`) seguido del contenido.
- [ ] Cada descarga incrementa `downloads` de forma atómica (`$inc`).
- [ ] Caso de error: un borrador (incluso el propio) o un slug inexistente → 404.
- [ ] Seguridad: los valores del frontmatter se escapan (comillas y saltos de línea) y la respuesta lleva `X-Content-Type-Options: nosniff`.

**Subtareas**
- [ ] Test unitario de `toSkillFile()` (escapado del frontmatter) y de integración de la ruta
- [ ] Implementación

**Depende de:** #7

---

### #10 Listar mis Skills (incluidos los borradores)
**Labels:** feature · backend · P2
**Rama:** `feature/10-my-skills`

**Historia:** Como usuario registrado, quiero ver todas mis Skills con su estado para gestionarlas.

**Criterios de aceptación**
- [ ] `GET /api/users/me/skills` devuelve mis Skills (borradores y publicadas), ordenadas por `updatedAt` descendente, con paginación.
- [ ] Caso de error: sin sesión → 401.
- [ ] Seguridad: nunca devuelve Skills de otros usuarios.

**Subtareas**
- [ ] Tests de integración
- [ ] Ruta

**Depende de:** #4

---

### #11 Montar la base del frontend: router, layout, cliente de API y sesión
**Labels:** feature · frontend · P1
**Rama:** `feature/11-frontend-base`

**Historia:** Como usuario, quiero navegar entre páginas con una cabecera común que muestre si he iniciado sesión.

**Criterios de aceptación**
- [ ] Hay rutas `/`, `/login`, `/register`, `/skills/:slug`, `/new`, `/skills/:slug/edit` y `/me`, y las rutas desconocidas muestran una página 404.
- [ ] La cabecera (`c-header`) muestra "Entrar" o el nombre del usuario según `GET /api/auth/me`.
- [ ] `apiFetch` envía `credentials: 'include'` y convierte las respuestas de error en `ApiError` tipados.
- [ ] Las rutas privadas (`/new`, `/me`, editar) redirigen a `/login` si no hay sesión.
- [ ] Los tests del cliente se ejecutan en `npm test` (Vitest + Testing Library + jsdom).

**Subtareas**
- [ ] Configurar Vitest en `client/` y el primer test de `apiFetch`
- [ ] `react-router`, `AuthContext`, `c-header` y `o-layout` (ITCSS/BEM con tokens)

**Depende de:** ninguna (en paralelo con el backend)

---

### #12 Crear las páginas de registro e inicio de sesión
**Labels:** feature · frontend · P1
**Rama:** `feature/12-auth-pages`

**Historia:** Como visitante, quiero registrarme e iniciar sesión desde la web.

**Criterios de aceptación**
- [ ] Los formularios validan en el cliente (solo por UX) y muestran los errores 400, 401 y 409 del servidor junto a cada campo.
- [ ] Tras registrarme o iniciar sesión, voy a la página de la que venía (o a `/`) y la cabecera se actualiza.
- [ ] El botón "Salir" llama a `/api/auth/logout` y limpia la sesión.
- [ ] Accesibilidad: cada input tiene su `label`, los errores se anuncian con `aria-describedby` y el envío funciona con el teclado.

**Subtareas**
- [ ] Tests de componente (validación y errores del servidor simulados)
- [ ] Componentes `c-form`, `c-field` y `c-button`

**Depende de:** #3, #11

---

### #13 Crear la página Explorar (listado, búsqueda y filtros)
**Labels:** feature · frontend · P1
**Rama:** `feature/13-explore-page`

**Historia:** Como visitante, quiero buscar y filtrar Skills desde la portada.

**Criterios de aceptación**
- [ ] La portada muestra tarjetas (`c-skill-card`) con el título, la descripción, las etiquetas, el autor y las descargas.
- [ ] La búsqueda, la etiqueta, el orden y la página se reflejan en la URL (`?q=…`), de modo que se pueden compartir y el botón Atrás funciona.
- [ ] Hay estados de carga, vacío ("No hay Skills que coincidan") y error.
- [ ] La búsqueda espera 300 ms antes de lanzarse (debounce).

**Subtareas**
- [ ] Tests: renderizar la lista, sincronizar la URL y el estado vacío
- [ ] Componentes `c-search`, `c-skill-card` y `c-pagination`

**Depende de:** #8, #11

---

### #14 Crear la página de detalle con el Markdown sanitizado y la descarga
**Labels:** feature · frontend · P1
**Rama:** `feature/14-skill-detail-page`

**Historia:** Como visitante, quiero leer una Skill bien formateada y descargarla con un clic.

**Criterios de aceptación**
- [ ] El Markdown se renderiza con `marked` y se sanitiza con `DOMPurify` (lista blanca de etiquetas, sin `<script>`, `on*`, `javascript:` ni `<iframe>`).
- [ ] Test de XSS: un contenido con `<img src=x onerror=alert(1)>`, `[a](javascript:alert(1))` y `<script>` se renderiza sin esos vectores.
- [ ] El botón "Descargar" apunta a `/api/skills/:slug/download`.
- [ ] Si soy el autor, veo "Editar", "Publicar/Despublicar" y "Borrar" (este último con confirmación).

**Subtareas**
- [ ] Test unitario de `renderMarkdown()` con los vectores de XSS (rojo primero)
- [ ] Página y componente `c-markdown`

**Depende de:** #5, #9, #11

---

### #15 Crear el editor de Skills (crear y editar, con vista previa)
**Labels:** feature · frontend · P1
**Rama:** `feature/15-skill-editor`

**Historia:** Como usuario registrado, quiero redactar una Skill con vista previa en vivo y guardarla como borrador o publicarla.

**Criterios de aceptación**
- [ ] El formulario tiene título, descripción, etiquetas (chips, máximo 10) y el contenido en un textarea con una vista previa sanitizada (reutiliza `renderMarkdown`).
- [ ] "Guardar borrador" llama a `POST` o `PATCH`; "Publicar" guarda y luego llama a `/publish`.
- [ ] Se muestran los límites de caracteres y los errores del servidor por campo.
- [ ] Al editar una Skill ajena (403) aparece un mensaje y se redirige.

**Subtareas**
- [ ] Tests de componente
- [ ] Componentes `c-editor` y `c-tag-input`

**Depende de:** #6, #7, #14

---

### #16 Crear el panel "Mis Skills"
**Labels:** feature · frontend · P2
**Rama:** `feature/16-my-skills-page`

**Historia:** Como autor, quiero ver y gestionar todas mis Skills desde un único sitio.

**Criterios de aceptación**
- [ ] `/me` lista mis Skills con una insignia de estado (`c-badge--draft` o `--published`) y las descargas.
- [ ] Hay acciones rápidas para editar, publicar o despublicar y borrar (con confirmación), y la lista se actualiza sin recargar la página.
- [ ] Hay un estado vacío con un enlace a "Crear mi primera Skill".

**Subtareas**
- [ ] Tests de componente
- [ ] Página y componente `c-badge`

**Depende de:** #10, #15

---

### #17 Crear la rama develop con protección y CI
**Labels:** chore · ci · P1
**Rama:** `chore/17-develop-gitflow`

**Historia:** Como equipo, quiero una rama `develop` de integración protegida para que `main` quede reservada a las versiones de producción.

**Criterios de aceptación**
- [ ] Existe `develop`, creada desde `main`, y es la rama base de las PR de features y fixes.
- [ ] `develop` exige PR y el check `lint-test-build` en verde (sin push directo ni force push).
- [ ] El CI se ejecuta en cada push y PR a `develop` y `main`.
- [ ] CLAUDE.md, la plantilla de PR y el README documentan el flujo `feature/* → develop → main (release)`.

**Subtareas**
- [ ] Workflow `ci.yml` actualizado
- [ ] Protección de rama mediante la API
- [ ] Documentación

**Depende de:** ninguna

---

### #18 Empaquetar con Docker (imagen de la app y entorno con docker-compose)
**Labels:** chore · ci · P1
**Rama:** `chore/18-docker`

**Historia:** Como desarrollador, quiero levantar toda la app (API, web y MongoDB) con un solo comando y publicar una imagen reproducible.

**Criterios de aceptación**
- [ ] Un `Dockerfile` multi-stage construye el cliente y sirve los estáticos y la API desde un único contenedor Node 24, como usuario no root y con healthcheck en `/api/health`.
- [ ] `docker compose up` levanta `app` + `mongo` y la web responde en `http://localhost:3000`.
- [ ] El CI construye la imagen en cada PR; en los push a `develop` y `main` la publica en GHCR (`:develop`, `:latest`, `:sha`).
- [ ] `.dockerignore` excluye `node_modules`, `.env*`, `dist` y `.git`.

**Subtareas**
- [ ] Que el servidor sirva `client/dist` cuando exista (con un test)
- [ ] Dockerfile, compose y workflow

**Depende de:** #17

---

### #19 Publicar la documentación en GitHub Pages
**Labels:** chore · ci · P2
**Rama:** `chore/19-github-pages`

**Historia:** Como equipo, quiero un sitio de documentación público (guía, API, arquitectura y backlog) que se actualice solo.

**Criterios de aceptación**
- [ ] La carpeta `docs/` contiene el índice, la arquitectura, la referencia de la API, la guía de contribución y el backlog.
- [ ] Un workflow despliega `docs/` en GitHub Pages en cada push a `develop` o `main` que cambie `docs/`.
- [ ] El README enlaza al sitio.

**Subtareas**
- [ ] Contenido
- [ ] Workflow `pages.yml` y activar Pages

**Depende de:** #17

---

### #20 Reforzar la seguridad de la cadena: Dependabot, CodeQL y release
**Labels:** chore · ci · security · P2
**Rama:** `chore/20-supply-chain`

**Historia:** Como equipo, quiero detectar automáticamente vulnerabilidades y dependencias desactualizadas, y versionar las releases.

**Criterios de aceptación**
- [ ] Dependabot revisa cada semana npm (raíz), GitHub Actions y Docker, con `develop` como rama objetivo.
- [ ] CodeQL (JavaScript/TypeScript) se ejecuta en las PR y cada semana.
- [ ] Al hacer push de un tag `v*.*.*` en `main`, un workflow crea la GitHub Release con las notas generadas y publica la imagen `:vX.Y.Z`.

**Subtareas**
- [ ] `dependabot.yml`, `codeql.yml` y `release.yml`

**Depende de:** #17
