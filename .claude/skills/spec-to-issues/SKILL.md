---
name: spec-to-issues
description: Transforma requisitos o una descripción funcional en historias de usuario, criterios de aceptación y subtareas listas para GitHub Issues. Úsala al planificar una funcionalidad o una fase del proyecto.
---

# Spec → Issues

## Pasos
1. Extrae los actores (visitante, usuario registrado, autor, admin) y sus objetivos.
2. Divide en historias **pequeñas e independientes** (1-3 días de trabajo cada una).
3. Ordena por dependencias y marca el MVP.
4. Para cada historia genera el bloque siguiente (compatible con `.github/ISSUE_TEMPLATE/feature.md`).

## Formato por Issue
```markdown
### [Título corto en imperativo]
**Labels:** feature | bug | chore · área (frontend/backend/db/ci) · prioridad (P1-P3)
**Rama:** feature/<id>-nombre-corto

**Historia:** Como <actor>, quiero <acción> para <beneficio>.

**Criterios de aceptación**
- [ ] Dado <contexto>, cuando <acción>, entonces <resultado>.
- [ ] Caso de error: <input inválido> → <respuesta esperada>.
- [ ] Seguridad: <validación / autorización / sanitización aplicable>.

**Subtareas**
- [ ] Test(s) que fallan primero
- [ ] Implementación
- [ ] Documentación si aplica

**Depende de:** #<id> (o "ninguna")
```

## Reglas
- Cada criterio debe ser verificable con un test.
- Nada de historias técnicas vagas ("mejorar el código"): siempre un resultado observable.
