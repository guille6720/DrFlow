"use client";

import { type Dispatch, type SetStateAction, useCallback, useMemo, useRef, useState } from "react";

import { toast } from "@/core/notifications/toast";

import type {
  ClinicalDiagnosisEntry,
  ClinicalTreatmentEntry,
} from "@/features/historias/utils/clinical-structured-entries";
import {
  type QuickClinicalSaveContext,
  type QuickClinicalSaveResult,
  saveFullConsultation,
  saveQuickDiagnosis,
  saveQuickTreatment,
  saveQuickVitals,
} from "@/features/historias/utils/create-quick-clinical-entry";
import { formatVitalsForEvolution, type VitalsFormValues } from "@/features/historias/utils/vitals-form";
import type {
  PatientEhrConsultation,
  PatientEhrDiagnosisRow,
  PatientEhrTreatmentRow,
} from "@/features/pacientes/utils/patient-ehr-model";

import type { PrescriptionMedication } from "@/types/prescription";

export type DrappFullConsultaValues = {
  chiefComplaint: string;
  evolution: string;
  physicalExam: string;
  indications: string;
  observations: string;
  plan: string;
  diagnoses: ClinicalDiagnosisEntry[];
  clinicalTreatments: ClinicalTreatmentEntry[];
  medications: PrescriptionMedication[];
};

type Options = {
  context: Omit<QuickClinicalSaveContext, "professionalId" | "consultationAtIso"> & {
    professionalId: string;
    consultationAt: string;
  };
  vitals: string;
  appendClinicalHistory: (payload: {
    consultations?: PatientEhrConsultation[];
    diagnosisRows?: PatientEhrDiagnosisRow[];
    treatmentRows?: PatientEhrTreatmentRow[];
  }) => void;
  markCleanAndClose: () => void;
  setLastSavedRecordId: (id: string | null) => void;
  setComposerDiagnosisRows: Dispatch<SetStateAction<PatientEhrDiagnosisRow[]>>;
  setComposerTreatmentRows: Dispatch<SetStateAction<PatientEhrTreatmentRow[]>>;
  onFullConsultaSaved: () => void;
};

function appendUnique<T extends { id: string }>(prev: T[], next: T[]): T[] {
  const seen = new Set(prev.map((row) => row.id));
  return [...prev, ...next.filter((row) => !seen.has(row.id))];
}

/** Guardado rápido de diagnóstico / tratamiento / signos vitales / consulta completa del compositor DrApp. */
export function useDrappQuickSave({
  context,
  vitals,
  appendClinicalHistory,
  markCleanAndClose,
  setLastSavedRecordId,
  setComposerDiagnosisRows,
  setComposerTreatmentRows,
  onFullConsultaSaved,
}: Options) {
  const [quickSaving, setQuickSaving] = useState(false);
  const quickSaveLock = useRef(false);
  const { patientId, professionalId, appointmentId, professionalName, professionalSignature, consultationAt } =
    context;

  const quickCtx = useMemo((): QuickClinicalSaveContext | null => {
    if (!professionalId) return null;
    return {
      patientId,
      professionalId,
      appointmentId,
      professionalName,
      professionalSignature,
      consultationAtIso: new Date(consultationAt).toISOString(),
    };
  }, [appointmentId, consultationAt, patientId, professionalId, professionalName, professionalSignature]);

  const applyQuickResult = useCallback(
    (result: QuickClinicalSaveResult) => {
      if (!result.ok) {
        toast.error(result.error);
        return false;
      }
      appendClinicalHistory({
        consultations: result.consultations,
        diagnosisRows: result.diagnosisRows,
        treatmentRows: result.treatmentRows,
      });
      setLastSavedRecordId(result.recordId);
      if (result.diagnosisRows.length > 0) {
        setComposerDiagnosisRows((prev) => appendUnique(prev, result.diagnosisRows));
      }
      if (result.treatmentRows.length > 0) {
        setComposerTreatmentRows((prev) => appendUnique(prev, result.treatmentRows));
      }
      toast.success("Guardado");
      markCleanAndClose();
      return true;
    },
    [appendClinicalHistory, markCleanAndClose, setComposerDiagnosisRows, setComposerTreatmentRows, setLastSavedRecordId]
  );

  const runQuickSave = useCallback(
    async (fn: (ctx: QuickClinicalSaveContext) => Promise<QuickClinicalSaveResult>) => {
      if (!quickCtx) {
        toast.error("Seleccioná un profesional");
        return;
      }
      if (quickSaveLock.current) return;
      quickSaveLock.current = true;
      setQuickSaving(true);
      try {
        applyQuickResult(await fn(quickCtx));
      } finally {
        quickSaveLock.current = false;
        setQuickSaving(false);
      }
    },
    [applyQuickResult, quickCtx]
  );

  return {
    quickSaving,
    handleSaveDiagnosis: (entry: ClinicalDiagnosisEntry, notes: string) =>
      runQuickSave((ctx) => saveQuickDiagnosis(ctx, entry, notes)),
    handleSaveTreatment: (treatment: ClinicalTreatmentEntry, additional: PrescriptionMedication[]) =>
      runQuickSave((ctx) => saveQuickTreatment(ctx, treatment, additional)),
    handleSaveVitals: (values: VitalsFormValues) =>
      runQuickSave((ctx) => saveQuickVitals(ctx, formatVitalsForEvolution(values))),
    handleSaveFullConsulta: (values: DrappFullConsultaValues) =>
      runQuickSave(async (ctx) => {
        const result = await saveFullConsultation(ctx, { ...values, vitals });
        if (result.ok) onFullConsultaSaved();
        return result;
      }),
  };
}
