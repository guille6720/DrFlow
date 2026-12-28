import type { SupabaseClient } from "@supabase/supabase-js";

import { unwrapJoin } from "@/core/supabase/unwrap-join";

import {
  countRecoveredStudies,
  groupStudyFollowups,
  resolveStudyFollowup,
  STUDY_FOLLOWUP_WINDOW_DAYS,
  type StudyFollowupItem,
  type StudyFollowupRow,
} from "@/features/recetas/utils/study-followup";

import type { Database } from "@/types/supabase";

export const STUDY_FOLLOWUP_MAX_ORDERS = 500;

export async function loadStudyFollowupsPage(
  supabase: SupabaseClient<Database>,
  clinicId: string,
  now = new Date()
) {
  const since = new Date(now.getTime() - STUDY_FOLLOWUP_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [orders, clinic] = await Promise.all([
    supabase
      .from("medical_orders")
      .select(
        `id, patient_id, professional_id, order_text, issued_at,
         patients(first_name, last_name, phone, email),
         professionals(display_name, profiles(full_name)),
         medical_order_followups(status, due_date, received_at, close_reason, reminder_count,
           last_reminder_at, control_invited_at)`,
        { count: "exact" }
      )
      .eq("clinic_id", clinicId)
      .eq("status", "issued")
      .eq("order_type", "study")
      .gte("issued_at", since.toISOString())
      .order("issued_at", { ascending: false })
      .limit(STUDY_FOLLOWUP_MAX_ORDERS),
    supabase.from("clinics").select("name, phone").eq("id", clinicId).maybeSingle(),
  ]);

  if (orders.error) return { ok: false as const };

  const items: StudyFollowupItem[] = (orders.data ?? []).map((order) => {
    const patient = unwrapJoin(order.patients);
    const professional = unwrapJoin(order.professionals);
    const followup: StudyFollowupRow | null = unwrapJoin(order.medical_order_followups);
    return {
      orderId: order.id,
      patientId: order.patient_id,
      professionalId: order.professional_id,
      patientName: patient ? `${patient.last_name}, ${patient.first_name}` : "Paciente",
      firstName: patient?.first_name ?? "",
      phone: patient?.phone ?? null,
      email: patient?.email ?? null,
      professionalName:
        professional?.display_name ?? unwrapJoin(professional?.profiles)?.full_name ?? null,
      orderText: order.order_text,
      issuedAt: order.issued_at,
      ...resolveStudyFollowup(followup, order.issued_at, now),
    };
  });

  return {
    ok: true as const,
    groups: groupStudyFollowups(items),
    overdue: items.filter((i) => i.overdue).length,
    recovered: countRecoveredStudies(items, now),
    truncated: (orders.count ?? 0) > items.length,
    clinic: { name: clinic.data?.name ?? "el consultorio", phone: clinic.data?.phone ?? null },
  };
}
