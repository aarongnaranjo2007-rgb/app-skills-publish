---
title: Contribuir
---

# Contribuir

## Flujo Git
- `main` = producción. Solo recibe la PR de release desde `develop`, etiquetada `vX.Y.Z`.
- `develop` = integración, protegida (PR + check `lint-test-build`).
- Ramas `feature/<issue>-nombre`, `fix/<issue>-nombre` o `chore/<issue>-nombre` desde `develop`; PR contra `develop` con la plantilla y *squash merge*.
- Commits con Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`, `ci:`, `docs:`, `refactor:`).

## Antes de abrir una PR
```bash
npm run lint && npm test && npm run build
```

## Definition of Done
1. Linter en verde.
2. Tests unitarios y de integración en verde (incluidos los nuevos).
3. Build sin errores.
4. PR con la plantilla completa, CI en verde y preview de staging funcionando.

## Convenciones
Ver [CLAUDE.md](https://github.com/aarongnaranjo2007-rgb/app-skills-publish/blob/develop/CLAUDE.md): validación Zod de todo input, imports `.ts`, ITCSS + BEM con tokens, sanitizado XSS del Markdown y cero secretos en el repo.
