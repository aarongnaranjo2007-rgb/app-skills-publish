---
name: root-cause-analyzer
description: Diagnostica un bug formulando 2-3 hipótesis basadas en logs y trazas antes de editar código, y añade un test de regresión. Úsala ante cualquier error, test fallido o comportamiento inesperado.
---

# Root Cause Analyzer

## 1. Recoge evidencia (sin editar nada)
- Mensaje de error exacto, stack trace, logs, pasos de reproducción, entorno.
- Localiza el código implicado con `grep` a partir de la traza.

## 2. Hipótesis
Formula **2-3 hipótesis** concretas:

| # | Hipótesis | Evidencia a favor | Cómo confirmarla/descartarla |
|---|-----------|-------------------|------------------------------|

Verifícalas una a una (lectura del código, log adicional temporal, test). Quédate con la que explique **toda** la evidencia.

## 3. Reproduce
Escribe un test que falle reproduciendo el bug. Sin test rojo no hay fix.

## 4. Arregla la causa raíz
- Busca con grep todos los llamadores de la función que tocas.
- Arregla una sola vez en el código compartido, no en cada síntoma.
- Elimina los logs temporales.

## 5. Cierra
- El test de regresión pasa; la suite completa pasa.
- Commit `fix: <causa raíz>` con `Closes #<id>`.
- Informe: causa raíz (1-2 líneas), hipótesis descartadas y por qué, riesgos residuales.
