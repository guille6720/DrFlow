"use client";

import { Calendar } from "lucide-react";
import { useMemo, useState } from "react";

import type { PatientEhrTreatmentRow } from "@/features/pacientes/utils/patient-ehr-model";
import { PrescriptionAllergyBanner } from "@/features/recetas/components/recetas/prescription-allergy-banner";
import { PrescriptionDiagnosisFields } from "@/features/recetas/components/recetas/prescription-diagnosis-fields";
import {
  appendPrescriptionMedication,
  emptyPrescriptionMedication,
} from "@/features/recetas/components/recetas/prescription-form-utils";
import { PrescriptionMedicationSearch } from "@/features/recetas/components/recetas/prescription-medication-search";
import { PrescriptionSinglePageHeader } from "@/features/recetas/components/recetas/prescription-single-page-header";
import { PrescriptionSinglePageMedications } from "@/features/recetas/components/recetas/prescription-single-page-medications";
import {
  type CopyMode,
  type PageSize,
  PrescriptionSinglePageOptions,
} from "@/features/recetas/components/recetas/prescription-single-page-options";
import type { PrescriptionWizardProfessional } from "@/features/recetas/components/recetas/prescription-wizard-shared";
import {
  type PrescriptionWizardPatient,
  usePrescriptionWizard,
} from "@/features/recetas/hooks/use-prescription-wizard";
import type { CoverageRuleOverridesMap } from "@/features/recetas/utils/coverage-rules-admin";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { PrescriptionMedication } from "@/types/prescription";

export type PrescriptionSinglePageFormProps = {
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
  onCancel?: () => void;
  coverageRuleOverrides?: CoverageRuleOverridesMap | null;
};

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("es-AR");
}

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function PrescriptionSinglePageForm({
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
  hceTreatments: _hceTreatments = [],
  professionals,
  defaultProfessionalId,
  initialMedications,
  onSuccess,
  onCancel,
  coverageRuleOverrides = null,
}: PrescriptionSinglePageFormProps) {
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
    setPrescriptionType,
    setNotes,
    diagnosisText,
    setDiagnosisText,
    cie10,
    setCie10,
    medications,
    setMedications,
    error,
    loading,
    setDisclaimerAccepted,
    setConfirmIssue,
    handleSubmit,
    validateStep,
    reuseNotice,
  } = wizard;

  const [prescriptionDate, setPrescriptionDate] = useState(() => toInputDateValue(new Date()));
  const [indications, setIndications] = useState(notesDefault);
  const [comments, setComments] = useState("");
  const [handwrittenSignature, setHandwrittenSignature] = useState(true);
  const [digitalSignature, setDigitalSignature] = useState(false);
  const [includeLogo, setIncludeLogo] = useState(true);
  const [copyMode, setCopyMode] = useState<CopyMode>("none");
  const [pageSize, setPageSize] = useState<PageSize>("A4");
  const [hivFlag, setHivFlag] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filledMedications = medications.filter((m) => m.generic_name.trim());
  const existingGenericNames = filledMedications.map((m) => m.generic_name.trim());

  const canGenerate = useMemo(() => {
    const hasMedication = filledMedications.length > 0;
    const hasDiagnosis = Boolean(diagnosisText.trim());
    const hasIndication = Boolean(indications.trim() || comments.trim());
    return (hasMedication && hasDiagnosis) || hasIndication;
  }, [comments, diagnosisText, filledMedications.length, indications]);

  const validationHint =
    !canGenerate && !loading
      ? "Debés agregar al menos un tratamiento junto con un diagnóstico, o dar una indicación."
      : null;

  function applyCopyMode(mode: CopyMode) {
    setCopyMode(mode);
    if (mode === "duplicate") {
      setPrescriptionType("duplicado");
    } else {
      setPrescriptionType("ambulatoria");
    }
  }

  function addMedication(med: PrescriptionMedication) {
    setMedications((prev) => appendPrescriptionMedication(prev, med));
  }

  function removeMedication(index: number) {
    setMedications((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [emptyPrescriptionMedication()];
    });
  }

  async function onGenerate() {
    setSubmitError(null);
    if (!canGenerate) {
      setSubmitError(validationHint);
      return;
    }

    const noteParts = [indications.trim()];
    if (comments.trim()) noteParts.push(comments.trim());
    if (hivFlag) noteParts.unshift("[HIV]");
    if (copyMode === "triplicate") noteParts.push("Triplicado");
    if (pageSize === "A5") noteParts.push("Formato A5");
    if (handwrittenSignature) noteParts.push("Firma manuscrita");
    if (digitalSignature) noteParts.push("Firma digital adjunta");
    if (includeLogo) noteParts.push("Incluir logo");

    setNotes(noteParts.filter(Boolean).join("\n\n"));
    setDisclaimerAccepted(true);
    setConfirmIssue(true);

    const issues = validateStep(3, "issue");
    const blocking = issues.filter((i) => i.severity === "error");
    if (blocking.length > 0) {
      setSubmitError(blocking[0]?.message ?? "Revisá los datos antes de emitir.");
      return;
    }

    await handleSubmit(true);
  }

  return (
    <div className="drflow-prescription-single-page mx-auto max-w-3xl space-y-4 pb-2 text-slate-900">
      {reuseNotice ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {reuseNotice}
        </p>
      ) : null}

      <PrescriptionSinglePageHeader
        wizard={wizard}
        professionals={professionals}
        clinic={clinic}
        patient={patient}
        patientAddress={patientAddress}
        patientPhone={patientPhone}
      />

      <PrescriptionAllergyBanner allergiesText={patientAllergies} medications={medications} />

      <div className="relative">
        <label htmlFor="rx-date" className="mb-1.5 block text-sm font-medium text-slate-700">
          Fecha
        </label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="rx-date"
            type="date"
            value={prescriptionDate}
            onChange={(e) => setPrescriptionDate(e.target.value)}
            className="drflow-ui-input w-full rounded-xl border border-slate-300 py-3 pl-10 pr-3 text-sm text-slate-900"
          />
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Referencia: {formatDisplayDate(new Date(prescriptionDate + "T12:00:00"))}
        </p>
      </div>

      <PrescriptionDiagnosisFields
        diagnosisText={diagnosisText}
        cie10={cie10}
        onDiagnosisTextChange={setDiagnosisText}
        onCie10Change={setCie10}
      />

      <div className="space-y-2">
        <PrescriptionMedicationSearch
          onAdd={addMedication}
          existingGenericNames={existingGenericNames}
          diagnosisText={diagnosisText}
          cie10={cie10}
          className="w-full"
        />
      </div>

      <PrescriptionSinglePageMedications wizard={wizard} removeMedication={removeMedication} />

      <Textarea
        label="Indicaciones (opcional)"
        rows={3}
        placeholder="Indicaciones (opcional)"
        value={indications}
        onChange={(e) => setIndications(e.target.value)}
      />

      <Textarea
        label="Comentarios (opcional)"
        rows={3}
        placeholder="Comentarios (opcional)"
        value={comments}
        onChange={(e) => setComments(e.target.value)}
      />

      <PrescriptionSinglePageOptions
        handwrittenSignature={handwrittenSignature}
        setHandwrittenSignature={setHandwrittenSignature}
        digitalSignature={digitalSignature}
        setDigitalSignature={setDigitalSignature}
        includeLogo={includeLogo}
        setIncludeLogo={setIncludeLogo}
        copyMode={copyMode}
        applyCopyMode={applyCopyMode}
        pageSize={pageSize}
        setPageSize={setPageSize}
        hivFlag={hivFlag}
        setHivFlag={setHivFlag}
      />

      {(submitError || error) && (
        <p className="text-sm font-medium text-red-600" role="alert">
          {submitError || error}
        </p>
      )}

      {validationHint && !submitError && !error ? (
        <p className="text-sm text-red-600">{validationHint}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        <Button
          type="button"
          loading={loading}
          disabled={!canGenerate || loading}
          onClick={() => void onGenerate()}
          className="min-w-[160px]"
        >
          {loading ? "Guardando..." : "Generar receta"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
            Cerrar
          </Button>
        ) : null}
      </div>
    </div>
  );
}
