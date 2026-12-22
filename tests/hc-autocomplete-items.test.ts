import { describe, expect, it } from "vitest";

import type { ClinicalFavoriteRow } from "@/features/historias/types/clinical-favorites";
import {
  buildTreatmentListItems,
  entryKey,
  treatmentPayloadFromEntry,
} from "@/features/historias/utils/clinical-treatment-autocomplete-items";
import { selectableIndex } from "@/features/historias/utils/diagnosis-autocomplete-items";
import type { PrioritizedDiagnosisHit } from "@/features/historias/utils/prioritize-clinical-search";

const favorite = (id: string, product: string): ClinicalFavoriteRow => ({
  id,
  user_id: "u",
  kind: "treatment",
  fingerprint: product,
  label: product,
  payload: { product, kind: "pharmacologic", category: null, clinical_treatment_id: `t-${product}` },
  sort_order: 0,
  created_at: "",
  updated_at: "",
});

describe("buildTreatmentListItems", () => {
  it("hides catalog hits that are already favorites and separates prioritized rows", () => {
    const items = buildTreatmentListItems({
      matchingFavorites: [favorite("f1", "IECA")],
      matchingRecent: [],
      results: [
        { id: "t-IECA", name: "IECA", normalized_name: null, kind: "pharmacologic", category: "", synonyms: [] },
        { id: "t2", name: "Reposo", normalized_name: null, kind: "non_pharmacologic", category: "", synonyms: [] },
      ],
    });
    expect(items.map((i) => i.source)).toEqual(["favorite", "separator", "catalog"]);
  });

  it("builds stable keys and payloads from entries", () => {
    const entry = { product: "Reposo", kind: "free_text" as const, status: "Actual" as const };
    expect(entryKey(entry)).toBe("|free_text|reposo");
    expect(treatmentPayloadFromEntry(entry)).toEqual({
      product: "Reposo",
      kind: "free_text",
      category: null,
      clinical_treatment_id: null,
    });
  });
});

describe("diagnosis selectableIndex", () => {
  it("skips separators when moving through the list", () => {
    const items = [
      { source: "favorite", key: "a" },
      { source: "separator", key: "sep" },
      { source: "catalog", key: "b" },
    ] as unknown as PrioritizedDiagnosisHit[];
    expect(selectableIndex(items, 1, 1)).toBe(2);
    expect(selectableIndex(items, 1, -1)).toBe(0);
  });
});
