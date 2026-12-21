import { describe, expect, it } from "vitest";

import { parseEntitlementsPayload, parseEntitlementUsagePayload } from "@/core/entitlements/entitlements-payload";
import { FEATURES } from "@/core/entitlements/features";
import { diffPlanFeatures } from "@/core/entitlements/plan-diff";
import { featureUsagePeriodStart, isPositiveUsageAmount } from "@/core/entitlements/usage-period";

import {
  consultaSessionReturnPath,
  FROM_CONSULTA,
  isFromConsulta,
  patientClinicalHistoryFromConsultaPath,
  patientFichaPath,
} from "@/shared/utils/clinical-navigation";

import { buildEhrPayloadFromRecords } from "@/features/pacientes/utils/patient-ehr-model";

describe("clinical-navigation (consulta session)", () => {
  it("builds the patient ficha path", () => {
    expect(patientFichaPath("p1")).toBe("/pacientes/p1/editar");
  });

  it("builds HC path returning to the consulta session", () => {
    expect(
      patientClinicalHistoryFromConsultaPath({
        patientId: "p1",
        appointmentId: "a1",
        professionalId: "pr1",
      })
    ).toBe("/pacientes/p1?tab=soap&from=consulta&appointment=a1&professional=pr1");
    expect(patientClinicalHistoryFromConsultaPath({ patientId: "p1" })).toBe(
      "/pacientes/p1?tab=soap&from=consulta"
    );
  });

  it("resolves the consulta return path by appointment, patient or default", () => {
    expect(consultaSessionReturnPath({ appointmentId: "a1", professionalId: "pr1" })).toBe(
      "/consultas?appointment=a1&action=nueva&professional=pr1"
    );
    expect(consultaSessionReturnPath({ patientId: "p1" })).toBe(
      "/consultas?patient=p1&action=nueva"
    );
    expect(consultaSessionReturnPath({})).toBe("/consultas");
  });

  it("detects the consulta origin", () => {
    expect(isFromConsulta(FROM_CONSULTA)).toBe(true);
    expect(isFromConsulta("historia")).toBe(false);
    expect(isFromConsulta(null)).toBe(false);
  });
});

describe("buildEhrPayloadFromRecords categories and structured diagnoses", () => {
  const base = {
    created_at: "2024-05-02T12:00:00.000Z",
    diagnosis: "",
    evolution: "",
    indications: "",
    professional_name: "Dr. Test",
  };

  it("classifies diagnostic and document records", () => {
    const { consultations } = buildEhrPayloadFromRecords([
      { ...base, id: "1", chief_complaint: "Diagnóstico" },
      { ...base, id: "2", chief_complaint: "Documento adjunto" },
      { ...base, id: "3", chief_complaint: "Estudio", diagnosis: "laboratorio.pdf" },
    ]);
    const byId = new Map(consultations.map((c) => [c.id, c.category]));
    expect(byId.get("1")).toBe("diagnostic");
    expect(byId.get("2")).toBe("document");
    expect(byId.get("3")).toBe("document");
  });

  it("adds structured diagnoses with CIE-10 and skips duplicates", () => {
    const { diagnosisRows } = buildEhrPayloadFromRecords([
      {
        ...base,
        id: "r1",
        chief_complaint: "Consulta",
        diagnoses_rows: [
          { name: "Hipertensión arterial", cie10_code: "I10", is_chronic: true },
          { name: "Hipertensión arterial", cie10_code: "I10", is_chronic: true },
          { name: "Cefalea" },
        ],
      },
    ]);
    const names = diagnosisRows.map((d) => d.name);
    expect(names).toContain("Hipertensión arterial (CIE-10: I10)");
    expect(names).toContain("Cefalea");
    expect(names.filter((n) => n.startsWith("Hipertensión"))).toHaveLength(1);
    expect(diagnosisRows.find((d) => d.name.startsWith("Hipertensión"))?.chronic).toBe(true);
  });
});

describe("entitlements payload parsing", () => {
  const clinicId = "11111111-1111-4111-8111-111111111111";

  it("falls back to empty entitlements on invalid payload", () => {
    const result = parseEntitlementsPayload({ nope: true }, clinicId);
    expect(result.clinicId).toBe(clinicId);
    expect(result.features).toEqual({});
  });

  it("maps known features and ignores unknown keys", () => {
    const result = parseEntitlementsPayload(
      {
        plan_key: "pro",
        status: "active",
        features: {
          [FEATURES.PATIENTS]: { enabled: true, limit: null, source: "plan", feature_type: "boolean" },
          "unknown.feature": { enabled: true, limit: null, source: "plan", feature_type: "boolean" },
        },
      },
      clinicId
    );
    expect(result.planKey).toBe("pro");
    expect(result.status).toBe("active");
    expect(result.catalogAvailable).toBe(true);
    expect(result.features[FEATURES.PATIENTS]).toEqual({
      enabled: true,
      limit: null,
      source: "plan",
      featureType: "boolean",
    });
    expect(Object.keys(result.features)).toHaveLength(1);
  });

  it("parses usage payloads", () => {
    expect(parseEntitlementUsagePayload("bad")).toEqual({ usage: {}, periodStart: null });
    const parsed = parseEntitlementUsagePayload({
      period_start: "2026-12-01",
      usage: { [FEATURES.AI_MONTHLY_REQUESTS]: "7", "unknown.feature": 3 },
    });
    expect(parsed.periodStart).toBe("2026-12-01");
    expect(parsed.usage).toEqual({ [FEATURES.AI_MONTHLY_REQUESTS]: 7 });
  });
});

describe("plan diff", () => {
  it("detects gained/lost features and limit changes including unlimited", () => {
    const diff = diffPlanFeatures(
      "pro",
      "essential",
      [
        { key: "a", enabled: true, value: null },
        { key: "b", enabled: true, value: 10 },
        { key: "c", enabled: true, value: 5 },
        { key: "d", enabled: true, value: 3 },
      ],
      [
        { key: "b", enabled: true, value: 5 },
        { key: "c", enabled: true, value: null },
        { key: "d", enabled: true, value: 8 },
        { key: "e", enabled: true, value: null },
      ]
    );
    expect(diff.featuresLost).toHaveLength(1);
    expect(diff.featuresGained).toHaveLength(1);
    expect(diff.limitsDecreased.some((l) => l.endsWith("10 → 5"))).toBe(true);
    expect(diff.limitsIncreased.some((l) => l.endsWith("5 → ilimitado"))).toBe(true);
    expect(diff.limitsIncreased.some((l) => l.endsWith("3 → 8"))).toBe(true);

    const toLimited = diffPlanFeatures(
      "x",
      "y",
      [{ key: "a", enabled: true, value: null }],
      [{ key: "a", enabled: true, value: 2 }]
    );
    expect(toLimited.limitsDecreased[0]).toContain("ilimitado → 2");
    expect(toLimited.isDowngrade).toBe(true);
  });
});

describe("usage period", () => {
  it("returns UTC month start and validates amounts", () => {
    expect(featureUsagePeriodStart(new Date("2026-03-15T23:00:00Z"))).toBe("2026-03-01");
    expect(isPositiveUsageAmount(2)).toBe(true);
    expect(isPositiveUsageAmount(0)).toBe(false);
    expect(isPositiveUsageAmount(1.5)).toBe(false);
  });
});
