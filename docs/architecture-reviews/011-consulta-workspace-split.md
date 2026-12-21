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
