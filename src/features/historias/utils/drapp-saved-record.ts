import type { NuevaConsultaWorkspaceConfig } from "@/features/historias/hooks/use-nueva-consulta-form";
import type { PatientEhrConsultation } from "@/features/pacientes/utils/patient-ehr-model";

type SavedMeta = Parameters<NuevaConsultaWorkspaceConfig["onSaved"]>[2];

/**
 * Optimistic EHR entry for an evolution just saved from the DrApp composer
 * (sidebar + print anchor update without refetching the clinical history).
 */
export function buildSavedEvolutionEntry(
  recordId: string,
  meta: SavedMeta,
  now: Date = new Date()
): {
  createdAt: string;
  /** Fields refreshed on an existing record (keeps its category). */
  patch: Partial<PatientEhrConsultation> & { created_at: string };
  consultation: PatientEhrConsultation;
} {
  const createdAt = meta?.consultationAtIso ?? now.toISOString();
  const snap = meta?.snapshot;
  const patch = {
    created_at: createdAt,
    chief_complaint: snap?.chief_complaint ?? "",
    evolution: snap?.evolution ?? "",
    diagnosis: snap?.diagnosis ?? "",
    indications: snap?.indications ?? "",
    professional_id: snap?.professional_id || null,
    professional_name: snap?.professional_name ?? "Consulta en curso",
    professional_signature: snap?.professional_signature || null,
  };
  return {
    createdAt,
    patch,
    consultation: { ...patch, id: recordId, category: "evolution" },
  };
}
