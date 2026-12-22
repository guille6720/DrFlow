# 012 — División de los formularios de receta

**Date:** 2026-12-21  
**Status:** accepted  
**Triggers:** feature-module

## Context

`prescription-wizard.tsx` (572 líneas) y `prescription-single-page-form.tsx` (549) superaban el máximo de arquitectura (350) y estaban congelados por el ratchet (ADR 010).

## Decision

Solo UI; el estado sigue en `usePrescriptionWizard`. Los pasos reciben `wizard` (su retorno) como única prop en lugar de ~25 props sueltas.

- `prescription-wizard-shared.ts` — tipo del profesional, `professionalLicense`, `specialtyLabel` (antes duplicados en ambos formularios) y `PrescriptionWizardState`.
- Asistente por pasos: `prescription-wizard-step-data.tsx` (profesional, paciente, cobertura), `-step-treatment.tsx` (medicamentos, diagnóstico, indicaciones), `-step-issue.tsx` (resumen, confirmaciones, plantilla).
- Receta en una página: `prescription-single-page-header.tsx` (profesional + paciente editable), `-medications.tsx`, `-options.tsx` (firmas, copias, A4/A5, HIV).

Resultado: asistente 572 → 232, una página 549 → 315; ambos salen de `COMPONENT_SIZE_CAPS`.

## Consequences

- Test plan: suite unitaria + quality gate. Verificación manual sugerida en staging: emitir y guardar borrador desde el asistente (3 pasos, Ctrl+Enter), receta en una página con duplicado/triplicado/A5/HIV, aplicar y guardar plantilla, cobertura PAMI.
- Rollback: revertir el PR.
