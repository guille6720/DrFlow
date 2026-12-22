"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect } from "react";

import type { PatientEhrTreatmentRow } from "@/features/pacientes/utils/patient-ehr-model";
import type { PrescriptionWizardProfessional } from "@/features/recetas/components/recetas/prescription-wizard-shared";
import { PrescriptionWizardStepData } from "@/features/recetas/components/recetas/prescription-wizard-step-data";
import { PrescriptionWizardStepIssue } from "@/features/recetas/components/recetas/prescription-wizard-step-issue";
import { PrescriptionWizardStepTreatment } from "@/features/recetas/components/recetas/prescription-wizard-step-treatment";
import {
  type PrescriptionWizardPatient,
  usePrescriptionWizard,
} from "@/features/recetas/hooks/use-prescription-wizard";
import type { CoverageRuleOverridesMap } from "@/features/recetas/utils/coverage-rules-admin";

import { Button } from "@/components/ui/button";
import type { PathologySearchResult } from "@/types/pharmacology";
import type { PrescriptionMedication } from "@/types/prescription";

interface Props {
  patientId: string;
  patient?: PrescriptionWizardPatient | null;
  patientInsurance?: string | null;
  patientAllergies?: string | null;
  patientAddress?: string | null;
  patientPhone?: string | null;
  clinic?: { name: string; address?: string | null; phone?: string | null };
  clinicalRecordId?: string;
  diagnosisDefault?: string;
  cie10Default?: string;
  notesDefault?: string;
  hceTreatments?: PatientEhrTreatmentRow[];
  professionals: PrescriptionWizardProfessional[];
  defaultProfessionalId?: string;
  initialMedications?: PrescriptionMedication[];
  onSuccess?: () => void;
  coverageRuleOverrides?: CoverageRuleOverridesMap | null;
}

const STEP_LABELS = ["Datos", "Tratamiento", "Emitir"] as const;

export function PrescriptionWizard({
  patientId,
  patient,
  patientInsurance,
  patientAllergies,
  patientAddress,
  patientPhone,
  clinic,
  clinicalRecordId,
  diagnosisDefault = "",
  cie10Default = "",
  notesDefault = "",
  hceTreatments = [],
  professionals,
  defaultProfessionalId,
  initialMedications,
  onSuccess,
  coverageRuleOverrides = null,
}: Props) {
  const wizard = usePrescriptionWizard({
    patientId,
    patient: patient ?? {
      id: patientId,
      first_name: "",
      last_name: "",
      document_number: "",
      insurance_provider: patientInsurance,
    },
    clinicalRecordId,
    initialMedications,
    diagnosisDefault,
    cie10Default,
    notesDefault,
    professionals,
    defaultProfessionalId,
    onSuccess,
    coverageRuleOverrides,
  });

  const {
    step,
    goNext,
    goBack,
    diagnosisText,
    setDiagnosisText,
    cie10,
    setCie10,
    error,
    loading,
    disclaimerAccepted,
    confirmIssue,
    handleSubmit,
    templateMessage,
    reuseNotice,
  } = wizard;

  const handlePathologySelect = useCallback(
    (pathology: PathologySearchResult) => {
      if (!cie10.trim()) setCie10(pathology.cie10_code);
      if (!diagnosisText.trim()) setDiagnosisText(pathology.name);
    },
    [cie10, diagnosisText, setCie10, setDiagnosisText]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (step !== 3 || loading) return;
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        void handleSubmit(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, loading, handleSubmit]);

  const patientDisplay = patient
    ? `${patient.last_name}, ${patient.first_name}`
    : null;
  const todayLabel = new Date().toLocaleDateString("es-AR");

  return (
    <div className="drflow-prescription-wizard space-y-5 text-slate-900">
      <nav aria-label="Pasos de la receta" className="flex flex-wrap gap-2">
        {STEP_LABELS.map((label, index) => {
          const n = (index + 1) as 1 | 2 | 3;
          const active = step === n;
          const done = step > n;
          return (
            <div
              key={label}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                active
                  ? "bg-teal-600 text-white"
                  : done
                    ? "bg-teal-100 text-teal-800"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {n}. {label}
            </div>
          );
        })}
      </nav>

      {reuseNotice ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {reuseNotice}
        </p>
      ) : null}

      {templateMessage ? (
        <p className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">
          {templateMessage}
        </p>
      ) : null}

      {step === 1 ? (
        <PrescriptionWizardStepData
          wizard={wizard}
          professionals={professionals}
          clinic={clinic}
          patient={patient}
          patientDisplay={patientDisplay}
          patientAddress={patientAddress}
          patientPhone={patientPhone}
          todayLabel={todayLabel}
        />
      ) : null}

      {step === 2 ? (
        <PrescriptionWizardStepTreatment
          wizard={wizard}
          patient={patient}
          patientAllergies={patientAllergies}
          notesDefault={notesDefault}
          hceTreatments={hceTreatments}
          todayLabel={todayLabel}
          handlePathologySelect={handlePathologySelect}
        />
      ) : null}

      {step === 3 ? (
        <PrescriptionWizardStepIssue wizard={wizard} patientId={patientId} patientDisplay={patientDisplay} />
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
        <div>
          {step > 1 ? (
            <Button type="button" variant="outline" onClick={goBack} disabled={loading}>
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {step < 3 ? (
            <Button type="button" onClick={goNext}>
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                loading={loading}
                disabled={!disclaimerAccepted}
                onClick={() => void handleSubmit(false)}
              >
                {loading ? "Guardando..." : "Guardar borrador"}
              </Button>
              <Button
                type="button"
                loading={loading}
                disabled={!disclaimerAccepted || !confirmIssue}
                onClick={() => void handleSubmit(true)}
              >
                {loading ? "Emitiendo..." : "Emitir receta"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
