"use client";

import { DrappDiagnosisQuickForm } from "@/features/historias/components/consultas/drapp-diagnosis-quick-form";
import { DrappProtocolsQuickPanel } from "@/features/historias/components/consultas/drapp-protocols-quick-panel";
import { DrappTreatmentQuickForm } from "@/features/historias/components/consultas/drapp-treatment-quick-form";
import { DrappVitalsQuickForm } from "@/features/historias/components/consultas/drapp-vitals-quick-form";
import type { DrappQuickPanelId } from "@/features/historias/components/consultas/use-drapp-quick-panel";
import type {
  ClinicalDiagnosisEntry,
  ClinicalTreatmentEntry,
} from "@/features/historias/utils/clinical-structured-entries";
import type { VitalsFormValues } from "@/features/historias/utils/vitals-form";

import type { PrescriptionMedication } from "@/types/prescription";

type Props = {
  openPanel: DrappQuickPanelId;
  quickSaving: boolean;
  setDirty: (dirty: boolean) => void;
  closePanel: () => unknown;
  handleSaveDiagnosis: (entry: ClinicalDiagnosisEntry, notes: string) => Promise<void>;
  handleSaveTreatment: (
    treatment: ClinicalTreatmentEntry,
    additionalMedications: PrescriptionMedication[]
  ) => Promise<void>;
  handleSaveVitals: (values: VitalsFormValues) => Promise<void>;
  onInsertProtocol: (text: string) => void;
};

/** Overlay de herramientas rápidas sobre el compositor de evolución. */
export function DrappQuickPanelOverlay({
  openPanel,
  quickSaving,
  setDirty,
  closePanel,
  handleSaveDiagnosis,
  handleSaveTreatment,
  handleSaveVitals,
  onInsertProtocol,
}: Props) {
  if (
    openPanel !== "diagnostico" &&
    openPanel !== "tratamiento" &&
    openPanel !== "vitales" &&
    openPanel !== "protocolos"
  ) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 z-30 flex items-start justify-center bg-black/25 p-3 sm:p-4"
      role="presentation"
      onClick={() => {
        void closePanel();
      }}
    >
      <div
        className="mt-10 w-full max-w-xl max-h-[min(80vh,720px)] overflow-y-auto rounded-md border border-[var(--border,#e8e0b8)] bg-[var(--card,#fff)] shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={
          openPanel === "diagnostico"
            ? "Diagnóstico"
            : openPanel === "tratamiento"
              ? "Tratamiento"
              : openPanel === "vitales"
                ? "Signos vitales"
                : "Protocolos"
        }
        onClick={(e) => e.stopPropagation()}
      >
        {openPanel === "diagnostico" ? (
          <DrappDiagnosisQuickForm
            saving={quickSaving}
            onDirtyChange={setDirty}
            onCancel={() => {
              void closePanel();
            }}
            onSave={handleSaveDiagnosis}
          />
        ) : null}
        {openPanel === "tratamiento" ? (
          <DrappTreatmentQuickForm
            saving={quickSaving}
            onDirtyChange={setDirty}
            onCancel={() => {
              void closePanel();
            }}
            onSave={handleSaveTreatment}
          />
        ) : null}
        {openPanel === "vitales" ? (
          <DrappVitalsQuickForm
            saving={quickSaving}
            onDirtyChange={setDirty}
            onCancel={() => {
              void closePanel();
            }}
            onSave={handleSaveVitals}
          />
        ) : null}
        {openPanel === "protocolos" ? (
          <DrappProtocolsQuickPanel
            onCancel={() => {
              void closePanel();
            }}
            onInsertIntoEvolution={onInsertProtocol}
          />
        ) : null}
      </div>
    </div>
  );
}
