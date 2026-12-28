# 014 — Seguimiento de estudios pedidos

**Date:** 2026-12-28  
**Status:** accepted  
**Triggers:** migration | feature-module | dashboard-route

## Context

Las órdenes solo podían estar emitidas o anuladas: no se sabía si el estudio volvió ni si alguien lo revisó.

## Decision

- Tabla aparte `medical_order_followups` (una fila por orden). La emisión de órdenes no cambia; sin fila, el estudio está "sin hacer" y vence a los 30 días.
- Reglas puras en `recetas/utils/study-followup.ts`; mutaciones en `recetas/actions/study-followup.ts` con permiso `issuePrescriptions`, `clinic_id` y auditoría sin contenido clínico.
- Pantalla `/estudios-pedidos`, detrás del flag `study_followup`, **apagado por defecto**. Se activa por clínica en Configuración.
- Avisos por mail (botón) y WhatsApp manual (`wa.me`). El texto nunca nombra el estudio.

## Consequences

- Aplicar `161_medical_order_followups.sql` antes de activar el flag. Con el flag apagado, el deploy no depende de la migración.
- Tests: `tests/study-followup.test.ts`.
- Rollback: apagar el flag o revertir el PR; la tabla puede quedar.
- Pendiente: avisos automáticos, carga del resultado desde la app del paciente y vínculo entre orden y archivo.
