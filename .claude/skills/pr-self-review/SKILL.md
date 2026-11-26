---
name: pr-self-review
description: Audita el git diff de la rama actual buscando bugs, código muerto, fallos de seguridad (XSS/SQLi), secretos expuestos y falta de tests antes de abrir una Pull Request. Úsala siempre antes de crear una PR.
---

# PR Self-Review

## 1. Obtén el diff
```bash
git fetch origin main
git diff --stat origin/main...HEAD
git diff origin/main...HEAD
```
Revisa solo el diff; abre contexto adicional únicamente donde haga falta.

## 2. Checklist

**Corrección**
- [ ] Lógica correcta en casos límite (nulos, vacíos, límites de paginación).
- [ ] Errores manejados; sin excepciones tragadas en silencio.
- [ ] Llamadores de funciones modificadas actualizados.

**Código muerto y ruido**
- [ ] Sin `console.log`/prints de depuración, código comentado, imports o variables sin usar.
- [ ] Sin cambios fuera del alcance del Issue.

**Seguridad**
- [ ] Inputs validados en servidor.
- [ ] Markdown sanitizado antes de renderizar (sin `dangerouslySetInnerHTML`/`v-html`/`innerHTML` con datos sin sanitizar).
- [ ] Consultas parametrizadas; sin SQL concatenado.
- [ ] Autorización por recurso (el usuario solo modifica lo suyo).
- [ ] **Secretos:** busca en el diff `password|secret|token|api[_-]?key|BEGIN .*PRIVATE KEY`; ningún `.env` añadido.

**Tests**
- [ ] Cada comportamiento nuevo o bug arreglado tiene su test.
- [ ] Lint, tests y build en verde.

**Git**
- [ ] Nombre de rama `feature/<id>-...` o `fix/<id>-...`.
- [ ] Commits en Conventional Commits.

## 3. Resultado
Lista de hallazgos por severidad (bloqueante / mejora / nit) con `archivo:línea`. Arregla los bloqueantes antes de abrir la PR y rellena `.github/PULL_REQUEST_TEMPLATE.md`.
