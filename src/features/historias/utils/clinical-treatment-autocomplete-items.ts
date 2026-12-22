import {
  type ClinicalFavoriteRow,
  type ClinicalFavoriteTreatmentPayload,
  treatmentFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalRecentUsageRow } from "@/features/historias/types/clinical-recent-usage";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import type { ClinicalTreatmentEntry } from "@/features/historias/utils/clinical-structured-entries";

export function entryKey(entry: ClinicalTreatmentEntry): string {
  return `${entry.clinical_treatment_id ?? ""}|${entry.kind ?? ""}|${entry.product}`
    .trim()
    .toLowerCase();
}

export function payloadFromFavorite(fav: ClinicalFavoriteRow): ClinicalFavoriteTreatmentPayload {
  const raw = fav.payload as ClinicalFavoriteTreatmentPayload;
  return {
    product: raw.product?.trim() || fav.label,
    kind: raw.kind ?? null,
    category: raw.category ?? null,
    clinical_treatment_id: raw.clinical_treatment_id ?? null,
  };
}

export function payloadFromRecent(row: ClinicalRecentUsageRow): ClinicalFavoriteTreatmentPayload {
  const raw = row.payload as ClinicalFavoriteTreatmentPayload;
  return {
    product: raw.product?.trim() || row.label,
    kind: raw.kind ?? null,
    category: raw.category ?? null,
    clinical_treatment_id: raw.clinical_treatment_id ?? null,
  };
}

export type TreatmentListItem =
  | { source: "favorite"; key: string; payload: ClinicalFavoriteTreatmentPayload }
  | { source: "recent"; key: string; payload: ClinicalFavoriteTreatmentPayload }
  | { source: "separator"; key: string }
  | { source: "catalog"; key: string; item: ClinicalTreatmentCatalogHit };

/** Payload de favorito/reciente equivalente a un tratamiento ya cargado. */
export function treatmentPayloadFromEntry(entry: ClinicalTreatmentEntry): ClinicalFavoriteTreatmentPayload {
  return {
    product: entry.product,
    kind: entry.kind ?? null,
    category: entry.category ?? null,
    clinical_treatment_id: entry.clinical_treatment_id ?? null,
  };
}

/** Sugerencias del buscador de tratamientos: favoritos y recientes primero, luego catálogo (sin repetir). */
export function buildTreatmentListItems({
  matchingFavorites,
  matchingRecent,
  results,
}: {
  matchingFavorites: ClinicalFavoriteRow[];
  matchingRecent: ClinicalRecentUsageRow[];
  results: ClinicalTreatmentCatalogHit[];
}): TreatmentListItem[] {
  const favoriteItems: TreatmentListItem[] = matchingFavorites.map((favorite) => ({
    source: "favorite",
    key: `fav:${favorite.id}`,
    payload: payloadFromFavorite(favorite),
  }));
  const seen = new Set(
    favoriteItems.map((item) =>
      item.source === "favorite" ? treatmentFavoriteFingerprint(item.payload) : ""
    )
  );

  const recentItems: TreatmentListItem[] = [];
  for (const row of matchingRecent) {
    const payload = payloadFromRecent(row);
    const fp = treatmentFavoriteFingerprint(payload);
    if (seen.has(fp)) continue;
    seen.add(fp);
    recentItems.push({ source: "recent", key: `rec:${row.id}`, payload });
  }

  const catalogItems: TreatmentListItem[] = results
    .filter((item) => {
      const fp = treatmentFavoriteFingerprint({
        product: item.name,
        kind: item.kind,
        clinical_treatment_id: item.id,
      });
      return !seen.has(fp);
    })
    .map((item) => ({ source: "catalog" as const, key: `cat:${item.id}`, item }));

  const prioritized = [...favoriteItems, ...recentItems];
  if (prioritized.length > 0 && catalogItems.length > 0) {
    return [...prioritized, { source: "separator", key: "sep" }, ...catalogItems];
  }
  return [...prioritized, ...catalogItems];
}
