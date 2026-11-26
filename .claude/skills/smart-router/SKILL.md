---
name: smart-router
description: Evalúa la dificultad de una petición y la delega al subagente con el modelo adecuado (haiku, sonnet u opus). Úsala al recibir cualquier tarea nueva antes de empezar a trabajar.
---

# Smart Router

## 1. Lectura quirúrgica
Antes de clasificar, localiza el alcance con `grep`/`glob`. No abras archivos completos ni carpetas prohibidas por `CLAUDE.md`.

## 2. Clasifica

| Señal | Nivel | Subagente (modelo) |
|-------|-------|--------------------|
| Buscar, explicar, docs, typo, boilerplate, 1 archivo trivial | Bajo | `explorer` (haiku) |
| Implementar un Issue claro, añadir tests | Medio | `developer` / `qa-tester` (sonnet) |
| CI/CD, Docker, entorno, despliegue | Medio | `devops` (sonnet) |
| Diseño nuevo, modelo de datos, API, desglose de requisitos | Alto | `architect` (opus) |
| Bug sin causa clara, fallo intermitente, auditoría de seguridad | Alto | `debugger` (opus) |

Ante la duda entre dos niveles, elige el **inferior** y escala si el subagente lo pide.

## 3. Delega
Pasa al subagente: objetivo en 1-2 frases, archivos/rutas ya localizados, Issue vinculado y criterio de terminado (Definition of Done de `CLAUDE.md`).

## 4. Cadena típica de una feature
`architect` (diseño + Issues) → `developer` con `tdd-cycle` → `qa-tester` (edge cases) → `pr-self-review`.
