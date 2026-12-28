import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

import { canAccessRoute } from "@/core/permissions/roles";

import { NAV_FLAG_BY_HREF } from "@/features/flags/lib/registry";
import { resolveClinicFeatureFlags } from "@/features/flags/lib/resolve";
import {
  buildStudyNoticeMessage,
  canTransitionStudy,
  countRecoveredStudies,
  defaultStudyDueDate,
  groupStudyFollowups,
  isStudyNoticeOnCooldown,
  parseStudyFollowupTab,
  resolveStudyFollowup,
  type StudyFollowupItem,
  studyNoticeKind,
} from "@/features/recetas/utils/study-followup";

const NOW = new Date("2026-12-28T15:00:00Z");

function item(over: Partial<StudyFollowupItem>): StudyFollowupItem {
  return {
    orderId: "o1",
    patientId: "p1",
    professionalId: "d1",
    patientName: "Prueba, Ana",
    firstName: "Ana",
    phone: null,
    email: null,
    professionalName: null,
    orderText: "Laboratorio",
    issuedAt: "2026-12-01T12:00:00Z",
    status: "pending",
    dueDate: "2026-12-31",
    overdue: false,
    receivedAt: null,
    closeReason: null,
    reminderCount: 0,
    lastReminderAt: null,
    controlInvitedAt: null,
    ...over,
  };
}

const row = {
  status: "pending",
  due_date: "2026-12-28",
  received_at: null,
  close_reason: null,
  reminder_count: 0,
  last_reminder_at: null,
  control_invited_at: null,
};

describe("seguimiento de estudios", () => {
  it("sin fila queda sin hacer y vence a los 30 días, en hora argentina", () => {
    // 01:00 UTC del 2 es todavía el 1 en Buenos Aires.
    expect(defaultStudyDueDate("2026-11-02T01:00:00Z")).toBe("2026-12-01");
    const resolved = resolveStudyFollowup(null, "2026-11-02T01:00:00Z", NOW);
    expect(resolved).toMatchObject({ status: "pending", overdue: true, reminderCount: 0 });
  });

  it("no vence el mismo día límite y un estudio recibido nunca figura vencido", () => {
    const issued = "2026-12-01T12:00:00Z";
    expect(resolveStudyFollowup(row, issued, NOW).overdue).toBe(false);
    expect(resolveStudyFollowup({ ...row, due_date: "2026-12-27" }, issued, NOW).overdue).toBe(true);
    expect(
      resolveStudyFollowup({ ...row, due_date: "2026-12-01", status: "received" }, issued, NOW)
        .overdue
    ).toBe(false);
  });

  it("no permite revisar un estudio que no llegó", () => {
    expect(canTransitionStudy("pending", "reviewed")).toBe(false);
    expect(canTransitionStudy("pending", "received")).toBe(true);
    expect(canTransitionStudy("received", "reviewed")).toBe(true);
    expect(canTransitionStudy("closed", "pending")).toBe(true);
  });

  it("separa las tres listas y muestra primero lo más vencido", () => {
    const groups = groupStudyFollowups([
      item({ orderId: "a", dueDate: "2026-12-30" }),
      item({ orderId: "b", dueDate: "2026-12-01" }),
      item({ orderId: "c", status: "received" }),
      item({ orderId: "d", status: "reviewed" }),
      item({ orderId: "e", status: "closed" }),
    ]);
    expect(groups["sin-hacer"].map((i) => i.orderId)).toEqual(["b", "a"]);
    expect(groups["para-revisar"].map((i) => i.orderId)).toEqual(["c"]);
    expect(groups.revisados.map((i) => i.orderId)).toEqual(["d", "e"]);
  });

  it("cuenta como recuperado solo lo que llegó después de un aviso", () => {
    const receivedAt = "2026-12-20T12:00:00Z";
    expect(
      countRecoveredStudies(
        [
          item({ status: "received", reminderCount: 1, receivedAt }),
          item({ status: "received", reminderCount: 0, receivedAt }),
          item({ status: "reviewed", reminderCount: 2, receivedAt: "2026-10-01T12:00:00Z" }),
        ],
        NOW
      )
    ).toBe(1);
  });

  it("frena un segundo mail dentro de las 24 horas", () => {
    expect(isStudyNoticeOnCooldown(null, NOW)).toBe(false);
    expect(isStudyNoticeOnCooldown("2026-12-28T10:00:00Z", NOW)).toBe(true);
    expect(isStudyNoticeOnCooldown("2026-12-27T14:00:00Z", NOW)).toBe(false);
  });

  it("elige el aviso según el estado y nunca nombra un estudio", () => {
    expect(studyNoticeKind("pending")).toBe("reminder");
    expect(studyNoticeKind("reviewed")).toBe("control");
    expect(studyNoticeKind("received")).toBeNull();
    for (const kind of ["reminder", "control"] as const) {
      const message = buildStudyNoticeMessage({ kind, firstName: "Ana", clinicName: "Centro Sur" });
      expect(message).toContain("Hola Ana, te escribimos de Centro Sur.");
      expect(message).not.toMatch(/estudio|resultado|diagn/i);
    }
  });

  it("ignora vistas desconocidas", () => {
    expect(parseStudyFollowupTab("otra")).toBe("sin-hacer");
    expect(parseStudyFollowupTab("revisados")).toBe("revisados");
  });
});

describe("acceso y despliegue", () => {
  it("arranca apagado en todas las clínicas y solo entra quien emite órdenes", () => {
    expect(NAV_FLAG_BY_HREF["/estudios-pedidos"]).toBe("study_followup");
    expect(resolveClinicFeatureFlags([]).study_followup).toBe(false);
    expect(canAccessRoute("doctor", "/estudios-pedidos")).toBe(true);
    expect(canAccessRoute("secretary", "/estudios-pedidos")).toBe(false);
  });

  it("la migración protege la tabla por clínica", () => {
    const sql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/161_medical_order_followups.sql"),
      "utf8"
    );
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/REVOKE ALL .* FROM anon/);
    expect(sql.match(/o\.clinic_id = medical_order_followups\.clinic_id/g)).toHaveLength(2);
  });
});
