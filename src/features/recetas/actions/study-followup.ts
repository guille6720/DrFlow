"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireClinicPermission } from "@/core/actions/clinic-guard";
import { recordAudit } from "@/core/security/audit-service";
import { createClient } from "@/core/supabase/server";
import { unwrapJoin } from "@/core/supabase/unwrap-join";
import { entityIdSchema } from "@/core/validations/params";

import { isFeatureFlagEnabled } from "@/features/flags/lib/resolve";
import {
  buildStudyNoticeMessage,
  canTransitionStudy,
  clinicDateIso,
  isStudyNoticeOnCooldown,
  resolveStudyFollowup,
  STUDY_CLOSE_REASONS,
  type StudyCloseReason,
  studyNoticeKind,
} from "@/features/recetas/utils/study-followup";

import { loadClinicFeatures } from "@/lib/server/load-clinic-feature-flags";
import { sendTransactionalEmail } from "@/lib/services/transactional-email";
import type { Database } from "@/types/supabase";

type FollowupPatch = Partial<
  Omit<
    Database["public"]["Tables"]["medical_order_followups"]["Insert"],
    "order_id" | "clinic_id" | "updated_by"
  >
>;
type ActionResult = { success: true } | { error: string };

const SAVE_ERROR = "No se pudo guardar el seguimiento. Probá de nuevo.";

const statusInputSchema = z.object({
  orderId: entityIdSchema,
  status: z.enum(["pending", "received", "reviewed", "closed"]),
  closeReason: z
    .enum(Object.keys(STUDY_CLOSE_REASONS) as [StudyCloseReason, ...StudyCloseReason[]])
    .optional(),
});

const dueDateSchema = z.iso.date("Fecha inválida");

async function loadStudyForMutation(orderId: string) {
  if (!entityIdSchema.safeParse(orderId).success) {
    return { ok: false as const, error: "Estudio inválido" };
  }
  const access = await requireClinicPermission("issuePrescriptions");
  if (!access.ok) return { ok: false as const, error: access.error };

  const supabase = await createClient();
  const features = await loadClinicFeatures(supabase, access.clinicId);
  if (!isFeatureFlagEnabled(features, "study_followup")) {
    return { ok: false as const, error: "El seguimiento de estudios no está activado." };
  }

  const { data: order } = await supabase
    .from("medical_orders")
    .select(
      `id, patient_id, issued_at, patients(first_name, email),
       medical_order_followups(status, due_date, received_at, close_reason, reminder_count,
         last_reminder_at, control_invited_at)`
    )
    .eq("id", orderId)
    .eq("clinic_id", access.clinicId)
    .eq("status", "issued")
    .eq("order_type", "study")
    .maybeSingle();

  if (!order) return { ok: false as const, error: "El estudio no existe o la orden fue anulada." };

  const current = resolveStudyFollowup(
    unwrapJoin(order.medical_order_followups),
    order.issued_at
  );

  async function save(patch: FollowupPatch, change: string): Promise<ActionResult> {
    if (!access.ok || !order) return { error: SAVE_ERROR };
    const { error } = await supabase.from("medical_order_followups").upsert(
      {
        due_date: current.dueDate,
        status: current.status,
        ...patch,
        order_id: order.id,
        clinic_id: access.clinicId,
        updated_by: access.userId,
      },
      { onConflict: "order_id" }
    );
    if (error) return { error: SAVE_ERROR };

    await recordAudit({
      clinicId: access.clinicId,
      module: "orders",
      entityType: "medical_order",
      entityId: order.id,
      patientId: order.patient_id,
      action: "update",
      metadata: { followup: change },
    });
    revalidatePath("/estudios-pedidos", "page");
    return { success: true };
  }

  return { ok: true as const, supabase, clinicId: access.clinicId, order, current, save };
}

export async function updateStudyFollowupStatus(input: {
  orderId: string;
  status: string;
  closeReason?: string;
}): Promise<ActionResult> {
  const parsed = statusInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" };
  const { orderId, status, closeReason } = parsed.data;
  if (status === "closed" && !closeReason) return { error: "Elegí un motivo para cerrarlo." };

  const study = await loadStudyForMutation(orderId);
  if (!study.ok) return { error: study.error };
  if (!canTransitionStudy(study.current.status, status)) {
    return { error: "El estudio cambió de estado. Actualizá la página." };
  }

  const now = new Date().toISOString();
  const patches: Record<typeof status, FollowupPatch> = {
    pending: { received_at: null, reviewed_at: null, closed_at: null, close_reason: null },
    // Al deshacer una revisión se conserva la fecha en que llegó el resultado.
    received: { received_at: study.current.receivedAt ?? now, reviewed_at: null },
    reviewed: { reviewed_at: now },
    closed: { closed_at: now, close_reason: closeReason },
  };
  return study.save({ status, ...patches[status] }, status);
}

export async function updateStudyDueDate(orderId: string, dueDate: string): Promise<ActionResult> {
  const parsed = dueDateSchema.safeParse(dueDate);
  if (!parsed.success) return { error: "Fecha inválida" };
  const study = await loadStudyForMutation(orderId);
  if (!study.ok) return { error: study.error };
  if (study.current.status !== "pending") return { error: "El estudio ya no está pendiente." };
  if (parsed.data < clinicDateIso(new Date())) return { error: "Elegí una fecha desde hoy." };
  return study.save({ due_date: parsed.data }, "due_date");
}

/** WhatsApp se envía a mano desde wa.me; acá solo queda registrado el aviso. */
export async function notifyStudyPatient(
  orderId: string,
  channel: "email" | "whatsapp"
): Promise<ActionResult> {
  if (channel !== "email" && channel !== "whatsapp") return { error: "Canal inválido" };
  const study = await loadStudyForMutation(orderId);
  if (!study.ok) return { error: study.error };

  const { current, order } = study;
  const kind = studyNoticeKind(current.status);
  if (!kind) return { error: "Este estudio no necesita un aviso ahora." };

  if (channel === "email") {
    const lastSentAt = kind === "reminder" ? current.lastReminderAt : current.controlInvitedAt;
    if (isStudyNoticeOnCooldown(lastSentAt)) {
      return { error: "Ya le avisaste en las últimas 24 horas." };
    }
    const patient = unwrapJoin(order.patients);
    if (!patient?.email) return { error: "El paciente no tiene mail cargado." };

    const { data: clinic } = await study.supabase
      .from("clinics")
      .select("name, phone")
      .eq("id", study.clinicId)
      .maybeSingle();
    if (!clinic) return { error: SAVE_ERROR };

    const sent = await sendTransactionalEmail({
      to: patient.email,
      subject: `Un mensaje de ${clinic.name}`,
      text: buildStudyNoticeMessage({
        kind,
        firstName: patient.first_name,
        clinicName: clinic.name,
        clinicPhone: clinic.phone,
      }),
    });
    if (!sent.sent) return { error: "No se pudo enviar el mail. Probá por WhatsApp." };
  }

  const now = new Date().toISOString();
  const saved = await study.save(
    kind === "reminder"
      ? { reminder_count: current.reminderCount + 1, last_reminder_at: now }
      : { control_invited_at: now },
    `${kind}_${channel}`
  );
  if ("error" in saved) {
    return { error: "El aviso salió, pero no se pudo registrar. No lo mandes de nuevo." };
  }
  return saved;
}
