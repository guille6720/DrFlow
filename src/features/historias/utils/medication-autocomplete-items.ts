import {
  type ClinicalFavoriteMedicationPayload,
  type ClinicalFavoriteRow,
  medicationFavoriteFingerprint,
} from "@/features/historias/types/clinical-favorites";
import type { ClinicalRecentUsageRow } from "@/features/historias/types/clinical-recent-usage";
import type { ClinicalTreatmentCatalogHit } from "@/features/historias/types/clinical-treatment-catalog";
import {
  catalogToMedicationSelection,
  parsePharmaceuticalFormFromPresentation,
} from "@/features/recetas/components/recetas/vademecum-to-prescription";

import type { MedicationCatalogResult } from "@/types/pharmacology";
import type { PrescriptionMedication } from "@/types/prescription";

function catalogHitConcentration(item: MedicationCatalogResult): string {
  const match = item.presentation.match(/\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|ml|%|ui|u\.?i\.?)/i);
  return match?.[0]?.replace(/\s+/g, " ") ?? "";
}

export function catalogHitMeta(item: MedicationCatalogResult): string {
  const concentration = catalogHitConcentration(item);
  const form = parsePharmaceuticalFormFromPresentation(item.presentation);
  return [
    item.presentation.trim() || null,
    concentration ? `Conc.: ${concentration}` : null,
    form ? `Forma: ${form}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function medicationIdentityKey(
  med: Pick<PrescriptionMedication, "generic_name" | "brand_name" | "presentation" | "vademecum_code">
): string {
  if (med.vademecum_code?.trim()) return `code:${med.vademecum_code.trim().toLowerCase()}`;
  return [
    med.generic_name.trim().toLowerCase(),
    (med.brand_name ?? "").trim().toLowerCase(),
    (med.presentation ?? "").trim().toLowerCase(),
  ].join("|");
}

export function payloadFromFavorite(fav: ClinicalFavoriteRow): ClinicalFavoriteMedicationPayload {
  const raw = fav.payload as ClinicalFavoriteMedicationPayload;
  return {
    generic_name: raw.generic_name?.trim() || fav.label,
    brand_name: raw.brand_name ?? "",
    presentation: raw.presentation ?? "",
    concentration: raw.concentration ?? "",
    pharmaceutical_form: raw.pharmaceutical_form ?? "",
    vademecum_code: raw.vademecum_code ?? null,
    active_ingredient: raw.active_ingredient ?? raw.generic_name ?? fav.label,
  };
}

export function payloadFromRecent(row: ClinicalRecentUsageRow): ClinicalFavoriteMedicationPayload {
  const raw = row.payload as ClinicalFavoriteMedicationPayload;
  return {
    generic_name: raw.generic_name?.trim() || row.label,
    brand_name: raw.brand_name ?? "",
    presentation: raw.presentation ?? "",
    concentration: raw.concentration ?? "",
    pharmaceutical_form: raw.pharmaceutical_form ?? "",
    vademecum_code: raw.vademecum_code ?? null,
    active_ingredient: raw.active_ingredient ?? raw.generic_name ?? row.label,
  };
}

export function payloadFromMed(med: PrescriptionMedication): ClinicalFavoriteMedicationPayload {
  return {
    generic_name: med.generic_name,
    brand_name: med.brand_name ?? "",
    presentation: med.presentation ?? "",
    concentration: med.concentration ?? "",
    pharmaceutical_form: med.pharmaceutical_form ?? "",
    vademecum_code: med.vademecum_code ?? null,
    active_ingredient: med.active_ingredient ?? med.generic_name,
  };
}

export function favoriteToMedication(payload: ClinicalFavoriteMedicationPayload): PrescriptionMedication {
  return {
    generic_name: payload.generic_name,
    active_ingredient: payload.active_ingredient ?? payload.generic_name,
    brand_name: payload.brand_name ?? "",
    presentation: payload.presentation ?? "",
    concentration: payload.concentration ?? "",
    pharmaceutical_form: payload.pharmaceutical_form ?? "",
    quantity: 0,
    posology: "",
    dose: "",
    frequency: "",
    route: "",
    instructions: "",
    vademecum_code: payload.vademecum_code ?? undefined,
    search_source: payload.vademecum_code ? "catalog" : "manual",
  };
}

export type ListItem =
  | { source: "favorite"; key: string; payload: ClinicalFavoriteMedicationPayload }
  | { source: "recent"; key: string; payload: ClinicalFavoriteMedicationPayload }
  | { source: "separator"; key: string }
  | { source: "catalog"; key: string; item: MedicationCatalogResult }
  | { source: "clinical"; key: string; item: ClinicalTreatmentCatalogHit };

export function clinicalToMedication(item: ClinicalTreatmentCatalogHit): PrescriptionMedication {
  return {
    generic_name: item.name,
    active_ingredient: item.name,
    brand_name: "",
    presentation: "",
    concentration: "",
    pharmaceutical_form: "",
    quantity: 0,
    posology: "",
    dose: "",
    frequency: "",
    route: "",
    instructions: "",
    search_source: "manual",
  };
}

/**
 * Sugerencias del buscador de medicación: favoritos y recientes primero, luego vademécum
 * y catálogo clínico, sin repetir un mismo medicamento (por huella de favorito).
 */
export function buildMedicationListItems({
  matchingFavorites,
  matchingRecent,
  results,
  clinicalResults,
}: {
  matchingFavorites: ClinicalFavoriteRow[];
  matchingRecent: ClinicalRecentUsageRow[];
  results: MedicationCatalogResult[];
  clinicalResults: ClinicalTreatmentCatalogHit[];
}): ListItem[] {
  const favoriteItems: ListItem[] = matchingFavorites.map((favorite) => ({
    source: "favorite",
    key: `fav:${favorite.id}`,
    payload: payloadFromFavorite(favorite),
  }));
  const seen = new Set(
    favoriteItems.map((item) =>
      item.source === "favorite" ? medicationFavoriteFingerprint(item.payload) : ""
    )
  );

  const recentItems: ListItem[] = [];
  for (const row of matchingRecent) {
    const payload = payloadFromRecent(row);
    const fp = medicationFavoriteFingerprint(payload);
    if (seen.has(fp)) continue;
    seen.add(fp);
    recentItems.push({ source: "recent", key: `rec:${row.id}`, payload });
  }

  const catalogItems: ListItem[] = results
    .filter((item) => {
      const draft = catalogToMedicationSelection(item);
      const fp = medicationFavoriteFingerprint({
        generic_name: draft.generic_name,
        brand_name: draft.brand_name,
        presentation: draft.presentation,
        vademecum_code: draft.vademecum_code,
      });
      return !seen.has(fp);
    })
    .map((item) => ({ source: "catalog" as const, key: `cat:${item.id}`, item }));

  for (const item of catalogItems) {
    if (item.source === "catalog") {
      seen.add(
        medicationFavoriteFingerprint({
          generic_name: catalogToMedicationSelection(item.item).generic_name,
          brand_name: catalogToMedicationSelection(item.item).brand_name,
          presentation: catalogToMedicationSelection(item.item).presentation,
          vademecum_code: catalogToMedicationSelection(item.item).vademecum_code,
        })
      );
    }
  }

  const clinicalItems: ListItem[] = clinicalResults
    .filter((item) => {
      const draft = clinicalToMedication(item);
      return !seen.has(medicationFavoriteFingerprint(payloadFromMed(draft)));
    })
    .map((item) => ({ source: "clinical" as const, key: `clin:${item.id}`, item }));

  const remoteItems = [...catalogItems, ...clinicalItems];
  const prioritized = [...favoriteItems, ...recentItems];
  if (prioritized.length > 0 && remoteItems.length > 0) {
    return [...prioritized, { source: "separator", key: "sep" }, ...remoteItems];
  }
  return [...prioritized, ...remoteItems];
}
