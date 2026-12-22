"use client";

import type { PatientEhrTreatmentRow } from "@/features/pacientes/utils/patient-ehr-model";
import { PrescriptionClinicalAssistPanel } from "@/features/recetas/components/recetas/prescription-clinical-assist-panel";
import { PrescriptionDiagnosisFields } from "@/features/recetas/components/recetas/prescription-diagnosis-fields";
import {
  PrescriptionFormSection,
  PrescriptionReadonlyField,
} from "@/features/recetas/components/recetas/prescription-form-section";
import { PrescriptionMedicationsSection } from "@/features/recetas/components/recetas/prescription-medications-section";
import { PrescriptionTemplatePicker } from "@/features/recetas/components/recetas/prescription-template-picker";
import type { PrescriptionWizardState } from "@/features/recetas/components/recetas/prescription-wizard-shared";
import type { PrescriptionWizardPatient } from "@/features/recetas/hooks/use-prescription-wizard";

import { Textarea } from "@/components/ui/textarea";
import type { PathologySearchResult } from "@/types/pharmacology";

type Props = {
  wizard: PrescriptionWizardState;
  patient?: PrescriptionWizardPatient | null;
  patientAllergies?: string | null;
  notesDefault: string;
  hceTreatments: PatientEhrTreatmentRow[];
  todayLabel: string;
  handlePathologySelect: (pathology: PathologySearchResult) => void;
};

/** Paso 2: medicamentos, diagnóstico e indicaciones. */
export function PrescriptionWizardStepTreatment({
  wizard,
  patient,
  patientAllergies,
  notesDefault,
  hceTreatments,
  todayLabel,
  handlePathologySelect,
}: Props) {
  const {
    diagnosisText,
    setDiagnosisText,
    cie10,
    setCie10,
    notes,
    setNotes,
    medications,
    setMedications,
    updateMed,
    professionalId,
    applyTemplate,
    effectiveMedicationSearch,
  } = wizard;

  return (
    <div className="space-y-4">
      <PrescriptionClinicalAssistPanel
        patient={patient}
        allergiesText={patientAllergies}
        diagnosisText={diagnosisText}
        evolutionIndications={notesDefault}
        notes={notes}
        onNotesChange={setNotes}
        medications={medications}
        onAddMedications={(meds) =>
          setMedications((prev) =>
            meds.reduce(
              (acc, med) =>
                acc.some(
                  (m) =>
                    m.generic_name.trim().toLowerCase() ===
                    med.generic_name.trim().toLowerCase()
                )
                  ? acc
                  : [...acc, med],
              prev
            )
          )
        }
        hceTreatments={hceTreatments}
      />

      <PrescriptionFormSection title="Receta">
        <PrescriptionReadonlyField label="Fecha" value={todayLabel} />
        <PrescriptionTemplatePicker
          key={professionalId}
          professionalId={professionalId}
          onApply={applyTemplate}
        />
        <PrescriptionMedicationsSection
          medications={medications}
          setMedications={setMedications}
          updateMed={updateMed}
          medicationSearch={effectiveMedicationSearch}
          diagnosisText={diagnosisText}
          cie10={cie10}
          onPathologySelect={handlePathologySelect}
        />
      </PrescriptionFormSection>

      <PrescriptionFormSection title="Diagnóstico">
        <PrescriptionDiagnosisFields
          diagnosisText={diagnosisText}
          cie10={cie10}
          onDiagnosisTextChange={setDiagnosisText}
          onCie10Change={setCie10}
        />
      </PrescriptionFormSection>

      <PrescriptionFormSection title="Indicaciones">
        <Textarea
          label="Indicaciones"
          rows={4}
          placeholder="Indicaciones para el paciente o farmacia"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </PrescriptionFormSection>
    </div>
  );
}
