---
name: tdd-cycle
description: Aplica un ciclo Red-Green-Refactor estricto al implementar lógica nueva o cambiar comportamiento. Úsala en toda tarea de implementación con lógica no trivial.
---

# Ciclo TDD

Repite por cada comportamiento (uno a la vez):

## 1. RED
- Escribe **un** test que describa el comportamiento esperado.
- Ejecútalo y confirma que **falla por el motivo correcto** (no por un error de sintaxis o import).
- Commit opcional: `test: <comportamiento>`.

## 2. GREEN
- Escribe el **mínimo** código de producción que haga pasar ese test. Nada más.
- Ejecuta el test y luego los tests afectados del módulo.
- Commit: `feat: ...` o `fix: ...`.

## 3. REFACTOR
- Elimina duplicación y mejora nombres **sin cambiar comportamiento**, con los tests en verde.
- Commit si hay cambios: `refactor: ...`.

## Reglas
- Prohibido escribir código de producción sin un test rojo que lo justifique.
- Incluye al menos un caso límite y un caso de error por funcionalidad.
- Al terminar: lint + suite completa + build (Definition of Done).
