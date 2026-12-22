import { describe, expect, it } from "vitest";

import type { ClinicalFavoriteRow } from "@/features/historias/types/clinical-favorites";
import type { ClinicalRecentUsageRow } from "@/features/historias/types/clinical-recent-usage";
import {
  buildMedicationListItems,
  catalogHitMeta,
  medicationIdentityKey,
} from "@/features/historias/utils/medication-autocomplete-items";

import type { MedicationCatalogResult } from "@/types/pharmacology";

const favorite = (id: string, generic: string): ClinicalFavoriteRow => ({
  id,
  user_id: "u",
  kind: "medication",
  fingerprint: generic,
  label: generic,
  payload: { generic_name: generic, brand_name: "", presentation: "", vademecum_code: null },
  sort_order: 0,
  created_at: "",
  updated_at: "",
});

const recent = (id: string, generic: string): ClinicalRecentUsageRow => ({
  id,
  user_id: "u",
  kind: "medication",
  fingerprint: generic,
  label: generic,
  payload: { generic_name: generic, brand_name: "", presentation: "", vademecum_code: null },
  last_used_at: "",
  use_count: 1,
  created_at: "",
});

const catalogHit = (id: string, active: string, presentation = "500 mg comp x 20"): MedicationCatalogResult => ({
  id,
  catalog_source: "alfabeta",
  product_code: null,
  active_ingredient: active,
  brand_name: active,
  presentation,
  laboratory: null,
  reference_price: null,
  coverage_pct: null,
  affiliate_amount: null,
  price_list_date: null,
});

describe("buildMedicationListItems", () => {
  it("puts favorites and recents first, separated from remote results", () => {
    const items = buildMedicationListItems({
      matchingFavorites: [favorite("f1", "Enalapril")],
      matchingRecent: [recent("r1", "Losartán")],
      results: [catalogHit("c1", "Amoxicilina")],
      clinicalResults: [],
    });
    expect(items.map((i) => i.source)).toEqual(["favorite", "recent", "separator", "catalog"]);
  });

  it("does not repeat a recent that is already a favorite", () => {
    const items = buildMedicationListItems({
      matchingFavorites: [favorite("f1", "Enalapril")],
      matchingRecent: [recent("r1", "Enalapril")],
      results: [],
      clinicalResults: [],
    });
    expect(items.map((i) => i.source)).toEqual(["favorite"]);
  });

  it("falls back to clinical catalog hits without a separator when nothing is prioritized", () => {
    const items = buildMedicationListItems({
      matchingFavorites: [],
      matchingRecent: [],
      results: [],
      clinicalResults: [
        { id: "t1", name: "Ibuprofeno", normalized_name: null, kind: "pharmacologic", category: "", synonyms: [] },
      ],
    });
    expect(items).toHaveLength(1);
    expect(items[0]?.source).toBe("clinical");
  });
});

describe("medication helpers", () => {
  it("keys by vademecum code when present, else by names", () => {
    expect(
      medicationIdentityKey({ generic_name: "X", brand_name: "", presentation: "", vademecum_code: " ABC " })
    ).toBe("code:abc");
    expect(medicationIdentityKey({ generic_name: " Enalapril ", brand_name: "Lotrial", presentation: "" })).toBe(
      "enalapril|lotrial|"
    );
  });

  it("describes catalog hits with concentration", () => {
    expect(catalogHitMeta(catalogHit("c1", "Amoxicilina", "Amoxicilina 500 mg cápsulas x 16"))).toContain(
      "Conc.: 500 mg"
    );
  });
});
