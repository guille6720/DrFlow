import { describe, expect, it } from "vitest";

import { buildSavedEvolutionEntry } from "@/features/historias/utils/drapp-saved-record";

describe("buildSavedEvolutionEntry", () => {
  it("uses the consultation date and snapshot from the save", () => {
    const { createdAt, patch, consultation } = buildSavedEvolutionEntry("r1", {
      consultationAtIso: "2026-12-21T13:00:00.000Z",
      snapshot: {
        chief_complaint: "Control",
        evolution: "Estable",
        diagnosis: "HTA",
        indications: "Enalapril 10 mg",
        professional_id: "pro-1",
        professional_name: "Dra. Pérez",
        professional_signature: "",
      },
    });
    expect(createdAt).toBe("2026-12-21T13:00:00.000Z");
    expect(patch).toMatchObject({ evolution: "Estable", professional_id: "pro-1", professional_signature: null });
    expect(patch).not.toHaveProperty("category");
    expect(consultation).toMatchObject({ id: "r1", category: "evolution", diagnosis: "HTA" });
  });

  it("falls back to now and placeholders without metadata", () => {
    const now = new Date("2026-01-02T03:04:05.000Z");
    const { createdAt, consultation } = buildSavedEvolutionEntry("r2", undefined, now);
    expect(createdAt).toBe(now.toISOString());
    expect(consultation.professional_name).toBe("Consulta en curso");
    expect(consultation.professional_id).toBeNull();
  });
});
