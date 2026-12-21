# 013 — División de los autocompletes de la historia clínica

**Date:** 2026-12-21  
**Status:** accepted  
**Triggers:** feature-module

## Context

Los tres buscadores de la HC superaban el máximo de arquitectura (350) y estaban congelados (ADR 010): medicación 866, tratamiento 521, diagnóstico 440 líneas.

## Decision

Mismo patrón en los tres, sin cambios de comportamiento:

- **Lógica pura en `utils/`** (testeable): `medication-autocomplete-items.ts`, `clinical-treatment-autocomplete-items.ts`, `diagnosis-autocomplete-items.ts` — payloads de favoritos/recientes, claves de identidad y armado de la lista priorizada (favoritos → recientes → separador → catálogo, sin duplicados).
- **Búsqueda remota en hooks**: `use-medication-catalog-search.ts` (vademécum con fallback a catálogo clínico) y `use-diagnosis-catalog-search.ts`. Reciben `onResults` estable (`useCallback`) para no reiniciar el debounce en cada render.
- **Filas de la lista como componentes**: `medication-autocomplete-option.tsx`, `clinical-treatment-autocomplete-option.tsx`, `diagnosis-autocomplete-option.tsx`.
- **Seleccionados**: `medication-selected-card.tsx` (campos de prescripción) y `clinical-treatment-chips.tsx`.

Resultado: medicación 866 → 325, tratamiento 521 → 330, diagnóstico 440 → 313. Los tres salen de `COMPONENT_SIZE_CAPS`.

## Consequences

- Tests: `tests/medication-autocomplete-items.test.ts`, `tests/hc-autocomplete-items.test.ts`.
- Verificación manual sugerida en staging: buscar medicamento (vademécum y sin resultados → catálogo clínico), favoritos/recientes, navegar con flechas y Enter, agregar manual, editar dosis/frecuencia/duración; tratamiento y diagnóstico con favoritos, texto libre y limpiar búsqueda.
- Rollback: revertir el PR.
