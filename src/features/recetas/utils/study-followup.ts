import { DEFAULT_CLINIC_TIMEZONE } from "@/shared/utils/clinic-timezone";

export const STUDY_FOLLOWUP_DEFAULT_DAYS = 30;
/** Las órdenes más viejas no se listan: evita llenar la bandeja con historia previa. */
export const STUDY_FOLLOWUP_WINDOW_DAYS = 180;
export const STUDY_REMINDER_COOLDOWN_HOURS = 24;

const DAY_MS = 24 * 60 * 60 * 1000;

export type StudyFollowupStatus = "pending" | "received" | "reviewed" | "closed";

export const STUDY_CLOSE_REASONS = {
  seen_in_visit: "Ya lo vi en consulta",
  not_needed: "Ya no hace falta",
  patient_declined: "El paciente no quiso hacerlo",
  unreachable: "No pudimos contactarlo",
} as const;

export type StudyCloseReason = keyof typeof STUDY_CLOSE_REASONS;

export type StudyFollowupRow = {
  status: string;
  due_date: string;
  received_at: string | null;
  close_reason: string | null;
  reminder_count: number;
  last_reminder_at: string | null;
  control_invited_at: string | null;
};

export type StudyFollowupItem = {
  orderId: string;
  patientId: string;
  professionalId: string;
  patientName: string;
  firstName: string;
  phone: string | null;
  email: string | null;
  professionalName: string | null;
  orderText: string;
  issuedAt: string;
  status: StudyFollowupStatus;
  dueDate: string;
  overdue: boolean;
  receivedAt: string | null;
  closeReason: string | null;
  reminderCount: number;
  lastReminderAt: string | null;
  controlInvitedAt: string | null;
};

export type StudyFollowupTab = "sin-hacer" | "para-revisar" | "revisados";

export function parseStudyFollowupTab(raw: string | undefined): StudyFollowupTab {
  return raw === "para-revisar" || raw === "revisados" ? raw : "sin-hacer";
}

export function clinicDateIso(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_CLINIC_TIMEZONE }).format(at);
}

export function defaultStudyDueDate(issuedAt: string): string {
  return clinicDateIso(
    new Date(new Date(issuedAt).getTime() + STUDY_FOLLOWUP_DEFAULT_DAYS * DAY_MS)
  );
}

function normalizeStatus(status: string | undefined): StudyFollowupStatus {
  return status === "received" || status === "reviewed" || status === "closed"
    ? status
    : "pending";
}

/** Sin fila de seguimiento, el estudio está "sin hacer" con vencimiento por defecto. */
export function resolveStudyFollowup(
  row: StudyFollowupRow | null,
  issuedAt: string,
  now = new Date()
) {
  const status = normalizeStatus(row?.status);
  const dueDate = row?.due_date ?? defaultStudyDueDate(issuedAt);
  return {
    status,
    dueDate,
    overdue: status === "pending" && dueDate < clinicDateIso(now),
    receivedAt: row?.received_at ?? null,
    closeReason: row?.close_reason ?? null,
    reminderCount: row?.reminder_count ?? 0,
    lastReminderAt: row?.last_reminder_at ?? null,
    controlInvitedAt: row?.control_invited_at ?? null,
  };
}

const ALLOWED_TRANSITIONS: Record<StudyFollowupStatus, StudyFollowupStatus[]> = {
  pending: ["received", "closed"],
  received: ["reviewed", "pending"],
  reviewed: ["received"],
  closed: ["pending"],
};

export function canTransitionStudy(from: StudyFollowupStatus, to: StudyFollowupStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function groupStudyFollowups(
  items: StudyFollowupItem[]
): Record<StudyFollowupTab, StudyFollowupItem[]> {
  return {
    "sin-hacer": items
      .filter((i) => i.status === "pending")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    "para-revisar": items
      .filter((i) => i.status === "received")
      .sort((a, b) => (a.receivedAt ?? "").localeCompare(b.receivedAt ?? "")),
    revisados: items.filter((i) => i.status === "reviewed" || i.status === "closed"),
  };
}

/** Estudios que llegaron en los últimos 30 días después de haberle avisado al paciente. */
export function countRecoveredStudies(items: StudyFollowupItem[], now = new Date()): number {
  const since = now.getTime() - 30 * DAY_MS;
  return items.filter(
    (i) =>
      i.reminderCount > 0 && i.receivedAt != null && new Date(i.receivedAt).getTime() >= since
  ).length;
}

export type StudyNoticeKind = "reminder" | "control";

export function studyNoticeKind(status: StudyFollowupStatus): StudyNoticeKind | null {
  if (status === "pending") return "reminder";
  if (status === "reviewed") return "control";
  return null;
}

export function isStudyNoticeOnCooldown(lastSentAt: string | null, now = new Date()): boolean {
  if (!lastSentAt) return false;
  const elapsed = now.getTime() - new Date(lastSentAt).getTime();
  return elapsed < STUDY_REMINDER_COOLDOWN_HOURS * 60 * 60 * 1000;
}

/** Privacidad: el mensaje nunca nombra el estudio, el diagnóstico ni la especialidad. */
export function buildStudyNoticeMessage(input: {
  kind: StudyNoticeKind;
  firstName: string;
  clinicName: string;
  clinicPhone?: string | null;
}): string {
  const contact = input.clinicPhone?.trim()
    ? ` Podés comunicarte con nosotros al ${input.clinicPhone.trim()}.`
    : " Podés comunicarte con nosotros.";
  const body =
    input.kind === "reminder"
      ? "Queríamos saber si pudiste avanzar con lo que te indicaron en tu última consulta. Si ya lo tenés, avisanos; si necesitás ayuda, contanos."
      : "Te invitamos a sacar un turno de control para continuar con tu seguimiento.";
  return `Hola ${input.firstName.trim()}, te escribimos de ${input.clinicName}. ${body}${contact}`;
}
