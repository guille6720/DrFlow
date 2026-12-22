"use client";

import { Trash2 } from "lucide-react";

import {
  mergeVademecumIntoMedication,
  PrescriptionMedicationLineFields,
} from "@/features/recetas/components/recetas/prescription-medication-line-fields";
import type { PrescriptionWizardState } from "@/features/recetas/components/recetas/prescription-wizard-shared";

type Props = {
  wizard: PrescriptionWizardState;
  removeMedication: (index: number) => void;
};

/** Medicamentos cargados en la receta, con dosis/posología editables. */
export function PrescriptionSinglePageMedications({ wizard, removeMedication }: Props) {
  const { medications, setMedications, updateMed, effectiveMedicationSearch } = wizard;
  const filledMedications = medications.filter((m) => m.generic_name.trim());

  if (filledMedications.length === 0) return null;

  return (
    <div className="space-y-3">
      {medications.map((med, index) =>
        med.generic_name.trim() ? (
          <div
            key={`${med.generic_name}-${index}`}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {index + 1}. {med.generic_name}
              </p>
              <button
                type="button"
                onClick={() => removeMedication(index)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-red-600"
                aria-label="Quitar medicamento"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <PrescriptionMedicationLineFields
              med={med}
              index={index}
              medicationSearch={effectiveMedicationSearch}
              updateMed={updateMed}
              applyVademecum={(i, item) => {
                setMedications((prev) =>
                  prev.map((m, idx) => (idx === i ? mergeVademecumIntoMedication(m, item) : m))
                );
              }}
            />
          </div>
        ) : null
      )}
    </div>
  );
}
