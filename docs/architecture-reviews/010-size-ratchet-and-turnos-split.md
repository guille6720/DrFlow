# 010 — Congelamiento de tamaños (ratchet) y división de componentes de Turnos

**Date:** 2026-12-21  
**Status:** accepted  
**Triggers:** feature-module

## Context

Con el CI cortando en ESLint, los gates posteriores nunca corrían en `main` y acumularon deuda que no se veía:

- Stabilization gate: 60 componentes por encima de su tope (200 líneas para nuevos o su baseline).
- Architecture gate: 12 componentes por encima de 350 líneas fuera de la allowlist, y una allowlist sin techo.
- Cobertura core lib en 89,95% (mínimo 90%) y utilidades de flujo del paciente en 89,4% (mínimo 95%).

Partir ~70 componentes de UI de una vez es riesgoso sin pruebas manuales contra Supabase.

## Decision

- **Ratchet:** cada archivo que hoy supera el límite queda congelado en su tamaño actual.
  - `scripts/stabilization-baseline.json`: tope = tamaño actual; los que estaban debajo bajan su tope.
  - `scripts/architecture-gate.mjs`: `COMPONENT_SIZE_ALLOWLIST` (Set sin techo) pasa a `COMPONENT_SIZE_CAPS` (Map con tope por archivo).
  - Sumar una línea a un archivo congelado hace fallar ambos gates.
- **Turnos (solo UI, mismo comportamiento):**
  - `turnos-config-view` → `turnos-config-rule-item` (fila + edición de horario) y `turnos-config-blocks-card` (bloqueos).
  - `waiting-list-view` → `waiting-list-entry-card`.
  - `turnos-nuevo-wizard` → `turnos-nuevo-existing-appointment` (resumen, reprogramar, cancelar) y `turnos-nuevo-classes` (clases compartidas).
  - Las server actions, permisos y llamadas a Supabase no cambian: solo se movió JSX y handlers locales.
- **Cobertura:** `tests/coverage-gap-workflow.test.ts`.

## Consequences

- Test plan: suite unitaria completa + `npm run quality:gate:fast`. Verificación manual sugerida en staging: Turnos → Configuración (crear/editar/activar/eliminar horario y bloqueo), Lista de espera (cambiar estado), Nuevo turno con turno existente (reprogramar/cancelar).
- Rollback: revertir el PR; no hay migraciones ni cambios de datos.
- Follow-ups: partir monolitos críticos en PRs chicos (`drapp-consulta-workspace`, `prescription-wizard`, `prescription-single-page-form`, autocompletes de HC) y bajar sus topes en cada PR.
