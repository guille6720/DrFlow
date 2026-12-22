# 011 — División del workspace de consulta (DrApp)

**Date:** 2026-12-21  
**Status:** accepted  
**Triggers:** feature-module

## Context

`drapp-consulta-workspace.tsx` tenía 1070 líneas (máximo de arquitectura: 350). Quedó congelado por el ratchet de ADR 010; este PR empieza a partirlo.

## Decision

Solo UI, sin cambios de comportamiento ni de datos:

- `drapp-history-sidebar.tsx` — buscador y lista de evoluciones previas.
- `drapp-history-sidebar-item.tsx` — cada evolución (diagnósticos y tratamientos del día, editar/eliminar).
- `drapp-action-link.tsx` — botón de acción del compositor.
- `drapp-quick-panel-overlay.tsx` — overlay de diagnóstico / tratamiento / signos vitales / protocolos.

El estado, los handlers de guardado y las server actions siguen en el workspace; las piezas nuevas reciben props.

Workspace: 1070 → 792 líneas. Topes bajados en `stabilization-baseline.json` y `COMPONENT_SIZE_CAPS`.

## Consequences

- Test plan: suite unitaria + quality gate. Verificación manual sugerida en staging: Consultas → buscar evolución, editar/eliminar evolución previa, abrir cada panel rápido y guardar, insertar protocolo, cerrar panel con cambios sin guardar (confirmación).
- Rollback: revertir el PR.
- Follow-ups: barra de acciones del compositor y modal completo (siguiente PR) para llegar a ≤350.

## Segunda tanda (mismo PR)

- `drapp-composer-toolbar.tsx` — barra de acciones (paneles, receta/orden, adjuntar, guardar, finalizar).
- `drapp-evolution-editor.tsx` — motivo, evolución y fecha de la consulta.
- `hooks/use-drapp-quick-save.ts` — guardado rápido de diagnóstico / tratamiento / signos vitales / consulta completa (contexto, lock anti doble envío, merge en tablas de la visita).
- `hooks/use-drapp-record-actions.ts` — eliminar (archivar) evolución y adjuntar archivo.
- `utils/drapp-saved-record.ts` — entrada optimista de la evolución guardada; el patch sobre un registro existente conserva su categoría (test en `tests/drapp-saved-record.test.ts`).

Workspace: 792 → 462 líneas (1070 al inicio). Para llegar a ≤350 hace falta reorganizar el estado del formulario (`useNuevaConsultaForm`); queda para un PR aparte.
