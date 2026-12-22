import type {
  ClinicalFavoriteDiagnosisPayload,
  ClinicalFavoriteRow,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalRecentUsageRow } from "@/features/historias/types/clinical-recent-usage";
import type { PrioritizedDiagnosisHit } from "@/features/historias/utils/prioritize-clinical-search";

export function payloadFromFavorite(fav: ClinicalFavoriteRow): ClinicalFavoriteDiagnosisPayload {
  const raw = fav.payload as ClinicalFavoriteDiagnosisPayload;
  return {
    name: raw.name?.trim() || fav.label,
    cie10_code: raw.cie10_code ?? null,
    cie11_code: raw.cie11_code ?? null,
    snomed_code: raw.snomed_code ?? null,
    clinical_diagnosis_id: raw.clinical_diagnosis_id ?? null,
  };
}

export function payloadFromRecent(row: ClinicalRecentUsageRow): ClinicalFavoriteDiagnosisPayload {
  const raw = row.payload as ClinicalFavoriteDiagnosisPayload;
  return {
    name: raw.name?.trim() || row.label,
    cie10_code: raw.cie10_code ?? null,
    cie11_code: raw.cie11_code ?? null,
    snomed_code: raw.snomed_code ?? null,
    clinical_diagnosis_id: raw.clinical_diagnosis_id ?? null,
  };
}

export function selectableIndex(items: PrioritizedDiagnosisHit[], from: number, direction: 1 | -1): number {
  let i = from;
  while (i >= 0 && i < items.length) {
    if (items[i]?.source !== "separator") return i;
    i += direction;
  }
  return from;
}
