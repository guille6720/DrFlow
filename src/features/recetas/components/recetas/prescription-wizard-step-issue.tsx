"use client";

import type { PrescriptionWizardState } from "@/features/recetas/components/recetas/prescription-wizard-shared";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getProfessionalDisplayName } from "@/lib/utils/professional";

type Props = {
  wizard: PrescriptionWizardState;
  patientId: string;
  patientDisplay: string | null;
};

/** Paso 3: resumen, confirmaciones y guardar como plantilla. */
export function PrescriptionWizardStepIssue({ wizard, patientId, patientDisplay }: Props) {
  const {
    effectivePatientInsurance,
    authoritativeCoverageKind,
    insuranceNumber,
    affiliateLabel,
    selectedProfessional,
    medications,
    notes,
    disclaimerAccepted,
    setDisclaimerAccepted,
    confirmIssue,
    setConfirmIssue,
    saveTemplateName,
    setSaveTemplateName,
    templateSaving,
    saveAsTemplate,
    buildDraftInput,
  } = wizard;
  const draftPreview = buildDraftInput(true);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
        <p className="font-semibold text-slate-900">Resumen</p>
        <ul className="mt-2 space-y-1">
          <li>
            <span className="text-slate-500">Paciente:</span>{" "}
            {patientDisplay ?? patientId}
          </li>
          <li>
            <span className="text-slate-500">Cobertura:</span>{" "}
            {effectivePatientInsurance || "Particular"} (
            {authoritativeCoverageKind})
          </li>
          {insuranceNumber ? (
            <li>
              <span className="text-slate-500">{affiliateLabel}:</span> {insuranceNumber}
            </li>
          ) : null}
          <li>
            <span className="text-slate-500">Profesional:</span>{" "}
            {selectedProfessional
              ? getProfessionalDisplayName(selectedProfessional)
              : "—"}
          </li>
          <li>
            <span className="text-slate-500">Diagnóstico:</span> {draftPreview.diagnosis_text} (
            {draftPreview.diagnosis_cie10})
          </li>
          <li>
            <span className="text-slate-500">Medicamentos:</span>{" "}
            {medications.filter((m) => m.generic_name.trim()).length}
          </li>
          {notes.trim() ? (
            <li>
              <span className="text-slate-500">Indicaciones:</span> {notes}
            </li>
          ) : null}
        </ul>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {medications
            .filter((m) => m.generic_name.trim())
            .map((m, i) => (
              <li key={`${m.generic_name}-${i}`}>
                <span className="font-medium">{m.generic_name}</span>
                {m.presentation ? ` — ${m.presentation}` : ""}
                <span className="block text-slate-600">{m.posology}</span>
              </li>
            ))}
        </ol>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-sm text-amber-950">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 rounded border-amber-400 text-amber-700 focus:ring-amber-500"
          checked={disclaimerAccepted}
          onChange={(e) => setDisclaimerAccepted(e.target.checked)}
        />
        <span>
          Entiendo que esta es una <strong>receta local / borrador</strong> y{" "}
          <strong>no constituye homologación REFEPS</strong>.
        </span>
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-teal-200 bg-teal-50/80 p-3 text-sm text-teal-950">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 rounded border-teal-400 text-teal-700 focus:ring-teal-500"
          checked={confirmIssue}
          onChange={(e) => setConfirmIssue(e.target.checked)}
        />
        <span>Confirmo que revisé paciente, cobertura y medicamentos antes de emitir.</span>
      </label>

      <p className="text-xs text-slate-500">Atajo: Ctrl+Enter para emitir</p>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="text-sm font-semibold text-slate-900">Guardar como plantilla</p>
        <p className="mt-1 text-xs text-slate-600">
          Reutilizá esta combinación de medicamentos en futuras recetas.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            label="Nombre de plantilla"
            value={saveTemplateName}
            onChange={(e) => setSaveTemplateName(e.target.value)}
            placeholder="Ej. HTA ambulatoria"
            className="min-w-[200px] flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-end"
            loading={templateSaving}
            onClick={() => void saveAsTemplate()}
          >
            Guardar plantilla
          </Button>
        </div>
      </div>
    </div>
  );
}
